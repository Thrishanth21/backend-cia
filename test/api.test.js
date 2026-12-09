import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let apiBaseUrl;
let dataDir;
let backendProcess;

async function getAvailablePort() {
  const probe = createServer();
  await new Promise((resolve, reject) => {
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', resolve);
  });
  const { port } = probe.address();
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));
  return port;
}

async function waitForServer(serverProcess = backendProcess, baseUrl = apiBaseUrl) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (serverProcess.exitCode !== null) throw new Error('Backend exited before becoming healthy.');
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) return;
    } catch {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  throw new Error('Backend did not become healthy within 5 seconds.');
}

async function api(pathname, { method = 'GET', user, token, body, rawBody } = {}) {
  const headers = {};
  if (user) headers['x-user'] = user;
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined || rawBody !== undefined) headers['content-type'] = 'application/json';
  const response = await fetch(`${apiBaseUrl}${pathname}`, {
    method,
    headers,
    body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const payload = response.status === 204 ? null : await response.json();
  return { status: response.status, payload, headers: response.headers };
}

before(async () => {
  dataDir = await mkdtemp(path.join(os.tmpdir(), 'bloodline-api-test-'));
  const port = await getAvailablePort();
  apiBaseUrl = `http://127.0.0.1:${port}`;
  backendProcess = spawn(process.execPath, ['server/index.js'], {
    cwd: backendRoot,
    env: { ...process.env, NODE_ENV: 'test', PORT: String(port), DATA_DIR: dataDir },
    stdio: 'ignore',
    windowsHide: true,
  });
  await waitForServer();
});

after(async () => {
  if (backendProcess && backendProcess.exitCode === null) {
    const exited = once(backendProcess, 'exit');
    backendProcess.kill();
    await exited;
  }
  if (dataDir) await rm(dataDir, { recursive: true, force: true });
});

test('all documented API routes enforce access and complete their CRUD flows', async () => {
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.deepEqual(health.payload, { status: 'ok' });

  const adminLogin = await api('/api/auth/login', { method: 'POST', body: { username: 'admin', password: 'admin123' } });
  const userLogin = await api('/api/auth/login', { method: 'POST', body: { username: 'user', password: 'user123' } });
  const invalidLogin = await api('/api/auth/login', { method: 'POST', body: { username: 'admin', password: 'wrong' } });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.payload.user.role, 'admin');
  assert.equal(typeof adminLogin.payload.token, 'string');
  assert.equal(userLogin.status, 200);
  assert.equal(userLogin.payload.user.role, 'user');
  assert.equal(typeof userLogin.payload.token, 'string');
  assert.equal(invalidLogin.status, 401);
  assert.equal((await api('/api/auth/login', { method: 'POST', rawBody: '{' })).status, 400);

  assert.equal((await api('/api/inventory')).status, 401);
  const initialInventory = await api('/api/inventory', { token: userLogin.payload.token });
  assert.equal(initialInventory.status, 200);
  assert.equal(initialInventory.payload.length, 7);
  assert.equal((await api('/api/inventory', { token: `${userLogin.payload.token}tampered` })).status, 401);
  const groups = await api('/api/blood-groups', { token: adminLogin.payload.token });
  assert.equal(groups.status, 200);
  assert.equal(groups.payload.length, 8);
  assert.equal((await api('/api/blood-groups', { token: userLogin.payload.token })).status, 403);
  assert.equal((await api('/api/inventory', { user: 'user' })).status, 200);

  const createdStock = await api('/api/inventory', {
    method: 'POST',
    token: adminLogin.payload.token,
    body: { group: 'AB-', units: 8, threshold: 3 },
  });
  assert.equal(createdStock.status, 201);
  assert.equal(createdStock.payload.group, 'AB-');
  assert.equal((await api('/api/inventory', { method: 'POST', token: adminLogin.payload.token, body: { group: 'AB-', units: 1, threshold: 1 } })).status, 409);
  assert.equal((await api('/api/inventory', { method: 'POST', token: adminLogin.payload.token, body: { group: 'O+', units: -1, threshold: 1 } })).status, 400);
  assert.equal((await api('/api/inventory', { method: 'POST', token: userLogin.payload.token, body: { group: 'AB-', units: 1, threshold: 1 } })).status, 403);

  const updatedStock = await api(`/api/inventory/${createdStock.payload.id}`, {
    method: 'PUT',
    token: adminLogin.payload.token,
    body: { group: 'AB-', units: 12, threshold: 4 },
  });
  assert.equal(updatedStock.status, 200);
  assert.equal(updatedStock.payload.units, 12);
  assert.equal((await api('/api/inventory/missing-id', { method: 'PUT', token: adminLogin.payload.token, body: { group: 'AB-', units: 1, threshold: 1 } })).status, 404);
  assert.equal((await api('/api/inventory/missing-id', { method: 'DELETE', token: adminLogin.payload.token })).status, 404);
  assert.equal((await api(`/api/inventory/${createdStock.payload.id}`, { method: 'DELETE', token: adminLogin.payload.token })).status, 200);

  assert.equal((await api('/api/requests')).status, 401);
  assert.equal((await api('/api/requests', { token: userLogin.payload.token })).status, 200);
  assert.equal((await api('/api/requests', {
    method: 'POST',
    token: userLogin.payload.token,
    body: { patient: '', hospital: 'City Hospital', group: 'O-', units: 2 },
  })).status, 400);

  const createdRequest = await api('/api/requests', {
    method: 'POST',
    token: userLogin.payload.token,
    body: { patient: 'Riley Park', hospital: 'City Hospital', group: 'O-', units: 2 },
  });
  assert.equal(createdRequest.status, 201);
  assert.equal(createdRequest.payload.status, 'Pending');
  assert.equal((await api('/api/requests', { token: adminLogin.payload.token })).payload[0].id, createdRequest.payload.id);
  assert.equal((await api(`/api/requests/${createdRequest.payload.id}`, {
    method: 'PUT',
    token: userLogin.payload.token,
    body: { status: 'Approved' },
  })).status, 403);
  assert.equal((await api(`/api/requests/${createdRequest.payload.id}`, {
    method: 'PUT',
    token: adminLogin.payload.token,
    body: { status: 'Invalid' },
  })).status, 400);
  const approvedRequest = await api(`/api/requests/${createdRequest.payload.id}`, {
    method: 'PUT',
    token: adminLogin.payload.token,
    body: { status: 'Approved' },
  });
  assert.equal(approvedRequest.status, 200);
  assert.equal(approvedRequest.payload.status, 'Approved');
  assert.equal((await api('/api/requests/missing-id', { method: 'PUT', token: adminLogin.payload.token, body: { status: 'Approved' } })).status, 404);
  assert.equal((await api(`/api/requests/${createdRequest.payload.id}`, { method: 'DELETE', token: userLogin.payload.token })).status, 403);
  assert.equal((await api('/api/requests/missing-id', { method: 'DELETE', token: adminLogin.payload.token })).status, 404);
  assert.equal((await api(`/api/requests/${createdRequest.payload.id}`, { method: 'DELETE', token: adminLogin.payload.token })).status, 200);

  const preflight = await api('/api/inventory', { method: 'OPTIONS' });
  assert.equal(preflight.status, 204);
  assert.match(preflight.headers.get('access-control-allow-headers'), /authorization/i);
  assert.equal((await api('/api/unknown')).status, 404);
});

test('production authentication rejects demo identity headers and requires signed tokens', async () => {
  const productionDataDir = await mkdtemp(path.join(os.tmpdir(), 'bloodline-production-test-'));
  const port = await getAvailablePort();
  const productionBaseUrl = `http://127.0.0.1:${port}`;
  const productionProcess = spawn(process.execPath, ['server/index.js'], {
    cwd: backendRoot,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      DATA_DIR: productionDataDir,
      AUTH_SECRET: 'test-only-secret-that-is-long-enough-for-production',
      ADMIN_PASSWORD: 'test-admin-password-strong',
      USER_PASSWORD: 'test-user-password-strong',
    },
    stdio: 'ignore',
    windowsHide: true,
  });

  try {
    await waitForServer(productionProcess, productionBaseUrl);
    const loginResponse = await fetch(`${productionBaseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'test-admin-password-strong' }),
    });
    const loginPayload = await loginResponse.json();
    assert.equal(loginResponse.status, 200);

    const legacyIdentityResponse = await fetch(`${productionBaseUrl}/api/inventory`, {
      headers: { 'x-user': 'admin' },
    });
    assert.equal(legacyIdentityResponse.status, 401);

    const bearerResponse = await fetch(`${productionBaseUrl}/api/inventory`, {
      headers: { authorization: `Bearer ${loginPayload.token}` },
    });
    assert.equal(bearerResponse.status, 200);
  } finally {
    if (productionProcess.exitCode === null) {
      const exited = once(productionProcess, 'exit');
      productionProcess.kill();
      await exited;
    }
    await rm(productionDataDir, { recursive: true, force: true });
  }
});
