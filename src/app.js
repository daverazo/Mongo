const express = require('express');
const AppError = require('./utils/AppError');
const manejadorErrores = require('./middlewares/errores.middleware');

const app = express();

app.use(express.json());

// Rutas de la API.
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/personas', require('./routes/personas.routes'));
app.use('/api/requerimientos', require('./routes/requerimientos.routes'));
app.use('/api/asignaciones', require('./routes/asignaciones.routes'));
app.use('/api/reportes', require('./routes/reportes.routes'));

// Ruta inexistente
app.use((req, res, next) => next(new AppError(404, 'Ruta no encontrada')));

// Manejador de errores final: debe ir después de todas las rutas
app.use(manejadorErrores);

module.exports = app;
