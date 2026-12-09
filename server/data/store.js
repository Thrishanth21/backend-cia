import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
const root = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR || path.join(root, 'data');
const storePath = path.join(dataDir, 'inventory.json');
export const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
export const users = {
  admin: { password: process.env.ADMIN_PASSWORD || 'admin123', role: 'admin', name: 'Olivia Chen' },
  user: { password: process.env.USER_PASSWORD || 'user123', role: 'user', name: 'Jordan Lee' },
};
const seed = () => ({ inventory: BLOOD_GROUPS.slice(0, 7).map((group, i) => ({ id: `blood-${group.toLowerCase().replace('+','pos').replace('-','neg')}`, group, units: [42,18,36,12,29,9,22,7][i], threshold: [25,20,20,15,18,12,12,10][i], updatedAt: new Date().toISOString() })), requests: [] });
export const db = { inventory: [], requests: [] };
let queue = Promise.resolve();
export async function loadStore() {
  await mkdir(dataDir, { recursive: true });
  try {
    const data = JSON.parse(await readFile(storePath, 'utf8'));
    if (!Array.isArray(data.inventory) || !Array.isArray(data.requests)) throw new Error('Invalid data file');
    db.inventory = data.inventory; db.requests = data.requests;
  } catch {
    const data = seed(); db.inventory = data.inventory; db.requests = data.requests; await saveStore();
  }
}
export function saveStore() {
  queue = queue.then(async () => { await mkdir(dataDir, { recursive: true }); await writeFile(storePath, JSON.stringify(db, null, 2)); });
  return queue;
}
export const makeId = () => randomUUID();

