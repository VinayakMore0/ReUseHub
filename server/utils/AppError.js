// Error with an HTTP status code (and optional per-field messages for forms)
class AppError extends Error {
  constructor(message, statusCode = 500, fieldErrors) {
    super(message);
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
  }
}

module.exports = AppError;
