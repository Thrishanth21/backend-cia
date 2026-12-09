import { db, saveStore, makeId } from '../data/store.js';
import { sendJson } from '../middleware/http.js';
export const listInventory = (_req, res) => sendJson(res, 200, db.inventory);
export async function createInventory(req, res) {
  if (db.inventory.some(item => item.group === req.body.group)) return sendJson(res, 409, { error: 'That blood group already exists.' });
  const item = { id: makeId(), group: req.body.group, units: req.body.units, threshold: req.body.threshold, updatedAt: new Date().toISOString() };
  db.inventory.push(item); await saveStore(); return sendJson(res, 201, item);
}
export async function updateInventory(req, res) {
  const index = db.inventory.findIndex(item => item.id === req.params.id);
  if (index < 0) return sendJson(res, 404, { error: 'Blood group inventory not found.' });
  if (db.inventory.some(item => item.id !== req.params.id && item.group === req.body.group)) return sendJson(res, 409, { error: 'That blood group already exists.' });
  const item = { ...db.inventory[index], ...req.body, updatedAt: new Date().toISOString() };
  db.inventory[index] = item; await saveStore(); return sendJson(res, 200, item);
}
export async function deleteInventory(req, res) {
  const index = db.inventory.findIndex(item => item.id === req.params.id);
  if (index < 0) return sendJson(res, 404, { error: 'Blood group inventory not found.' });
  const [item] = db.inventory.splice(index, 1); await saveStore(); return sendJson(res, 200, { deleted: true, item });
}
