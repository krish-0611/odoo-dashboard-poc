import { AppError } from '../utils/AppError.js';

function sendError(res, status, code, message) {
  res.status(status).json({ error: { code, message } });
}

export function notFoundHandler(_req, _res, next) {
  next(new AppError(404, 'NOT_FOUND', 'The requested endpoint does not exist.'));
}

// Express recognises error middleware by its four parameters.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    sendError(res, err.status, err.code, err.message);
    return;
  }

  if (err?.type === 'entity.parse.failed') {
    sendError(res, 400, 'INVALID_JSON', 'The request body is not valid JSON.');
    return;
  }

  if (err?.type === 'entity.too.large') {
    sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'The request body is too large.');
    return;
  }

  if (err?.expose && err.status >= 400 && err.status < 500) {
    sendError(res, err.status, 'BAD_REQUEST', 'The request could not be processed.');
    return;
  }

  // Log only the operation and error type; raw messages may contain upstream details.
  console.error(`Unhandled ${err?.name ?? 'Error'} on ${req.method} ${req.path}`);
  sendError(res, 500, 'INTERNAL_ERROR', 'Something went wrong on the server. Try again.');
}
