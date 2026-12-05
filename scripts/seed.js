/**
 * Script de semilla: borra los datos previos de las cuatro colecciones del
 * proyecto e inserta datos de ejemplo para la API y los scripts de práctica.
 *
 * Uso: npm run seed
 * Usuarios: admin@example.com / Admin12345 (admin), lector@example.com / Lector12345 (lector)
 */
const mongoose = require('mongoose');
const Persona = require('../src/models/Persona');
const Requerimiento = require('../src/models/Requerimiento');
const Asignacion = require('../src/models/Asignacion');
const Usuario = require('../src/models/Usuario');

const h = (nombre, nivel, anios) => ({ nombre, nivel, anios });

const personas = [
  {
    nombre: 'David Erazo Arcos ', email: 'david.ea@bmm.com.co', perfil: 'desarrollador',
    contacto: { ciudad: 'Timbio', telefono: '3142609090' },
    habilidades: [h('JavaScript', 5, 8), h('Node.js', 5, 6), h('MongoDB', 4, 4), h('Docker', 3, 2)],
    etiquetas: ['backend', 'Junior', 'remoto'], disponibilidadHoras: 20, activo: true,
  },
  {
    nombre: 'Jose Illera', email: 'josejose@bmm.com.co', perfil: 'desarrollador',
    contacto: { ciudad: 'Santander de Quilichao', telefono: '3101110002' },
    habilidades: [h('JavaScript', 4, 5), h('React', 4, 4), h('CSS', 3, 5)],
    etiquetas: ['frontend', 'remoto'], disponibilidadHoras: 40, activo: true,
  },
  {
    nombre: 'Carlos saenz', email: 'carla.ruiz@bmm.com.co', perfil: 'funcional',
    contacto: { ciudad: 'Popayan', telefono: '3101110003' },
    habilidades: [h('Análisis funcional', 5, 9), h('SQL', 3, 5), h('Scrum', 4, 6)],
    etiquetas: ['analista', 'senior', 'presencial'], disponibilidadHoras: 30, activo: true,
  },
  {
    nombre: 'Alejandra Anacona', email: 'david.gil@bmm.com.co', perfil: 'desarrollador',
    contacto: { ciudad: 'Puerto Tejada' },
    habilidades: [h('Java', 5, 10), h('Spring', 4, 7), h('SQL', 4, 8)],
    etiquetas: ['backend', 'senior'], disponibilidadHoras: 10, activo: true,
  },
  {
    nombre: 'Edwar medina', email: 'elena.mora@bmm.com.co', perfil: 'funcional',
    contacto: { ciudad: 'Piendamo', telefono: '3101110005' },
    habilidades: [h('Análisis funcional', 4, 5), h('Scrum', 5, 7), h('Jira', 4, 4)],
    etiquetas: ['scrum-master', 'remoto'], disponibilidadHoras: 40, activo: true,
  },
  {
    nombre: 'Diego Paz', email: 'fernando.paz@bmm.com.co', perfil: 'desarrollador',
    contacto: { ciudad: 'Popayan', telefono: '3101110006' },
    habilidades: [h('Python', 4, 6), h('MongoDB', 5, 5), h('SQL', 3, 3)],
    etiquetas: ['datos', 'backend', 'remoto'], disponibilidadHoras: 35, activo: true,
  },
  {
    nombre: 'Gloria Itaz', email: 'gloria.sanz@bmm.com.co', perfil: 'desarrollador',
    contacto: { ciudad: 'Tambo', telefono: '3101110007' },
    habilidades: [h('JavaScript', 3, 2), h('React', 3, 2), h('Node.js', 2, 1)],
    etiquetas: ['junior', 'frontend'], disponibilidadHoras: 40, activo: true,
  },
  {
    nombre: 'Isabella nn', email: 'hugo.vega@bmm.com.co', perfil: 'funcional',
    contacto: { ciudad: 'Santander de Quilichao' },
    habilidades: [h('SQL', 5, 10), h('Análisis funcional', 3, 3)],
    etiquetas: ['datos', 'presencial'], disponibilidadHoras: 0, activo: false,
  },
  {
    nombre: 'Irene Lara', email: 'irene.lara@bmm.com.co', perfil: 'desarrollador',
    contacto: { ciudad: 'Puerto Tejada', telefono: '3101110009' },
    habilidades: [h('Docker', 5, 5), h('Node.js', 4, 4), h('MongoDB', 3, 2), h('JavaScript', 4, 5)],
    etiquetas: ['devops', 'backend', 'remoto'], disponibilidadHoras: 25, activo: true,
  },
  {
    nombre: 'Javier Cano', email: 'javier.cano@bmm.com.co', perfil: 'funcional',
    contacto: { ciudad: 'Popayan', telefono: '3101110010' },
    habilidades: [h('Scrum', 3, 2), h('Jira', 3, 2), h('SQL', 2, 1)],
    etiquetas: ['junior', 'analista'], disponibilidadHoras: 40, activo: true,
  },
  {
    nombre: 'Lucía Prieto', email: 'lucia.prieto@bmm.com.co', perfil: 'desarrollador',
    contacto: { ciudad: 'Piendamo', telefono: '3101110011' },
    habilidades: [h('Python', 5, 8), h('Docker', 4, 4), h('MongoDB', 4, 3)],
    etiquetas: ['datos', 'senior', 'remoto'], disponibilidadHoras: 15, activo: true,
  },
  {
    nombre: 'Mario Ortega', email: 'mario.ortega@bmm.com.co', perfil: 'desarrollador',
    contacto: { ciudad: 'Timbio' },
    habilidades: [h('Java', 3, 3), h('SQL', 3, 3), h('Spring', 2, 1)],
    etiquetas: ['junior', 'backend'], disponibilidadHoras: 40, activo: true,
  },
];

const requerimientos = [
  {
    titulo: 'API de facturación', descripcion: 'Servicio REST para emitir y consultar facturas',
    perfilRequerido: 'desarrollador', estado: 'abierto',
    habilidadesRequeridas: [
      { nombre: 'Node.js', nivelMinimo: 4, peso: 3 },
      { nombre: 'MongoDB', nivelMinimo: 3, peso: 2 },
      { nombre: 'Docker', nivelMinimo: 3, peso: 1 },
    ],
  },
  {
    titulo: 'Portal de clientes', descripcion: 'Interfaz web para que los clientes consulten sus pedidos',
    perfilRequerido: 'desarrollador', estado: 'en_curso',
    habilidadesRequeridas: [
      { nombre: 'React', nivelMinimo: 3, peso: 3 },
      { nombre: 'JavaScript', nivelMinimo: 4, peso: 2 },
      { nombre: 'CSS', nivelMinimo: 3, peso: 1 },
    ],
  },
  {
    titulo: 'Análisis de procesos de compras', descripcion: 'Levantamiento y documentación funcional del proceso de compras',
    perfilRequerido: 'funcional', estado: 'abierto',
    habilidadesRequeridas: [
      { nombre: 'Análisis funcional', nivelMinimo: 4, peso: 4 },
      { nombre: 'SQL', nivelMinimo: 3, peso: 2 },
      { nombre: 'Scrum', nivelMinimo: 3, peso: 1 },
    ],
  },
  {
    titulo: 'Migración de datos a MongoDB', descripcion: 'Migrar datos históricos desde una base relacional',
    estado: 'cerrado',
    habilidadesRequeridas: [
      { nombre: 'MongoDB', nivelMinimo: 4, peso: 4 },
      { nombre: 'SQL', nivelMinimo: 3, peso: 3 },
      { nombre: 'Python', nivelMinimo: 4, peso: 2 },
    ],
  },
];

const usuarios = [
  { email: 'admin@example.com', password: 'Admin12345', rol: 'admin' },
  { email: 'lector@example.com', password: 'Lector12345', rol: 'lector' },
];

/**
 * Borra las colecciones del proyecto e inserta los datos de ejemplo.
 * Requiere una conexión de Mongoose ya abierta. Devuelve las cantidades insertadas.
 */
async function sembrar() {
  await Promise.all([
    Asignacion.deleteMany({}),
    Persona.deleteMany({}),
    Requerimiento.deleteMany({}),
    Usuario.deleteMany({}),
  ]);

  const personasCreadas = await Persona.insertMany(personas);
  const requerimientosCreados = await Requerimiento.insertMany(requerimientos);
  // Se usa create (save) para que el hook pre('save') aplique el hash bcrypt.
  const usuariosCreados = await Usuario.create(usuarios);

  const porEmail = (email) => personasCreadas.find((p) => p.email === email)._id;
  const porTitulo = (titulo) => requerimientosCreados.find((r) => r.titulo === titulo)._id;

  // Puntuaciones coherentes con el matching (porcentaje del peso cubierto).
  const asignacionesCreadas = await Asignacion.insertMany([
    { persona: porEmail('ana.torres@example.com'), requerimiento: porTitulo('API de facturación'), puntuacion: 100, estado: 'activa' },
    { persona: porEmail('bruno.diaz@example.com'), requerimiento: porTitulo('Portal de clientes'), puntuacion: 100, estado: 'activa' },
    { persona: porEmail('carla.ruiz@example.com'), requerimiento: porTitulo('Análisis de procesos de compras'), puntuacion: 100, estado: 'activa' },
    { persona: porEmail('fernando.paz@example.com'), requerimiento: porTitulo('Migración de datos a MongoDB'), puntuacion: 100, estado: 'finalizada' },
  ]);

  return {
    personas: personasCreadas.length,
    requerimientos: requerimientosCreados.length,
    usuarios: usuariosCreados.length,
    asignaciones: asignacionesCreadas.length,
  };
}

async function main() {
  require('dotenv').config();
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('Variable de entorno obligatoria ausente: MONGODB_URI');
    process.exit(1);
  }
  try {
    await mongoose.connect(uri);
    console.log(`MongoDB conectado: ${mongoose.connection.name}`);
    await mongoose.syncIndexes();
    const resumen = await sembrar();
    console.log('Semilla cargada:', resumen);
    await mongoose.disconnect();
  } catch (error) {
    console.error(`Error al ejecutar la semilla: ${error.message}`);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { sembrar, personas, requerimientos, usuarios };
