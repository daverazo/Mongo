const Persona = require('../models/Persona');
const Asignacion = require('../models/Asignacion');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { calcularPaginacion } = require('../services/paginacion.service');

// Campos que el cliente puede enviar al crear o actualizar una Persona.
const CAMPOS_PERMITIDOS = [
  'nombre',
  'email',
  'perfil',
  'contacto',
  'habilidades',
  'etiquetas',
  'disponibilidadHoras',
  'activo',
];

const NO_ENCONTRADA = 'Persona no encontrada';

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

/**
 * Inserta un array de Personas con insertMany y ordered:false.
 * Los documentos que no pasan la validación del esquema se descartan antes de
 * insertar y se reportan junto con los duplicados (clave 11000).
 */
async function crearVarias(lista) {
  const errores = [];
  const validos = [];
  const indicesOriginales = [];

  lista.forEach((item, indice) => {
    if (!esObjetoPlano(item)) {
      errores.push({ indice, mensaje: 'El elemento debe ser un objeto' });
      return;
    }
    const doc = new Persona(filtrarCampos(item));
    const falla = doc.validateSync();
    if (falla) {
      errores.push({
        indice,
        mensaje: Object.values(falla.errors)
          .map((e) => `${e.path}: ${e.message}`)
          .join('; '),
      });
      return;
    }
    validos.push(doc);
    indicesOriginales.push(indice);
  });

  if (validos.length > 0) {
    try {
      await Persona.insertMany(validos, { ordered: false });
    } catch (err) {
      const escritura = err && (err.writeErrors || (err.result && err.result.getWriteErrors && err.result.getWriteErrors()));
      if (!Array.isArray(escritura)) throw err;
      for (const e of escritura) {
        const indiceValido = e.index !== undefined ? e.index : e.err && e.err.index;
        const detalle = (e.err && e.err.errmsg) || e.errmsg || 'Documento duplicado';
        const codigo = e.code !== undefined ? e.code : e.err && e.err.code;
        errores.push({
          indice: indicesOriginales[indiceValido],
          mensaje: codigo === 11000 ? `Documento duplicado: ${detalle}` : detalle,
        });
      }
    }
  }

  errores.sort((a, b) => a.indice - b.indice);
  return { insertadas: lista.length - errores.length, errores };
}

const crear = asyncHandler(async (req, res) => {
  if (Array.isArray(req.body)) {
    if (req.body.length === 0) {
      throw new AppError(400, 'El array de personas no puede estar vacío');
    }
    const resultado = await crearVarias(req.body);
    return res.status(201).json({ status: 'success', data: resultado });
  }
  if (!esObjetoPlano(req.body)) {
    throw new AppError(400, 'El cuerpo debe ser una persona o un array de personas');
  }
  const persona = await Persona.create(filtrarCampos(req.body));
  return res.status(201).json({ status: 'success', data: persona });
});

/** Escapa los caracteres especiales de expresiones regulares. */
function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Devuelve el valor como string no vacío, o undefined si no se indicó. Lanza 400 si no es texto. */
function textoDeQuery(valor, nombre) {
  if (valor === undefined) return undefined;
  if (typeof valor !== 'string') {
    throw new AppError(400, `'${nombre}' debe ser un texto`);
  }
  const limpio = valor.trim();
  return limpio === '' ? undefined : limpio;
}

/** Acepta `a,b` o `?etiquetas=a&etiquetas=b` y devuelve una lista de textos no vacíos. */
function listaDeQuery(valor, nombre) {
  if (valor === undefined) return [];
  const piezas = Array.isArray(valor) ? valor : [valor];
  const lista = [];
  for (const pieza of piezas) {
    if (typeof pieza !== 'string') {
      throw new AppError(400, `'${nombre}' debe ser un texto o una lista de textos`);
    }
    for (const parte of pieza.split(',')) {
      const limpia = parte.trim();
      if (limpia !== '') lista.push(limpia);
    }
  }
  return lista;
}

function campoValido(campo) {
  return campo === '_id' || Persona.schema.path(campo) !== undefined ||
    Persona.schema.pathType(campo) === 'nested';
}

/**
 * `ordenar` admite `campo`, `-campo` o `campo:asc|desc`, separados por coma.
 * Se añade `_id` como desempate para que la paginación sea estable.
 */
function construirOrden(valor) {
  const campos = listaDeQuery(valor, 'ordenar');
  const orden = {};
  for (const item of campos) {
    let campo = item;
    let sentido = 1;
    if (item.startsWith('-')) {
      campo = item.slice(1);
      sentido = -1;
    } else if (item.includes(':')) {
      const [nombre, dir] = item.split(':');
      campo = nombre;
      if (dir.toLowerCase() === 'desc') sentido = -1;
      else if (dir.toLowerCase() !== 'asc') {
        throw new AppError(400, `Sentido de orden inválido para '${nombre}'`);
      }
    }
    if (!campoValido(campo)) {
      throw new AppError(400, `No se puede ordenar por '${campo}'`);
    }
    orden[campo] = sentido;
  }
  if (orden._id === undefined) orden._id = 1;
  return orden;
}

/** `campos` es una proyección de inclusión separada por comas. */
function construirProyeccion(valor) {
  const campos = listaDeQuery(valor, 'campos');
  if (campos.length === 0) return undefined;
  const proyeccion = {};
  for (const campo of campos) {
    if (!campoValido(campo)) {
      throw new AppError(400, `Campo inválido en 'campos': '${campo}'`);
    }
    proyeccion[campo] = 1;
  }
  return proyeccion;
}

function construirFiltro(query) {
  const filtro = {};

  const perfil = textoDeQuery(query.perfil, 'perfil');
  if (perfil !== undefined) filtro.perfil = perfil;

  const nombre = textoDeQuery(query.nombre, 'nombre');
  if (nombre !== undefined) {
    filtro.nombre = { $regex: escaparRegex(nombre), $options: 'i' };
  }

  const habilidad = textoDeQuery(query.habilidad, 'habilidad');
  if (habilidad !== undefined) {
    filtro.habilidades = { $elemMatch: { nombre: habilidad } };
  }

  const ciudad = textoDeQuery(query.ciudad, 'ciudad');
  if (ciudad !== undefined) filtro['contacto.ciudad'] = ciudad;

  const etiquetas = listaDeQuery(query.etiquetas, 'etiquetas');
  if (etiquetas.length > 0) {
    const modo = textoDeQuery(query.modoEtiquetas, 'modoEtiquetas') || 'all';
    if (modo !== 'all' && modo !== 'in') {
      throw new AppError(400, "'modoEtiquetas' debe ser 'all' o 'in'");
    }
    filtro.etiquetas = modo === 'all' ? { $all: etiquetas } : { $in: etiquetas };
  }

  return filtro;
}

// Listado con filtros, orden, proyección y paginación.
const listar = asyncHandler(async (req, res) => {
  const { pagina, tamanio, skip, limit } = calcularPaginacion(req.query);
  const filtro = construirFiltro(req.query);
  const orden = construirOrden(req.query.ordenar);
  const proyeccion = construirProyeccion(req.query.campos);

  const [total, datos] = await Promise.all([
    Persona.countDocuments(filtro),
    Persona.find(filtro, proyeccion).sort(orden).skip(skip).limit(limit),
  ]);

  res.status(200).json({ status: 'success', total, pagina, tamanio, data: datos });
});

const obtenerPorId = asyncHandler(async (req, res) => {
  const persona = await Persona.findById(req.params.id);
  if (!persona) throw new AppError(404, NO_ENCONTRADA);
  res.status(200).json({ status: 'success', data: persona });
});

const actualizar = asyncHandler(async (req, res) => {
  if (!esObjetoPlano(req.body)) {
    throw new AppError(400, 'El cuerpo debe ser un objeto');
  }
  const cambios = filtrarCampos(req.body);
  if (Object.keys(cambios).length === 0) {
    throw new AppError(400, 'No se indicó ningún campo válido para actualizar');
  }
  const persona = await Persona.findByIdAndUpdate(
    req.params.id,
    { $set: cambios },
    { new: true, runValidators: true }
  );
  if (!persona) throw new AppError(404, NO_ENCONTRADA);
  res.status(200).json({ status: 'success', data: persona });
});

// Borrado en cascada: la Persona y sus Asignaciones.
const eliminar = asyncHandler(async (req, res) => {
  const persona = await Persona.findByIdAndDelete(req.params.id);
  if (!persona) throw new AppError(404, NO_ENCONTRADA);
  await Asignacion.deleteMany({ persona: persona._id });
  res.status(200).json({ status: 'success', message: 'Eliminado correctamente' });
});

// ---------------------------------------------------------------------------
// Actualizaciones con operadores atómicos
// ---------------------------------------------------------------------------

const HABILIDAD_NO_ENCONTRADA = 'La persona no tiene esa habilidad';

function exigirCuerpoObjeto(req) {
  if (!esObjetoPlano(req.body)) {
    throw new AppError(400, 'El cuerpo debe ser un objeto');
  }
  return req.body;
}

function exigirNombre(valor) {
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new AppError(400, "'nombre' es obligatorio y debe ser un texto");
  }
  return valor.trim();
}

/** Aplica la actualización y responde 404 si la Persona no existe. */
async function aplicarActualizacion(id, filtroExtra, cambios, { habilidadObligatoria = false } = {}) {
  const persona = await Persona.findOneAndUpdate(
    { _id: id, ...filtroExtra },
    cambios,
    { new: true }
  );
  if (persona) return persona;
  // Distinguir entre Persona inexistente y habilidad inexistente.
  if (habilidadObligatoria && (await Persona.exists({ _id: id }))) {
    throw new AppError(404, HABILIDAD_NO_ENCONTRADA);
  }
  throw new AppError(404, NO_ENCONTRADA);
}

/**
 * PATCH /api/personas/:id/habilidades
 * Cuerpo: { accion, ... } con accion:
 *  - 'agregar'          { habilidad: { nombre, nivel, anios } }  -> $push + $each si el nombre no existe (9.1)
 *  - 'quitar'           { nombre }                               -> $pull por nombre (9.3)
 *  - 'incrementarAnios' { nombre, anios }                        -> $inc sobre habilidades.$.anios (9.5)
 *  - 'registrarNivel'   { nombre, nivel }                        -> $max sobre habilidades.$.nivel (9.6)
 */
const actualizarHabilidades = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const cuerpo = exigirCuerpoObjeto(req);
  let persona;

  switch (cuerpo.accion) {
    case 'agregar': {
      if (!esObjetoPlano(cuerpo.habilidad)) {
        throw new AppError(400, "'habilidad' es obligatoria y debe ser un objeto");
      }
      const { nombre, nivel, anios } = cuerpo.habilidad;
      const habilidad = { nombre, nivel, anios };
      // Validar la habilidad con las reglas del subesquema (7.10).
      const falla = new Persona({ habilidades: [habilidad] }).validateSync('habilidades');
      if (falla) {
        const detalle = Object.values(falla.errors)
          .map((e) => `${e.path}: ${e.message}`)
          .join('; ');
        throw new AppError(400, `Habilidad inválida: ${detalle}`);
      }
      const nombreLimpio = String(nombre).trim();
      habilidad.nombre = nombreLimpio;
      persona = await Persona.findOneAndUpdate(
        { _id: id, 'habilidades.nombre': { $ne: nombreLimpio } },
        { $push: { habilidades: { $each: [habilidad] } } },
        { new: true }
      );
      if (!persona) {
        // O no existe la Persona, o ya tenía la habilidad: en ese caso no cambia nada.
        persona = await Persona.findById(id);
        if (!persona) throw new AppError(404, NO_ENCONTRADA);
      }
      break;
    }
    case 'quitar': {
      const nombre = exigirNombre(cuerpo.nombre);
      persona = await aplicarActualizacion(id, {}, { $pull: { habilidades: { nombre } } });
      break;
    }
    case 'incrementarAnios': {
      const nombre = exigirNombre(cuerpo.nombre);
      if (typeof cuerpo.anios !== 'number' || !Number.isFinite(cuerpo.anios) || cuerpo.anios < 0) {
        throw new AppError(400, "'anios' debe ser un número mayor o igual a 0");
      }
      persona = await aplicarActualizacion(
        id,
        { 'habilidades.nombre': nombre },
        { $inc: { 'habilidades.$.anios': cuerpo.anios } },
        { habilidadObligatoria: true }
      );
      break;
    }
    case 'registrarNivel': {
      const nombre = exigirNombre(cuerpo.nombre);
      if (!Number.isInteger(cuerpo.nivel) || cuerpo.nivel < 1 || cuerpo.nivel > 5) {
        throw new AppError(400, "'nivel' debe ser un entero entre 1 y 5");
      }
      persona = await aplicarActualizacion(
        id,
        { 'habilidades.nombre': nombre },
        { $max: { 'habilidades.$.nivel': cuerpo.nivel } },
        { habilidadObligatoria: true }
      );
      break;
    }
    default:
      throw new AppError(
        400,
        "'accion' debe ser 'agregar', 'quitar', 'incrementarAnios' o 'registrarNivel'"
      );
  }

  res.status(200).json({ status: 'success', data: persona });
});

/**
 * PATCH /api/personas/:id/etiquetas
 * Cuerpo: { accion, ... } con accion:
 *  - 'agregar'      { etiquetas: [..] } -> $addToSet + $each, sin duplicados (9.2)
 *  - 'quitarUltima'                     -> $pop (9.4)
 */
const actualizarEtiquetas = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const cuerpo = exigirCuerpoObjeto(req);
  let cambios;

  if (cuerpo.accion === 'agregar') {
    if (
      !Array.isArray(cuerpo.etiquetas) ||
      cuerpo.etiquetas.length === 0 ||
      cuerpo.etiquetas.some((e) => typeof e !== 'string' || e.trim() === '')
    ) {
      throw new AppError(400, "'etiquetas' debe ser un array no vacío de textos no vacíos");
    }
    cambios = { $addToSet: { etiquetas: { $each: cuerpo.etiquetas.map((e) => e.trim()) } } };
  } else if (cuerpo.accion === 'quitarUltima') {
    cambios = { $pop: { etiquetas: 1 } };
  } else {
    throw new AppError(400, "'accion' debe ser 'agregar' o 'quitarUltima'");
  }

  const persona = await aplicarActualizacion(id, {}, cambios);
  res.status(200).json({ status: 'success', data: persona });
});

// Campos opcionales que pueden eliminarse con $unset.
const CAMPOS_OPCIONALES = ['contacto.ciudad', 'contacto.telefono'];

/**
 * PATCH /api/personas/:id/campos-opcionales
 * Cuerpo: { quitar: ['contacto.telefono', ...] } -> $unset
 */
const quitarCamposOpcionales = asyncHandler(async (req, res) => {
  const cuerpo = exigirCuerpoObjeto(req);
  const { quitar } = cuerpo;
  if (
    !Array.isArray(quitar) ||
    quitar.length === 0 ||
    quitar.some((c) => !CAMPOS_OPCIONALES.includes(c))
  ) {
    throw new AppError(
      400,
      `'quitar' debe ser un array no vacío con valores de: ${CAMPOS_OPCIONALES.join(', ')}`
    );
  }
  const unset = {};
  for (const campo of quitar) unset[campo] = '';
  const persona = await aplicarActualizacion(req.params.id, {}, { $unset: unset });
  res.status(200).json({ status: 'success', data: persona });
});

module.exports = {
  crear,
  listar,
  obtenerPorId,
  actualizar,
  eliminar,
  actualizarHabilidades,
  actualizarEtiquetas,
  quitarCamposOpcionales,
};

