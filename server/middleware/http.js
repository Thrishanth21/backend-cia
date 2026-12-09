export function sendJson(res, status, payload) {
  if (res.writableEnded) return;
  const body = JSON.stringify(payload);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(body), 'access-control-allow-origin': '*' });
  res.end(body);
}
export function requestLogger(req, res, next) {
  const started = Date.now();
  res.once('finish', () => console.log(`${new Date().toISOString()} ${req.method} ${req.url} ${res.statusCode} ${Date.now() - started}ms`));
  next();
}
export async function jsonBody(req, _res, next) {
  if (!['POST', 'PUT', 'PATCH'].includes(req.method)) { req.body = {}; return next(); }
  try {
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 1_000_000) { req.bodyError = { status: 413, message: 'Request body is too large.' }; break; }
    }
    if (!req.bodyError) {
      try { req.body = raw ? JSON.parse(raw) : {}; }
      catch { req.bodyError = { status: 400, message: 'Request body must be valid JSON.' }; }
    }
  } catch { req.bodyError = { status: 400, message: 'Could not read request body.' }; }
  next();
}
export function bodyErrorHandler(req, res, next) {
  if (req.bodyError) return sendJson(res, req.bodyError.status, { error: req.bodyError.message });
  next();
}

