/**
 * Criterios para ordenar la lista de estudiantes antes de la autoasignación.
 */
export type SortCriterion = 'AZ' | 'ZA' | 'DNI' | 'RANDOM';

export const SORT_CRITERIA: SortCriterion[] = ['AZ', 'ZA', 'DNI', 'RANDOM'];

export interface SortableStudent {
  surnames?: string | null;
  name?: string | null;
  dni?: string | null;
}

const isEmpty = (value?: string | null): boolean =>
  value === null || value === undefined || String(value).trim() === '';

const compareText = (a: string, b: string): number =>
  a.localeCompare(b, 'es', {sensitivity: 'base'});

/**
 * Compara dos textos dejando los vacíos o nulos siempre al final.
 * `direction` (1 ó -1) solo invierte la comparación entre valores no vacíos.
 */
const compareField = (a: string | null | undefined, b: string | null | undefined,
                      normalize: (v: string) => string, direction: number): number => {
  const emptyA = isEmpty(a);
  const emptyB = isEmpty(b);
  if (emptyA || emptyB) {
    return emptyA === emptyB ? 0 : (emptyA ? 1 : -1);
  }
  return direction * compareText(normalize(a), normalize(b));
};

const trim = (v: string): string => String(v).trim();
const normalizeDni = (v: string): string => String(v).replace(/\s+/g, '').toUpperCase();

/**
 * Devuelve una lista nueva con los estudiantes ordenados según el criterio.
 * No modifica la lista recibida.
 *
 * @param students Estudiantes a ordenar
 * @param criterion AZ/ZA (apellidos, nombre y DNI), DNI (ascendente) o RANDOM
 * @param random Generador en [0, 1) (inyectable para poder probarlo)
 */
export function sortStudents<T extends SortableStudent>(
  students: T[], criterion: SortCriterion, random: () => number = Math.random): T[] {
  const list = [...(students || [])];

  switch (criterion) {
    case 'AZ':
    case 'ZA': {
      const dir = criterion === 'AZ' ? 1 : -1;
      return list.sort((a, b) =>
        compareField(a.surnames, b.surnames, trim, dir)
        || compareField(a.name, b.name, trim, dir)
        || compareField(a.dni, b.dni, normalizeDni, dir));
    }
    case 'DNI':
      return list.sort((a, b) => compareField(a.dni, b.dni, normalizeDni, 1));
    case 'RANDOM':
      for (let i = list.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    default:
      return list;
  }
}
