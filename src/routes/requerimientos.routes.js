const express = require('express');
const { autenticarToken, autorizarRol } = require('../middlewares/auth.middleware');
const validar = require('../middlewares/validar.middleware');
const { crearRequerimientoSchema, editarRequerimientoSchema } = require('../validators/requerimiento.schema');
const controller = require('../controllers/requerimientos.controller');

const router = express.Router();

// Todas las rutas requieren token. Eliminar: solo admin.
router.use(autenticarToken);

router.post('/', validar(crearRequerimientoSchema), controller.crear);
router.get('/', autorizarRol('admin', 'lector'), controller.listar);
router.get('/:id/matching', autorizarRol('admin', 'lector'), controller.matching);
router.get('/:id', autorizarRol('admin', 'lector'), controller.obtenerPorId);
router.patch('/:id', validar(editarRequerimientoSchema), controller.actualizar);
router.delete('/:id', autorizarRol('admin'), controller.eliminar);

module.exports = router;

