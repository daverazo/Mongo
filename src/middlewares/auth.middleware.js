const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

const MENSAJE_NO_AUTENTICADO = 'No autenticado: token ausente, inválido o expirado';

/**
 * Verifica el header `Authorization: Bearer <token>` y adjunta el payload
 * del token a `req.usuario` con la forma `{ id, rol }`.
 * Responde 401 si el token falta, es inválido o está expirado.
 */
function autenticarToken(req, res, next) {
  const header = req.headers.authorization;

  if (typeof header !== 'string') {
    return next(new AppError(401, MENSAJE_NO_AUTENTICADO));
  }

  const partes = header.trim().split(/\s+/);
  if (partes.length !== 2 || partes[0].toLowerCase() !== 'bearer' || !partes[1]) {
    return next(new AppError(401, MENSAJE_NO_AUTENTICADO));
  }

  try {
    const payload = jwt.verify(partes[1], process.env.JWT_SECRET);
    if (!payload || typeof payload !== 'object' || !payload.id || !payload.rol) {
      return next(new AppError(401, MENSAJE_NO_AUTENTICADO));
    }
    req.usuario = { id: payload.id, rol: payload.rol };
    return next();
  } catch (err) {
    // JsonWebTokenError, TokenExpiredError, NotBeforeError
    return next(new AppError(401, MENSAJE_NO_AUTENTICADO));
  }
}

/**
 * Permite el acceso solo a los usuarios cuyo rol está en la lista.
 * Debe usarse después de `autenticarToken`.
 * Responde 403 si el rol no está permitido.
 */
function autorizarRol(...roles) {
  return function autorizar(req, res, next) {
    if (!req.usuario) {
      return next(new AppError(401, MENSAJE_NO_AUTENTICADO));
    }
    if (!roles.includes(req.usuario.rol)) {
      return next(new AppError(403, 'No tienes permisos para realizar esta operación'));
    }
    return next();
  };
}

module.exports = { autenticarToken, autorizarRol };
