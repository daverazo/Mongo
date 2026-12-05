const express = require('express');
const { autenticarToken, autorizarRol } = require('../middlewares/auth.middleware');
const controller = require('../controllers/reportes.controller');

const router = express.Router();

// Solo lectura: admin y lector.
router.use(autenticarToken, autorizarRol('admin', 'lector'));

router.get('/habilidades', controller.habilidades);
router.get('/perfiles', controller.perfiles);
router.get('/cobertura/:id', controller.cobertura);
router.get('/personas-sin-asignacion', controller.personasSinAsignacion);
router.get('/experiencia-destacada', controller.experienciaDestacada);

module.exports = router;
