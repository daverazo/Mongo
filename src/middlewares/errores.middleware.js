const AppError = require('../utils/AppError');

const responder = (res, statusCode, cuerpo) =>
  res.status(statusCode).json({ status: 'error', ...cuerpo });

/**
 * Middleware final de Express que convierte cualquier error en una respuesta
 * JSON con formato uniforme.
 */
// eslint-disable-next-line no-unused-vars
function manejadorErrores(err, req, res, next) {
  // Si ya se envió la respuesta, delegar en el manejador por defecto de Express.
  if (res.headersSent) return next(err);

  // 1. Errores de la aplicación
  if (err instanceof AppError) {
    return responder(res, err.statusCode, { message: err.message });
  }

  // 1b. Validación con Zod
  if (err && err.name === 'ZodError') {
    const errores = err.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message }));
    return responder(res, 400, { message: 'Error de validación', errores });
  }

  // 2. Validación de Mongoose: lista de campos inválidos
  if (err && err.name === 'ValidationError' && err.errors) {
    const errores = Object.keys(err.errors).map((campo) => ({
      campo,
      mensaje: err.errors[campo].message,
    }));
    return responder(res, 400, { message: 'Error de validación', errores });
  }

  // 3. _id con formato inválido u otro valor que no se puede convertir
  if (err && err.name === 'CastError') {
    return responder(res, 400, {
      message: `Valor inválido para el campo ${err.path}`,
    });
  }

  // 4. Clave duplicada
  if (err && err.code === 11000) {
    const origen = err.keyValue || err.keyPattern || {};
    const campos = Object.keys(origen);
    return responder(res, 409, {
      message: campos.length
        ? `Valor duplicado en el campo: ${campos.join(', ')}`
        : 'Valor duplicado',
      campos,
    });
  }

  // 5. JSON mal formado (express.json)
  if (err && err.type === 'entity.parse.failed') {
    return responder(res, 400, { message: 'Solicitud inválida' });
  }

  // 6. Error no previsto: se registra en el servidor, nunca se expone al cliente
  console.error('Error no controlado:', err && err.stack ? err.stack : err);
  return responder(res, 500, { message: 'Error interno del servidor' });
}

module.exports = manejadorErrores;

