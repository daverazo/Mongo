const mongoose = require('mongoose');
const Persona = require('../models/Persona');
const Requerimiento = require('../models/Requerimiento');
const AppError = require('../utils/AppError');

const LIMITE_POR_DEFECTO = 5;

function normalizarLimite(limite) {
  if (limite === undefined || limite === null || limite === '') return LIMITE_POR_DEFECTO;
  const n = Number(limite);
  if (!Number.isInteger(n) || n < 1) throw new AppError(400, 'limite debe ser un entero positivo');
  return n;
}

function normalizarMinimo(minimo) {
  if (minimo === undefined || minimo === null || minimo === '') return undefined;
  const n = Number(minimo);
  if (!Number.isFinite(n)) throw new AppError(400, 'minimo debe ser un número');
  return n;
}

/**
 * Construye el pipeline de agregación del matching.
 * Usa $match, $unwind, $group, $sort, $limit y $project.
 */
function construirPipeline(requerimiento, pesoTotal, limite, minimo) {
  const requeridas = (requerimiento.habilidadesRequeridas || []).map((h) => ({
    nombre: h.nombre,
    nivelMinimo: h.nivelMinimo,
    peso: h.peso,
  }));

  const filtro = { activo: true };
  if (requerimiento.perfilRequerido) filtro.perfil = requerimiento.perfilRequerido;

  // Nivel que la persona tiene en la habilidad requerida `$$hr` (0 si no la posee).
  const nivelPersona = {
    $ifNull: [
      {
        $max: {
          $map: {
            input: {
              $filter: {
                input: '$habilidades',
                as: 'h',
                cond: { $eq: ['$$h.nombre', '$$hr.nombre'] },
              },
            },
            as: 'hm',
            in: '$$hm.nivel',
          },
        },
      },
      0,
    ],
  };

  const pipeline = [
    { $match: filtro },
    {
      $project: {
        nombre: 1,
        perfil: 1,
        habilidades: 1,
        cubiertas: {
          $filter: {
            input: { $literal: requeridas },
            as: 'hr',
            cond: { $gte: [nivelPersona, '$$hr.nivelMinimo'] },
          },
        },
      },
    },
    { $unwind: { path: '$cubiertas', preserveNullAndEmptyArrays: true } },
    {
      $group: {
        _id: '$_id',
        nombre: { $first: '$nombre' },
        perfil: { $first: '$perfil' },
        habilidades: { $first: '$habilidades' },
        pesoCubierto: { $sum: '$cubiertas.peso' },
      },
    },
    {
      $project: {
        nombre: 1,
        perfil: 1,
        habilidades: 1,
        puntuacion: pesoTotal > 0
          ? { $multiply: [{ $divide: ['$pesoCubierto', pesoTotal] }, 100] }
          : { $literal: 0 },
      },
    },
  ];

  if (minimo !== undefined) pipeline.push({ $match: { puntuacion: { $gte: minimo } } });
  pipeline.push({ $sort: { puntuacion: -1, nombre: 1 } });
  pipeline.push({ $limit: limite });
  return pipeline;
}

/**
 * Calcula el ranking de personas para un requerimiento.
 *
 * @param {string|ObjectId} requerimientoId
 * @param {{limite?: number, minimo?: number}} [opciones]
 * @returns {Promise<Array>} personas con `puntuacion`, `habilidadesCubiertas` y `habilidadesFaltantes`
 */
async function calcularRanking(requerimientoId, { limite, minimo } = {}) {
  const limiteEfectivo = normalizarLimite(limite);
  const minimoEfectivo = normalizarMinimo(minimo);

  if (!mongoose.isValidObjectId(requerimientoId)) {
    throw new AppError(400, 'Identificador con formato inválido');
  }
  const requerimiento = await Requerimiento.findById(requerimientoId).lean();
  if (!requerimiento) throw new AppError(404, 'Requerimiento no encontrado');

  const requeridas = requerimiento.habilidadesRequeridas || [];
  // Guarda contra división por cero (la suma debería ser siempre > 0).
  const pesoTotal = requeridas.reduce((acc, h) => acc + h.peso, 0);

  const pipeline = construirPipeline(requerimiento, pesoTotal, limiteEfectivo, minimoEfectivo);
  const resultado = await Persona.aggregate(pipeline);

  // Habilidades cubiertas y faltantes calculadas en JavaScript.
  return resultado.map((p) => {
    const cubiertas = [];
    const faltantes = [];
    for (const req of requeridas) {
      const nivel = (p.habilidades || [])
        .filter((h) => h.nombre === req.nombre)
        .reduce((max, h) => Math.max(max, h.nivel), 0);
      (nivel >= req.nivelMinimo ? cubiertas : faltantes).push(req.nombre);
    }
    return {
      _id: p._id,
      nombre: p.nombre,
      perfil: p.perfil,
      puntuacion: p.puntuacion,
      habilidadesCubiertas: cubiertas,
      habilidadesFaltantes: faltantes,
    };
  });
}

module.exports = { calcularRanking };
