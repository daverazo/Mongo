const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const MENSAJE_LOGIN_INVALIDO = 'Credenciales inválidas';

/**
 * POST /api/auth/registro
 * Crea un Usuario; el hash bcrypt lo aplica el hook pre('save') del modelo.
 * El 409 por email duplicado lo produce el
 * manejador de errores a partir del error 11000 del índice único.
 */
const registro = asyncHandler(async (req, res) => {
  const { email, password, rol } = req.body || {};

  // Solo se aceptan cadenas: evita inyección de operadores ({ "$ne": ... }).
  if (typeof email !== 'string' || !email.trim()) {
    throw new AppError(400, 'El campo email es obligatorio');
  }
  if (typeof password !== 'string' || password.length < 8) {
    throw new AppError(400, 'La contraseña debe tener al menos 8 caracteres');
  }
  if (rol !== undefined && typeof rol !== 'string') {
    throw new AppError(400, 'El campo rol no es válido');
  }

  const usuario = await Usuario.create({ email, password, rol });

  // toJSON del modelo elimina `password`.
  res.status(201).json({ status: 'success', data: usuario });
});

/**
 * POST /api/auth/login
 * Devuelve un JWT con payload { id, rol } (lo lee auth.middleware.js).
 * Mismo 401 y mensaje ante cualquier fallo.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError(401, MENSAJE_LOGIN_INVALIDO);
  }

  const usuario = await Usuario.findOne({ email: email.trim().toLowerCase() }).select('+password');
  const coincide = usuario ? await usuario.compararPassword(password) : false;
  if (!coincide) {
    throw new AppError(401, MENSAJE_LOGIN_INVALIDO);
  }

  const token = jwt.sign(
    { id: usuario._id.toString(), rol: usuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

  res.status(200).json({ status: 'success', token });
});

module.exports = { registro, login };
