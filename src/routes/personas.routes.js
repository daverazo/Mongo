const express = require('express');
const { autenticarToken, autorizarRol } = require('../middlewares/auth.middleware');
const validar = require('../middlewares/validar.middleware');
const { crearPersonaSchema, editarPersonaSchema } = require('../validators/persona.schema');
const controller = require('../controllers/personas.controller');

const router = express.Router();

// Todas las rutas requieren token. Eliminar: solo admin.
router.use(autenticarToken);

router.post('/', validar(crearPersonaSchema), controller.crear);
// GET / se declara antes de las rutas con /:id.
router.get('/', autorizarRol('admin', 'lector'), controller.listar);
router.get('/:id', autorizarRol('admin', 'lector'), controller.obtenerPorId);
router.patch('/:id/habilidades', autorizarRol('admin'), controller.actualizarHabilidades);
router.patch('/:id/etiquetas', autorizarRol('admin'), controller.actualizarEtiquetas);
router.patch('/:id/campos-opcionales', autorizarRol('admin'), controller.quitarCamposOpcionales);
router.patch('/:id', validar(editarPersonaSchema), controller.actualizar);
router.delete('/:id', autorizarRol('admin'), controller.eliminar);

module.exports = router;

