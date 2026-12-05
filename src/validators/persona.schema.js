const { z } = require('zod');

const habilidad = z.object({
  nombre: z.string().trim().min(1),
  nivel: z.number().int().min(1).max(5),
  anios: z.number().min(0),
});

const personaBase = z.object({
  nombre: z.string().trim().min(1),
  email: z.string().trim().email(),
  perfil: z.enum(['funcional', 'desarrollador']),
  contacto: z
    .object({ ciudad: z.string().trim().optional(), telefono: z.string().trim().optional() })
    .optional(),
  habilidades: z.array(habilidad).optional(),
  etiquetas: z.array(z.string()).optional(),
  disponibilidadHoras: z.number().min(0).optional(),
  activo: z.boolean().optional(),
});

// Crear: un objeto o un array de objetos (carga masiva).
// Se elige el esquema según el tipo para que los errores indiquen el campo exacto.
const listaPersonas = z.array(z.unknown()).min(1);
const crearPersonaSchema = {
  safeParse: (cuerpo) =>
    Array.isArray(cuerpo) ? listaPersonas.safeParse(cuerpo) : personaBase.safeParse(cuerpo),
};
// Editar: todos los campos opcionales, pero al menos uno.
const editarPersonaSchema = personaBase
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Indica al menos un campo para actualizar' });

module.exports = { crearPersonaSchema, editarPersonaSchema };
