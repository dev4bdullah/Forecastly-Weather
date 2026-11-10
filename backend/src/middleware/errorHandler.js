const HttpError = require('../utils/httpError');

function notFound(req, res, next) {
  next(new HttpError(404, `Route ${req.method} ${req.originalUrl} does not exist.`, 'NOT_FOUND'));
}

// Express recognises error handlers by their four arguments, so `next` must stay.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' },
    });
  }

  const isKnown = err instanceof HttpError;
  const status = isKnown ? err.status : 500;

  if (!isKnown || status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  const body = {
    error: {
      code: isKnown ? err.code : 'INTERNAL_ERROR',
      message: isKnown ? err.message : 'The server hit an unexpected problem. Try again shortly.',
    },
  };
  if (isKnown && err.details) body.error.details = err.details;

  return res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
