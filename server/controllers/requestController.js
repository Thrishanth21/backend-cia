import { db, saveStore, makeId } from '../data/store.js';
import { sendJson } from '../middleware/http.js';
export function listRequests(req, res) {
  const list = req.auth.role === 'admin' ? db.requests : db.requests.filter(item => item.username === req.auth.username);
  return sendJson(res, 200, list);
}
export async function createRequest(req, res) {
  const item = { id: makeId(), username: req.auth.username, patient: req.body.patient.trim(), hospital: req.body.hospital.trim(), group: req.body.group, units: req.body.units, status: 'Pending', createdAt: new Date().toISOString() };
  db.requests.unshift(item); await saveStore(); return sendJson(res, 201, item);
}
export async function updateRequest(req, res) {
  const index = db.requests.findIndex(item => item.id === req.params.id);
  if (index < 0) return sendJson(res, 404, { error: 'Request not found.' });
  db.requests[index] = { ...db.requests[index], status: req.body.status }; await saveStore(); return sendJson(res, 200, db.requests[index]);
}
export async function deleteRequest(req, res) {
  const index = db.requests.findIndex(item => item.id === req.params.id);
  if (index < 0) return sendJson(res, 404, { error: 'Request not found.' });
  db.requests.splice(index, 1); await saveStore(); return sendJson(res, 200, { deleted: true });
}
