const AppError = require('../utils/AppError');

const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

// Central error handler: every error becomes { message, errors? }
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let errors = err.fieldErrors;

  if (err.name === 'ValidationError') {
    status = 400;
    errors = {};
    Object.values(err.errors).forEach((e) => {
      errors[e.path] = e.name === 'CastError' ? `Enter a valid value for ${e.path}` : e.message;
    });
    message = Object.values(errors)[0];
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'That id is not valid';
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    message = field === 'email' ? 'An account with this email already exists' : `That ${field} is already taken`;
    errors = { [field]: message };
  } else if (err.name === 'MulterError') {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 3 MB or smaller' : err.message;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Your session has expired. Please log in again';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON';
  }

  if (status >= 500) console.error(err);

  res.status(status).json({
    message: status >= 500 && process.env.NODE_ENV === 'production' ? 'Something went wrong on the server' : message,
    ...(errors ? { errors } : {}),
  });
};

module.exports = { notFound, errorHandler };
