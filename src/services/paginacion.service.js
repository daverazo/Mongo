const AppError = require('../utils/AppError');

const PAGINA_POR_DEFECTO = 1;
const TAMANIO_POR_DEFECTO = 10;
const TAMANIO_MAXIMO = 50;

/**
 * Convierte un valor de la query string a entero positivo.
 * Devuelve `porDefecto` si el valor no se indicó y lanza AppError(400)
 * si no es un entero positivo.
 */
function aEnteroPositivo(valor, nombre, porDefecto) {
  if (valor === undefined || valor === null) return porDefecto;

  let numero;
  if (typeof valor === 'number') {
    numero = valor;
  } else if (typeof valor === 'string' && /^\d+$/.test(valor.trim())) {
    numero = Number(valor.trim());
  } else {
    throw new AppError(400, `'${nombre}' debe ser un entero positivo`);
  }

  if (!Number.isSafeInteger(numero) || numero < 1) {
    throw new AppError(400, `'${nombre}' debe ser un entero positivo`);
  }
  return numero;
}

/**
 * Calcula los parámetros de paginación a partir de la query.
 * skip = (pagina - 1) * tamanio, valores por defecto
 * página 1 y tamaño 10, tamaño máximo 50 y 400 si no son enteros positivos.
 *
 * @param {{ pagina?: string|number, tamanio?: string|number }} [query]
 * @returns {{ pagina: number, tamanio: number, skip: number, limit: number }}
 */
function calcularPaginacion(query = {}) {
  const pagina = aEnteroPositivo(query.pagina, 'pagina', PAGINA_POR_DEFECTO);
  const solicitado = aEnteroPositivo(query.tamanio, 'tamanio', TAMANIO_POR_DEFECTO);
  const tamanio = Math.min(solicitado, TAMANIO_MAXIMO);
  const skip = (pagina - 1) * tamanio;

  return { pagina, tamanio, skip, limit: tamanio };
}

module.exports = {
  calcularPaginacion,
  PAGINA_POR_DEFECTO,
  TAMANIO_POR_DEFECTO,
  TAMANIO_MAXIMO,
};
