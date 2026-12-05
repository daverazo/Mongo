const mongoose = require('mongoose');

/**
 * Conecta con MongoDB (local o Atlas) usando la URI indicada.
 * Al conectar registra el nombre de la base de datos y sincroniza los índices
 * de los modelos ya registrados en Mongoose (los modelos deben haberse
 * importado antes de llamar a esta función).
 * Si algo falla, registra el error y termina el proceso con código 1.
 */
async function conectarDB(uri) {
  try {
    await mongoose.connect(uri);
    console.log(`MongoDB conectado: ${mongoose.connection.name}`);
    await mongoose.syncIndexes();
  } catch (error) {
    console.error(`Error al conectar con MongoDB: ${error.message}`);
    process.exit(1);
  }
}

module.exports = { conectarDB };
