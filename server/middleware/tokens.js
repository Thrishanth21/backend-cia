import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const secret = process.env.AUTH_SECRET || randomBytes(32).toString('base64url');
const encodedHeader = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
const TOKEN_LIFETIME_SECONDS = 8 * 60 * 60;

export function createAccessToken(username, role) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({
    sub: username,
    role,
    iat: issuedAt,
    exp: issuedAt + TOKEN_LIFETIME_SECONDS,
  })).toString('base64url');
  const message = `${encodedHeader}.${payload}`;
  const signature = createHmac('sha256', secret).update(message).digest('base64url');
  return `${message}.${signature}`;
}

export function verifyAccessToken(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) return null;

  const [header, payload, signature] = parts;
  const message = `${header}.${payload}`;
  const expected = createHmac('sha256', secret).update(message).digest();
  const provided = Buffer.from(signature, 'base64url');
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return null;

  try {
    const parsedHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (parsedHeader.alg !== 'HS256' || parsedHeader.typ !== 'JWT') return null;
    if (typeof claims.sub !== 'string' || typeof claims.role !== 'string') return null;
    if (!Number.isInteger(claims.exp) || claims.exp <= Math.floor(Date.now() / 1000)) return null;
    return { username: claims.sub, role: claims.role };
  } catch {
    return null;
  }
}
