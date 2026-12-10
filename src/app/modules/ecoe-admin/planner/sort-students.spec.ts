import {sortStudents, SortableStudent} from './sort-students';

describe('sortStudents', () => {
  const s = (surnames: string | null, name: string | null, dni: string | null): SortableStudent => ({surnames, name, dni});
  const names = (list: SortableStudent[]) => list.map(x => `${x.surnames}|${x.name}|${x.dni}`);

  it('A-Z ignora tildes y mayúsculas', () => {
    const list = [s('Benítez', 'A', '1'), s('alvarez', 'B', '2'), s('Álvarez', 'A', '3'), s('Zapata', 'A', '4')];
    const result = sortStudents(list, 'AZ');
    expect(result.map(x => x.surnames)).toEqual(['Álvarez', 'alvarez', 'Benítez', 'Zapata']);
  });

  it('A-Z desempata por nombre y luego por DNI', () => {
    const list = [s('Pérez', 'Luis', '3'), s('Pérez', 'Ana', '9'), s('Pérez', 'Ana', '2')];
    expect(names(sortStudents(list, 'AZ'))).toEqual(['Pérez|Ana|2', 'Pérez|Ana|9', 'Pérez|Luis|3']);
  });

  it('A-Z deja los vacíos y nulos al final', () => {
    const list = [s(null, 'X', '1'), s('Gil', 'A', '2'), s('', 'Y', '3'), s('Abad', 'B', '4')];
    expect(sortStudents(list, 'AZ').map(x => x.surnames)).toEqual(['Abad', 'Gil', null, '']);
  });

  it('Z-A invierte el orden y deja los vacíos al final, desempatados por nombre en orden inverso', () => {
    const list = [s(null, 'X', '1'), s('Gil', 'A', '2'), s('Abad', 'B', '4'), s('', 'Y', '3'), s('Zea', 'C', '5')];
    expect(sortStudents(list, 'ZA').map(x => x.surnames)).toEqual(['Zea', 'Gil', 'Abad', '', null]);
  });

  it('Z-A invierte también el desempate por nombre y DNI', () => {
    const list = [s('Pérez', 'Ana', '2'), s('Pérez', 'Luis', '3'), s('Pérez', 'Ana', '9')];
    expect(names(sortStudents(list, 'ZA'))).toEqual(['Pérez|Luis|3', 'Pérez|Ana|9', 'Pérez|Ana|2']);
  });

  it('DNI normaliza espacios y mayúsculas y deja los vacíos al final', () => {
    const list = [s('A', 'A', null), s('B', 'B', '2 3 4 x'), s('C', 'C', '123a'), s('D', 'D', '  '), s('E', 'E', '0999')];
    const result = sortStudents(list, 'DNI');
    expect(result.map(x => x.surnames)).toEqual(['E', 'C', 'B', 'A', 'D']);
  });

  it('DNI trata igual "12345678a" y "12345678 A"', () => {
    const list = [s('B', 'B', '12345678 A'), s('A', 'A', '12345678a')];
    expect(sortStudents(list, 'DNI').map(x => x.surnames)).toEqual(['B', 'A']);
  });

  it('aleatorio es determinista con un random falso (Fisher-Yates)', () => {
    const list = [s('1', '', ''), s('2', '', ''), s('3', '', ''), s('4', '', '')];
    // random() = 0 -> j = 0 en cada paso
    const result = sortStudents(list, 'RANDOM', () => 0);
    expect(result.map(x => x.surnames)).toEqual(['2', '3', '4', '1']);
    // random() casi 1 -> j = i: no mueve nada
    expect(sortStudents(list, 'RANDOM', () => 0.999999).map(x => x.surnames)).toEqual(['1', '2', '3', '4']);
  });

  it('aleatorio con el generador por defecto conserva todos los elementos', () => {
    const list = Array.from({length: 50}, (_, i) => s(String(i), '', ''));
    const result = sortStudents(list, 'RANDOM');
    expect(result.length).toBe(50);
    expect(result.map(x => x.surnames).sort()).toEqual(list.map(x => x.surnames).sort());
  });

  it('no modifica la lista de entrada y devuelve una lista nueva', () => {
    const list = [s('B', 'A', '1'), s('A', 'A', '2'), s('C', 'A', '3')];
    const copy = [...list];
    (['AZ', 'ZA', 'DNI', 'RANDOM'] as const).forEach(c => {
      const result = sortStudents(list, c, () => 0);
      expect(result).not.toBe(list);
      expect(list).toEqual(copy);
      expect(list[0]).toBe(copy[0]);
      expect(result.length).toBe(3);
    });
  });

  it('con lista vacía devuelve lista vacía', () => {
    expect(sortStudents([], 'AZ')).toEqual([]);
  });
});
