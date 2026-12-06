import { objectId } from '../errors.js';

export function logRequest(req, res, next) {
  const start = performance.now();
  const path = req.path;
  res.on('finish', () => {
    const duration = (performance.now() - start).toFixed(1);
    console.log(req.method + ' ' + path + ' ' + res.statusCode + ' ' + duration + 'ms');
  });
  next();
}

export function validateId(req, res, next) {
  req.resourceId = objectId(req.params.id);
  next();
}
