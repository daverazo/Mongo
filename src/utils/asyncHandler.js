/**
 * Envuelve un controlador async para que cualquier excepción o promesa
 * rechazada llegue al manejador de errores mediante next(err).
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
