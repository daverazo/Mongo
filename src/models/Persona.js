const mongoose = require('mongoose');

const { Schema } = mongoose;

// Subdocumento embebido: habilidad de una persona.
const habilidadSchema = new Schema({
  nombre: { type: String, required: true, trim: true },
  nivel: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
    validate: {
      validator: Number.isInteger,
      message: 'nivel debe ser un entero entre 1 y 5',
    },
  },
  anios: { type: Number, required: true, min: 0 },
});

const personaSchema = new Schema(
  {
    nombre: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    perfil: {
      type: String,
      required: true,
      enum: ['funcional', 'desarrollador'],
    },
    contacto: {
      ciudad: { type: String, trim: true },
      telefono: { type: String, trim: true },
    },
    habilidades: { type: [habilidadSchema], default: [] },
    etiquetas: { type: [String], default: [] },
    // Horas semanales disponibles para nuevos requerimientos.
    disponibilidadHoras: { type: Number, min: 0, default: 40 },
    activo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Índices explícitos (el único de email viene de `unique: true`).
personaSchema.index({ perfil: 1 });
personaSchema.index({ 'habilidades.nombre': 1 });
personaSchema.index({ perfil: 1, 'contacto.ciudad': 1 });

module.exports =
  mongoose.models.Persona || mongoose.model('Persona', personaSchema);
