import { createServer } from 'node:http';
import { routes } from './routes/index.js';
import { loadStore } from './data/store.js';
import { jsonBody, bodyErrorHandler, requestLogger, sendJson } from './middleware/http.js';

if (process.env.NODE_ENV === 'production') {
  const authSecret = process.env.AUTH_SECRET || '';
  const passwords = [process.env.ADMIN_PASSWORD || '', process.env.USER_PASSWORD || ''];
  if (Buffer.byteLength(authSecret) < 32) throw new Error('Production requires AUTH_SECRET with at least 32 bytes.');
  if (passwords.some(password => password.length < 12)) throw new Error('Production requires ADMIN_PASSWORD and USER_PASSWORD of at least 12 characters.');
  if (passwords[0] === passwords[1]) throw new Error('Production admin and user passwords must be different.');
}

const ready = loadStore();
const response = (res, status, payload) => sendJson(res, status, payload);
function matchRoute(method, pathname) {
  for (const route of routes) {
    if (route.method !== method) continue;
    const names = [];
    const pattern = route.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:([A-Za-z]+)/g, (_m, name) => { names.push(name); return '([^/]+)'; });
    const match = pathname.match(new RegExp(`^${pattern}/?$`));
    if (match) return { route, params: Object.fromEntries(names.map((name, i) => [name, decodeURIComponent(match[i + 1])])) };
  }
  return null;
}
function runStack(stack, req, res, final) {
  let index = -1;
  const next = () => {
    index += 1;
    if (res.writableEnded) return;
    if (index >= stack.length) return Promise.resolve(final()).catch(error => response(res, 500, { error: 'Internal server error.' }));
    try { return Promise.resolve(stack[index](req, res, next)).catch(error => response(res, 500, { error: 'Internal server error.' })); }
    catch { return response(res, 500, { error: 'Internal server error.' }); }
  };
  return next();
}
export const server = createServer(async (req, res) => {
  await ready;
  requestLogger(req, res, () => {});
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS', 'access-control-allow-headers': 'content-type,authorization,x-user' });
    return res.end();
  }
  const url = new URL(req.url, 'http://localhost');
  const found = matchRoute(req.method, url.pathname);
  if (!found) return response(res, 404, { error: 'Route not found.' });
  req.params = found.params;
  req.query = Object.fromEntries(url.searchParams.entries());
  const stack = [jsonBody, bodyErrorHandler, ...(found.route.middleware || [])];
  res.json = (status, payload) => sendJson(res, status, payload);
  return runStack(stack, req, res, () => found.route.handler(req, res));
});
const port = Number(process.env.PORT || 3001);
await ready;
server.listen(port, () => console.log(`Bloodline API listening on port ${port}`));


