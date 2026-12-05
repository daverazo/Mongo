const Requerimiento = require('../models/Requerimiento');
const Asignacion = require('../models/Asignacion');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { calcularPaginacion } = require('../services/paginacion.service');
const { calcularRanking } = require('../services/matching.service');

const CAMPOS_PERMITIDOS = [
  'titulo',
  'descripcion',
  'perfilRequerido',
  'estado',
  'habilidadesRequeridas',
];

const NO_ENCONTRADO = 'Requerimiento no encontrado';

function esObjetoPlano(valor) {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
}

/** Copia solo los campos permitidos del cuerpo recibido. */
function filtrarCampos(cuerpo) {
  const datos = {};
  for (const campo of CAMPOS_PERMITIDOS) {
    if (cuerpo[campo] !== undefined) datos[campo] = cuerpo[campo];
  }
  return datos;
}

// Crear (responde 201). El hook pre('validate') rechaza habilidades duplicadas.
const crear = asyncHandler(async (req, res) => {
  if (!esObjetoPlano(req.body)) {
    throw new AppError(400, 'El cuerpo debe ser un objeto');
  }
  const requerimiento = await Requerimiento.create(filtrarCampos(req.body));
  res.status(201).json({ status: 'success', data: requerimiento });
});

// Listado con filtro por estado y paginación.
const listar = asyncHandler(async (req, res) => {
  const { pagina, tamanio, skip, limit } = calcularPaginacion(req.query);
  const filtro = {};

  if (req.query.estado !== undefined) {
    if (typeof req.query.estado !== 'string') {
      throw new AppError(400, "'estado' debe ser un texto");
    }
    const estado = req.query.estado.trim();
    if (estado !== '') filtro.estado = estado;
  }

  const [total, datos] = await Promise.all([
    Requerimiento.countDocuments(filtro),
    Requerimiento.find(filtro).sort({ _id: 1 }).skip(skip).limit(limit),
  ]);

  res.status(200).json({ status: 'success', total, pagina, tamanio, data: datos });
});

const obtenerPorId = asyncHandler(async (req, res) => {
  const requerimiento = await Requerimiento.findById(req.params.id);
  if (!requerimiento) throw new AppError(404, NO_ENCONTRADO);
  res.status(200).json({ status: 'success', data: requerimiento });
});

// Se carga el documento y se usa save() (no findByIdAndUpdate) para que se ejecute
// el hook pre('validate') que rechaza habilidades duplicadas.
const actualizar = asyncHandler(async (req, res) => {
  if (!esObjetoPlano(req.body)) {
    throw new AppError(400, 'El cuerpo debe ser un objeto');
  }
  const cambios = filtrarCampos(req.body);
  if (Object.keys(cambios).length === 0) {
    throw new AppError(400, 'No se indicó ningún campo válido para actualizar');
  }
  const requerimiento = await Requerimiento.findById(req.params.id);
  if (!requerimiento) throw new AppError(404, NO_ENCONTRADO);

  requerimiento.set(cambios);
  await requerimiento.save();
  res.status(200).json({ status: 'success', data: requerimiento });
});

// Borrado en cascada: el Requerimiento y sus Asignaciones.
const eliminar = asyncHandler(async (req, res) => {
  const requerimiento = await Requerimiento.findByIdAndDelete(req.params.id);
  if (!requerimiento) throw new AppError(404, NO_ENCONTRADO);
  await Asignacion.deleteMany({ requerimiento: requerimiento._id });
  res.status(200).json({ status: 'success', message: 'Eliminado correctamente' });
});

// Ranking de personas para un requerimiento.
// El servicio valida `limite`, `minimo` y el formato del id, y lanza 400/404.
const matching = asyncHandler(async (req, res) => {
  const { limite, minimo } = req.query;
  const ranking = await calcularRanking(req.params.id, { limite, minimo });
  res.status(200).json({ status: 'success', total: ranking.length, data: ranking });
});

module.exports = { crear, listar, obtenerPorId, actualizar, eliminar, matching };

