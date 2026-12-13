const ApiError = require('../utils/ApiError');
const ERROR = require('../errors/errorCodes');
const { NODE_ENV } = require('../config/env');

const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    if (err.code === '22P02') {
      error = new ApiError(400, 'Invalid identifier format', ERROR.VALIDATION_ERROR);
    } else if (err.code === '23505') {
      error = new ApiError(409, 'Resource already exists', ERROR.DUPLICATE_RESOURCE);
    } else if (err.code === '23503') {
      error = new ApiError(400, 'Referenced resource does not exist', ERROR.VALIDATION_ERROR);
    } else if (err.code === '23514') {
      error = new ApiError(400, 'Constraint validation failed', ERROR.VALIDATION_ERROR);
    } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      error = new ApiError(401, 'Invalid or expired token', ERROR.TOKEN_INVALID);
    } else {
      const statusCode = err.statusCode || 500;
      const message =
        statusCode >= 500 && NODE_ENV === 'production'
          ? 'Internal Server Error'
          : err.message || 'Internal Server Error';
      error = new ApiError(statusCode, message, ERROR.INTERNAL_ERROR);
    }
  }

  if (error.statusCode >= 500 && NODE_ENV !== 'test') {
    console.error('[Server Error]', err);
  }

  const response = {
    success: false,
    message: error.message,
    errorCode: error.errorCode,
    ...(error.details && error.details.length > 0 && { details: error.details }),
    ...(NODE_ENV === 'development' && { stack: err.stack }),
  };
  res.status(error.statusCode).json(response);
};

module.exports = errorHandler;
