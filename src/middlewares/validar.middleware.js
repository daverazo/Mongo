/**
 * Valida req.body con un esquema Zod. Si falla, pasa el ZodError al
 * middleware de errores (responde 400 en JSON).
 */
function validar(schema) {
  return (req, res, next) => {
    const resultado = schema.safeParse(req.body);
    if (!resultado.success) return next(resultado.error);
    req.body = resultado.data;
    return next();
  };
}

module.exports = validar;
