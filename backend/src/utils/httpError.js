/**
 * An error that is safe to show to API consumers.
 * Anything that is not an HttpError is treated as an unexpected 500.
 */
class HttpError extends Error {
  constructor(status, message, code = 'ERROR', details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

module.exports = HttpError;
