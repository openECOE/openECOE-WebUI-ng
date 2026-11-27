import {calculateTotalPoints, firstPoints, roundPoints, toPoints} from './points';

describe('points', () => {
  describe('toPoints', () => {
    it('conserva el 0', () => {
      expect(toPoints(0)).toBe(0);
      expect(toPoints('0')).toBe(0);
    });
    it('devuelve null para vacíos y no numéricos', () => {
      expect(toPoints(null)).toBeNull();
      expect(toPoints(undefined)).toBeNull();
      expect(toPoints('')).toBeNull();
      expect(toPoints('  ')).toBeNull();
      expect(toPoints('abc')).toBeNull();
      expect(toPoints(NaN)).toBeNull();
    });
    it('acepta la coma decimal', () => {
      expect(toPoints('0,5')).toBe(0.5);
      expect(toPoints(' 1,25 ')).toBe(1.25);
    });
    it('acepta notación científica y rechaza Infinity', () => {
      expect(toPoints('1e3')).toBe(1000);
      expect(toPoints(Infinity)).toBeNull();
      expect(toPoints('Infinity')).toBeNull();
      expect(toPoints('abc')).toBeNull();
    });
    it('convierte cadenas numéricas y negativos', () => {
      expect(toPoints('2.5')).toBe(2.5);
      expect(toPoints(-1)).toBe(-1);
    });
  });

  describe('firstPoints', () => {
    it('respeta el 0 aunque haya otro valor', () => {
      expect(firstPoints(0, 10)).toBe(0);
    });
    it('salta los vacíos', () => {
      expect(firstPoints(undefined, null, '', 3)).toBe(3);
      expect(firstPoints(undefined, 0)).toBe(0);
    });
    it('devuelve null si todo está vacío', () => {
      expect(firstPoints(undefined, null)).toBeNull();
    });
  });

  describe('calculateTotalPoints', () => {
    it('radio: máximo, con opciones 0, 1 y 1 el total es 1', () => {
      expect(calculateTotalPoints('radio', [0, 0, 1])).toBe(1);
      expect(calculateTotalPoints('radio', [1, 0, 1])).toBe(1);
    });
    it('todas a 0 da 0, nunca NaN', () => {
      expect(calculateTotalPoints('radio', [0, 0])).toBe(0);
      expect(calculateTotalPoints('checkbox', [0, 0])).toBe(0);
      expect(calculateTotalPoints('grid', [0])).toBe(0);
    });
    it('ignora vacíos y undefined sin producir NaN', () => {
      expect(calculateTotalPoints('radio', [undefined, '', 2])).toBe(2);
      expect(calculateTotalPoints('checkbox', [undefined, null, 2])).toBe(2);
      expect(calculateTotalPoints('radio', [])).toBe(0);
    });
    it('checkbox y range suman', () => {
      expect(calculateTotalPoints('checkbox', [1, 0, 2])).toBe(3);
      expect(calculateTotalPoints('range', [5])).toBe(5);
    });
    it('redondea la suma a 2 decimales', () => {
      expect(calculateTotalPoints('checkbox', [0.1, 0.2])).toBe(0.3);
      expect(calculateTotalPoints('range', ['0,1', '0,2'])).toBe(0.3);
      expect(roundPoints(0.30000000000000004)).toBe(0.3);
    });
    it('radio con negativos devuelve el máximo', () => {
      expect(calculateTotalPoints('radio', [-1, 0])).toBe(0);
    });
  });
});
