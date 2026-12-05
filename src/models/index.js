const fs = require('fs');
const path = require('path');

/**
 * Registra en Mongoose todos los modelos de esta carpeta (Persona, Requerimiento,
 * Asignacion, Usuario, ...). Debe importarse antes de conectarDB(), porque
 * mongoose.syncIndexes() solo sincroniza los modelos ya registrados.
 * Al cargar los archivos dinámicamente, no hace falta modificarlo cuando se
 * agregan los modelos.
 */
const modelos = {};

fs.readdirSync(__dirname)
  .filter((archivo) => archivo.endsWith('.js') && archivo !== 'index.js')
  .forEach((archivo) => {
    const modelo = require(path.join(__dirname, archivo));
    if (modelo && modelo.modelName) modelos[modelo.modelName] = modelo;
  });

module.exports = modelos;
