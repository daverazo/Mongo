const mongoose = require('mongoose');
const Asignacion = require('../models/Asignacion');
const Persona = require('../models/Persona');
const Requerimiento = require('../models/Requerimiento');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { calcularPaginacion } = require('../services/paginacion.service');
const { calcularRanking } = require('../services/matching.service');

const ESTADOS = ['activa', 'finalizada', 'cancelada'];

function esObjetoPlano(valor) {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
}

/** Convierte un valor a ObjectId o lanza AppError(400). */
function aObjectId(valor, nombre) {
  if (typeof valor !== 'string' || !mongoose.isValidObjectId(valor)) {
    throw new AppError(400, `'${nombre}' tiene un formato de identificador inválido`);
  }
  return new mongoose.Types.ObjectId(valor);
}

/**
 * Puntuación de una persona para un requerimiento según el servicio de matching
 *. Si la persona no entra en el ranking (inactiva o de otro
 * perfil), su puntuación es 0.
 */
async function puntuacionDe(personaId, requerimientoId) {
  const totalPersonas = await Persona.countDocuments();
  const ranking = await calcularRanking(requerimientoId, {
    limite: Math.max(totalPersonas, 1),
  });
  const entrada = ranking.find((p) => String(p._id) === String(personaId));
  return entrada ? entrada.puntuacion : 0;
}

// Crear. El 409 lo produce el índice único
// compuesto y lo traduce el manejador de errores.
const crear = asyncHandler(async (req, res) => {
  if (!esObjetoPlano(req.body)) throw new AppError(400, 'El cuerpo debe ser un objeto');

  const { persona, requerimiento, estado } = req.body;
  const personaId = aObjectId(persona, 'persona');
  const requerimientoId = aObjectId(requerimiento, 'requerimiento');

  const [existePersona, existeRequerimiento] = await Promise.all([
    Persona.exists({ _id: personaId }),
    Requerimiento.exists({ _id: requerimientoId }),
  ]);
  if (!existePersona) throw new AppError(404, 'Persona no encontrada');
  if (!existeRequerimiento) throw new AppError(404, 'Requerimiento no encontrado');

  const datos = {
    persona: personaId,
    requerimiento: requerimientoId,
    puntuacion: await puntuacionDe(personaId, requerimientoId),
  };
  if (estado !== undefined) datos.estado = estado;

  const asignacion = await Asignacion.create(datos);
  res.status(201).json({ status: 'success', data: asignacion });
});

// Listado con $lookup + $unwind, paginado.
const listar = asyncHandler(async (req, res) => {
  const { pagina, tamanio, skip, limit } = calcularPaginacion(req.query);
  const filtro = {};

  if (req.query.estado !== undefined) {
    if (typeof req.query.estado !== 'string' || !ESTADOS.includes(req.query.estado.trim())) {
      throw new AppError(400, `'estado' debe ser uno de: ${ESTADOS.join(', ')}`);
    }
    filtro.estado = req.query.estado.trim();
  }
  if (req.query.persona !== undefined) filtro.persona = aObjectId(req.query.persona, 'persona');
  if (req.query.requerimiento !== undefined) {
    filtro.requerimiento = aObjectId(req.query.requerimiento, 'requerimiento');
  }

  const [total, datos] = await Promise.all([
    Asignacion.countDocuments(filtro),
    Asignacion.aggregate([
      { $match: filtro },
      { $sort: { _id: 1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: Persona.collection.name,
          localField: 'persona',
          foreignField: '_id',
          as: 'persona',
        },
      },
      { $unwind: '$persona' },
      {
        $lookup: {
          from: Requerimiento.collection.name,
          localField: 'requerimiento',
          foreignField: '_id',
          as: 'requerimiento',
        },
      },
      { $unwind: '$requerimiento' },
      { $sort: { _id: 1 } },
    ]),
  ]);

  res.status(200).json({ status: 'success', total, pagina, tamanio, data: datos });
});

// Carga de una persona: asignaciones activas agrupadas con $group.
const carga = asyncHandler(async (req, res) => {
  const personaId = aObjectId(req.params.personaId, 'personaId');
  const persona = await Persona.findById(personaId).select('nombre').lean();
  if (!persona) throw new AppError(404, 'Persona no encontrada');

  const [grupo] = await Asignacion.aggregate([
    { $match: { persona: personaId, estado: 'activa' } },
    { $group: { _id: '$persona', asignacionesActivas: { $sum: 1 } } },
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      persona: { _id: persona._id, nombre: persona.nombre },
      asignacionesActivas: grupo ? grupo.asignacionesActivas : 0,
    },
  });
});

module.exports = { crear, listar, carga };
