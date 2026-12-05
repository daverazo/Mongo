const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const { Schema } = mongoose;

const usuarioSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
  rol: { type: String, enum: ['admin', 'lector'], default: 'lector' },
});

// Hashea la contraseña con bcrypt solo cuando cambia.
// Hook async sin `next`: un error lanzado rechaza save() directamente.
usuarioSchema.pre('save', async function hashearPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compara una contraseña en texto plano con el hash almacenado.
// Requiere haber cargado el documento con `.select('+password')`.
usuarioSchema.methods.compararPassword = function compararPassword(candidato) {
  return bcrypt.compare(candidato, this.password);
};

// Nunca serializar el hash en respuestas JSON.
usuarioSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.models.Usuario || mongoose.model('Usuario', usuarioSchema);
