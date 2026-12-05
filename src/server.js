const mongoose = require('mongoose');
const { cargarVariablesEntorno } = require('./config/env');
const { conectarDB } = require('./config/db');
// Registra los modelos antes de conectar para que syncIndexes() los encuentre.
require('./models');
const app = require('./app');

let servidor;
let cerrando = false;

function cerrarServidor() {
  return new Promise((resolve) => {
    if (!servidor) return resolve();
    servidor.close(() => resolve());
  });
}

// Cierre por error fatal: registra, cierra el servidor y termina con código 1.
async function cierreFatal(descripcion, detalle) {
  console.error(`${descripcion}:`, detalle);
  if (cerrando) return;
  cerrando = true;
  // Evita que el proceso quede colgado si close() no termina.
  setTimeout(() => process.exit(1), 5000).unref();
  await cerrarServidor();
  process.exit(1);
}

// Cierre ordenado: servidor y conexión a la base de datos, código 0.
async function cierreOrdenado() {
  if (cerrando) return;
  cerrando = true;
  try {
    await cerrarServidor();
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`Error durante el cierre: ${error.message}`);
    process.exit(1);
  }
}

process.on('uncaughtException', (error) => cierreFatal('uncaughtException', error));
process.on('unhandledRejection', (motivo) => cierreFatal('unhandledRejection', motivo));
process.on('SIGTERM', cierreOrdenado);

async function iniciar() {
  const config = cargarVariablesEntorno();
  await conectarDB(config.MONGODB_URI);
  // Solo se escucha tras una conexión exitosa
  servidor = app.listen(config.PORT, () => {
    console.log(`Servidor escuchando en el puerto ${config.PORT}`);
  });
}

iniciar();
