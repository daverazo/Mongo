const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod;

/** Levanta un MongoDB en memoria y conecta Mongoose a él. */
async function conectarDBPrueba() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  return mongoose.connection;
}

/** Vacía todas las colecciones sin borrar los índices. */
async function limpiarDBPrueba() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

/** Cierra la conexión de Mongoose y detiene el servidor en memoria. */
async function cerrarDBPrueba() {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
    mongod = undefined;
  }
}

module.exports = { conectarDBPrueba, limpiarDBPrueba, cerrarDBPrueba };
