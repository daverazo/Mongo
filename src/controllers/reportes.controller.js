const mongoose = require('mongoose');
const Persona = require('../models/Persona');
const Requerimiento = require('../models/Requerimiento');
const Asignacion = require('../models/Asignacion');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { calcularPaginacion } = require('../services/paginacion.service');

/** Valida `limite` opcional: entero positivo o AppError(400). */
function leerLimite(valor) {
  if (valor === undefined) return null;
  if (typeof valor !== 'string' || !/^\d+$/.test(valor) || Number(valor) < 1) {
    throw new AppError(400, "'limite' debe ser un entero positivo");
  }
  return Number(valor);
}

// Reporte de habilidades: $unwind + $group, orden
// descendente por cantidad de personas y parámetro `limite`.
const habilidades = asyncHandler(async (req, res) => {
  const limite = leerLimite(req.query.limite);

  const pipeline = [
    { $unwind: '$habilidades' },
    {
      $group: {
        _id: '$habilidades.nombre',
        cantidadPersonas: { $sum: 1 },
        nivelPromedio: { $avg: '$habilidades.nivel' },
        maxAnios: { $max: '$habilidades.anios' },
      },
    },
    { $sort: { cantidadPersonas: -1, _id: 1 } },
  ];
  if (limite !== null) pipeline.push({ $limit: limite });
  pipeline.push({
    $project: {
      _id: 0,
      nombre: '$_id',
      cantidadPersonas: 1,
      nivelPromedio: 1,
      maxAnios: 1,
    },
  });

  const data = await Persona.aggregate(pipeline);
  res.status(200).json({ status: 'success', data });
});

// Reporte por perfil: $group por perfil.
const perfiles = asyncHandler(async (req, res) => {
  const data = await Persona.aggregate([
    { $group: { _id: '$perfil', cantidad: { $sum: 1 } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, perfil: '$_id', cantidad: 1 } },
  ]);
  res.status(200).json({ status: 'success', data });
});

// Cobertura de un requerimiento: por cada habilidad requerida,
// cuántas personas tienen esa habilidad con nivel >= nivelMinimo.
const cobertura = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, "'id' tiene un formato de identificador inválido");
  }
  const requerimiento = await Requerimiento.findById(id).lean();
  if (!requerimiento) throw new AppError(404, 'Requerimiento no encontrado');

  const data = await Promise.all(
    requerimiento.habilidadesRequeridas.map(async (hr) => ({
      nombre: hr.nombre,
      nivelMinimo: hr.nivelMinimo,
      peso: hr.peso,
      personasQueCumplen: await Persona.countDocuments({
        habilidades: { $elemMatch: { nombre: hr.nombre, nivel: { $gte: hr.nivelMinimo } } },
      }),
    }))
  );

  res.status(200).json({
    status: 'success',
    data: { requerimiento: { _id: requerimiento._id, titulo: requerimiento.titulo }, cobertura: data },
  });
});

// Personas sin asignaciones: $lookup y $size: 0.
const personasSinAsignacion = asyncHandler(async (req, res) => {
  const { pagina, tamanio, skip, limit } = calcularPaginacion(req.query);

  const base = [
    {
      $lookup: {
        from: Asignacion.collection.name,
        localField: '_id',
        foreignField: 'persona',
        as: 'asignaciones',
      },
    },
    { $match: { $expr: { $eq: [{ $size: '$asignaciones' }, 0] } } },
  ];

  const [conteo, data] = await Promise.all([
    Persona.aggregate([...base, { $count: 'total' }]),
    Persona.aggregate([
      ...base,
      { $sort: { nombre: 1, _id: 1 } },
      { $skip: skip },
      { $limit: limit },
      { $project: { asignaciones: 0 } },
    ]),
  ]);

  res.status(200).json({
    status: 'success',
    total: conteo.length ? conteo[0].total : 0,
    pagina,
    tamanio,
    data,
  });
});

// Consulta con $expr: personas con alguna habilidad cuyos años
// de experiencia superan el doble de su nivel (compara dos campos del mismo
// elemento: `anios` contra un valor derivado de `nivel`).
const experienciaDestacada = asyncHandler(async (req, res) => {
  const data = await Persona.find({
    $expr: {
      $anyElementTrue: {
        $map: {
          input: '$habilidades',
          as: 'h',
          in: { $gt: ['$$h.anios', { $multiply: ['$$h.nivel', 2] }] },
        },
      },
    },
  })
    .select('nombre perfil habilidades')
    .sort({ nombre: 1 })
    .lean();

  res.status(200).json({ status: 'success', total: data.length, data });
});

module.exports = { habilidades, perfiles, cobertura, personasSinAsignacion, experienciaDestacada };
