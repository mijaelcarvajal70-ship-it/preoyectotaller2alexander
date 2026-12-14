/**
 * Error de aplicación controlado con código HTTP para servicios y DTOs.
 */
export class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}

/**
 * Envuelve controladores async para capturar excepciones de forma uniforme.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch((error) => {
      if (error instanceof AppError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      return next(error);
    });
  };
}
