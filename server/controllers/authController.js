import { users } from '../data/store.js';
import { sendJson } from '../middleware/http.js';
export function login(req, res) {
  const account = users[req.body.username];
  if (!account || account.password !== req.body.password) return sendJson(res, 401, { error: 'Invalid username or password.' });
  return sendJson(res, 200, { user: { username: req.body.username, role: account.role, name: account.name } });
}
