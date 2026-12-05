const express = require('express');
const { autenticarToken, autorizarRol } = require('../middlewares/auth.middleware');
const controller = require('../controllers/asignaciones.controller');

const router = express.Router();

// Escritura: admin. Lectura: admin y lector.
router.use(autenticarToken);

router.post('/', autorizarRol('admin'), controller.crear);
router.get('/', autorizarRol('admin', 'lector'), controller.listar);
router.get('/carga/:personaId', autorizarRol('admin', 'lector'), controller.carga);

module.exports = router;
