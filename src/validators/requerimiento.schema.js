const { z } = require('zod');

const habilidadRequerida = z.object({
  nombre: z.string().trim().min(1),
  nivelMinimo: z.number().int().min(1).max(5),
  peso: z.number().positive(),
});

const requerimientoBase = z.object({
  titulo: z.string().trim().min(1),
  descripcion: z.string().trim().optional(),
  perfilRequerido: z.enum(['funcional', 'desarrollador']).optional(),
  estado: z.enum(['abierto', 'en_curso', 'cerrado']).optional(),
  habilidadesRequeridas: z.array(habilidadRequerida).optional(),
});

const crearRequerimientoSchema = requerimientoBase;
const editarRequerimientoSchema = requerimientoBase
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Indica al menos un campo para actualizar' });

module.exports = { crearRequerimientoSchema, editarRequerimientoSchema };
