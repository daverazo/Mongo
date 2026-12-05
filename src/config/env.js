require('dotenv').config();

const VARIABLES_OBLIGATORIAS = ['PORT', 'MONGODB_URI', 'JWT_SECRET', 'JWT_EXPIRES_IN'];

/**
 * Lee y valida las variables de entorno.
 * Si falta alguna, registra su nombre y termina el proceso con código 1.
 * Devuelve un objeto con la configuración ya validada.
 */
function cargarVariablesEntorno() {
  for (const nombre of VARIABLES_OBLIGATORIAS) {
    const valor = process.env[nombre];
    if (valor === undefined || String(valor).trim() === '') {
      console.error(`Variable de entorno obligatoria ausente: ${nombre}`);
      process.exit(1);
      return undefined; // alcanzable solo si process.exit está simulado en pruebas
    }
  }

  return {
    PORT: process.env.PORT,
    MONGODB_URI: process.env.MONGODB_URI,
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN,
  };
}

module.exports = { cargarVariablesEntorno, VARIABLES_OBLIGATORIAS };
