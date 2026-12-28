/**
 * Wraps an async Express handler so any rejected promise is forwarded
 * to the centralized error middleware via next(err).
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
