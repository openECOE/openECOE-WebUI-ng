/**
 * Utilidades puras para el tratamiento de puntos de preguntas y opciones.
 * El valor 0 es válido: solo null, undefined, cadena vacía y NaN se consideran «vacío».
 */

export type PointsQuestionType = 'radio' | 'checkbox' | 'range' | 'grid' | string;

/** Redondea a 2 decimales para evitar errores de coma flotante (0.1 + 0.2). */
export function roundPoints(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Convierte un valor de formulario/CSV en número, o null si está vacío o no es numérico. */
export function toPoints(value: any): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return null;
  }
  const num = Number(typeof value === 'string' ? value.trim().replace(',', '.') : value);
  return Number.isFinite(num) ? num : null;
}

/** Primer valor de la lista que no esté vacío (el 0 cuenta como valor). */
export function firstPoints(...values: any[]): number | null {
  for (const value of values) {
    const num = toPoints(value);
    if (num !== null) {
      return num;
    }
  }
  return null;
}

/**
 * Puntos totales de una pregunta a partir de los puntos de sus opciones.
 * radio/grid: máximo; checkbox/range: suma. Siempre devuelve un número válido.
 */
export function calculateTotalPoints(type: PointsQuestionType, values: any[]): number {
  const nums = (values || []).map(toPoints).filter(n => n !== null) as number[];
  if (nums.length === 0) {
    return 0;
  }
  if (type === 'radio' || type === 'grid') {
    return Math.max(...nums);
  }
  return roundPoints(nums.reduce((acc, n) => acc + n, 0));
}
