import { users } from '../data/store.js';
import { sendJson } from './http.js';
export function authenticate(req, res, next) {
  const username = req.headers['x-user'];
  const account = users[username];
  if (!account) return sendJson(res, 401, { error: 'Sign in to continue. Send a valid x-user header.' });
  req.auth = { username, role: account.role, name: account.name };
  next();
}
export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) return sendJson(res, 403, { error: `Access denied. Required role: ${roles.join(' or ')}.` });
    next();
  };
}
