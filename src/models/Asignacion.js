const mongoose = require('mongoose');

const { Schema } = mongoose;

// Colección puente de la relación muchos a muchos Persona <-> Requerimiento.
const asignacionSchema = new Schema({
  persona: { type: Schema.Types.ObjectId, ref: 'Persona', required: true },
  requerimiento: { type: Schema.Types.ObjectId, ref: 'Requerimiento', required: true },
  puntuacion: { type: Number, required: true, min: 0, max: 100 },
  estado: { type: String, enum: ['activa', 'finalizada', 'cancelada'], default: 'activa' },
  fecha: { type: Date, default: Date.now },
}, {
  // Mongoose pluralizaría "Asignacion" como "asignacions"; los scripts de práctica usan "asignaciones".
  collection: 'asignaciones',
});

// Una persona no puede asignarse dos veces al mismo requerimiento.
asignacionSchema.index({ persona: 1, requerimiento: 1 }, { unique: true });

module.exports = mongoose.models.Asignacion || mongoose.model('Asignacion', asignacionSchema);
