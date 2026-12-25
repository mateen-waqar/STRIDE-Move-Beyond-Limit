/**
 * Handles requests to undefined API routes.
 */
export function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

/**
 * Centralized Express error-handling middleware.
 * Hides internal 500 error details and stack traces in production.
 */
export function errorHandler(err, req, res, _next) {
  if (err.name === 'ValidationError' && err.errors) {
    // A failed cast describes the database, so visitors get plain words instead
    const [first] = Object.values(err.errors);
    const message = first?.name === 'CastError' ? `The ${first.path} is not valid.` : first?.message;
    return res.status(400).json({ success: false, message: message || 'Check the details.' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'That request is not valid.' });
  }

  const statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  const isProd = process.env.NODE_ENV === 'production';

  if (statusCode >= 500) {
    console.error(`[Error] ${req.method} ${req.originalUrl}:`, err.message);
  }

  const message =
    isProd && statusCode >= 500
      ? 'Internal Server Error'
      : err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(!isProd && { stack: err.stack }),
  });
}
