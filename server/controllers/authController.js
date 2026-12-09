import { timingSafeEqual } from 'node:crypto';
import { users } from '../data/store.js';
import { sendJson } from '../middleware/http.js';
import { createAccessToken } from '../middleware/tokens.js';

export function login(req, res) {
  const account = users[req.body.username];
  const submittedPassword = Buffer.from(req.body.password);
  const storedPassword = Buffer.from(account?.password || 'invalid-password');
  const validPassword = submittedPassword.length === storedPassword.length && timingSafeEqual(submittedPassword, storedPassword);
  if (!account || !validPassword) return sendJson(res, 401, { error: 'Invalid username or password.' });

  const user = { username: req.body.username, role: account.role, name: account.name };
  return sendJson(res, 200, { user, token: createAccessToken(user.username, user.role) });
}
