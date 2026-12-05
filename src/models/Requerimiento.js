const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

const { Schema } = mongoose;

// Habilidad requerida por un Requerimiento.
const habilidadRequeridaSchema = new Schema({
  nombre: { type: String, required: true, trim: true },
  nivelMinimo: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
    validate: { validator: Number.isInteger, message: 'nivelMinimo debe ser un entero' },
  },
  peso: { type: Number, required: true, min: 0.0001 },
}, { _id: false });

const requerimientoSchema = new Schema({
  titulo: { type: String, required: true, unique: true, trim: true },
  descripcion: { type: String, trim: true },
  perfilRequerido: { type: String, enum: ['funcional', 'desarrollador'] },
  estado: { type: String, enum: ['abierto', 'en_curso', 'cerrado'], default: 'abierto' },
  habilidadesRequeridas: { type: [habilidadRequeridaSchema], default: [] },
}, { timestamps: true });

// Índice para filtrar por estado.
requerimientoSchema.index({ estado: 1 });

// Rechaza nombres de habilidad duplicados, sin distinguir mayúsculas.
requerimientoSchema.pre('validate', function validarNombresUnicos(next) {
  const nombres = (this.habilidadesRequeridas || [])
    .filter((h) => typeof h.nombre === 'string')
    .map((h) => h.nombre.trim().toLowerCase());
  if (nombres.length !== new Set(nombres).size) {
    return next(new AppError(400, 'habilidadesRequeridas tiene nombres duplicados'));
  }
  return next();
});

module.exports = mongoose.models.Requerimiento || mongoose.model('Requerimiento', requerimientoSchema);
