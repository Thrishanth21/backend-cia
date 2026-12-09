import { users } from '../data/store.js';
import { sendJson } from './http.js';
import { verifyAccessToken } from './tokens.js';

export function authenticate(req, res, next) {
  const authorization = req.headers.authorization;
  let identity;

  if (authorization) {
    const match = /^Bearer ([^\s]+)$/i.exec(authorization);
    const token = match ? verifyAccessToken(match[1]) : null;
    const account = token && users[token.username];
    if (account && account.role === token.role) {
      identity = { username: token.username, role: account.role, name: account.name };
    }
  } else if (process.env.NODE_ENV !== 'production') {
    const username = req.headers['x-user'];
    const account = users[username];
    if (account) identity = { username, role: account.role, name: account.name };
  }

  if (!identity) return sendJson(res, 401, { error: 'Sign in to continue. Send a valid Bearer token.' });
  req.auth = identity;
  next();
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) return sendJson(res, 403, { error: `Access denied. Required role: ${roles.join(' or ')}.` });
    next();
  };
}
