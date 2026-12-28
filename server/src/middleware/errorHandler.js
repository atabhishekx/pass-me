import multer from 'multer';
import { env } from '../config/env.js';

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error.';
  let errors = err.details || null;

  // Mongoose invalid ObjectId / cast error
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}.`;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed.';
    errors = Object.values(err.errors).reduce((acc, fieldError) => {
      acc[fieldError.path] = fieldError.message;
      return acc;
    }, {});
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldLabel = duplicateFields.length ? duplicateFields.join(', ') : 'value';
    message = `A record with this ${fieldLabel} already exists.`;
  }

  // Multer upload errors
  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Banner image must not exceed 5 MB.';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected upload field. Use "banner" for event banner uploads.';
    } else {
      message = err.message;
    }
  }

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON in request body.';
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Session expired. Please log in again.';
  }

  // Avoid leaking internal error details for unexpected 500s in production
  if (statusCode === 500 && env.isProduction) {
    message = 'Something went wrong on our end. Please try again later.';
  }

  if (statusCode >= 500 && !env.isProduction) {
    console.error('[error]', err);
  }

  const response = {
    success: false,
    message,
    ...(errors && { errors }),
    ...(!env.isProduction && err.stack && { stack: err.stack }),
  };

  res.status(statusCode).json(response);
};
