import { objectId } from '../errors.js';

export function logRequest(req, res, next) {
  const start = performance.now();
  const separator = req.originalUrl.indexOf('?');
  let url = req.originalUrl;
  if (separator !== -1) {
    const query = new URLSearchParams(req.originalUrl.slice(separator + 1));
    for (const name of new Set(query.keys())) {
      if (/password|token|secret|authorization/i.test(name)) {
        query.set(name, '[redacted]');
      }
    }
    const search = query.toString();
    url = req.path + (search ? '?' + search : '');
  }
  res.on('finish', () => {
    const duration = (performance.now() - start).toFixed(1);
    console.log(req.method + ' ' + url + ' ' + res.statusCode + ' ' + duration + 'ms');
  });
  next();
}

export function validateId(req, res, next) {
  req.resourceId = objectId(req.params.id);
  next();
}
