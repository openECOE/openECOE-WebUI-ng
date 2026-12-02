import { isStaleBundle, shortCommit, versionsDiffer, VersionInfo } from './version.utils';

const v = (version: string, commit = 'abc1234', buildDate = '-'): VersionInfo => ({version, commit, buildDate});

describe('version.utils', () => {
  describe('isStaleBundle', () => {
    it('es false si coinciden', () => expect(isStaleBundle(v('1.0'), v('1.0'))).toBe(false));
    it('es true si difiere la versión', () => expect(isStaleBundle(v('1.0'), v('1.1'))).toBe(true));
    it('es true si difiere el commit', () => expect(isStaleBundle(v('1.0', 'a'), v('1.0', 'b'))).toBe(true));
    it('es false si la servida no llega', () => {
      expect(isStaleBundle(v('1.0'), null)).toBe(false);
      expect(isStaleBundle(v('1.0'), undefined)).toBe(false);
    });
  });

  describe('versionsDiffer', () => {
    it('es true si difieren', () => expect(versionsDiffer(v('1.0'), v('1.1'))).toBe(true));
    it('es false si coinciden', () => expect(versionsDiffer(v('1.0'), v('1.0'))).toBe(false));
    it('es false si alguna es desconocida', () => {
      expect(versionsDiffer(v('1.0'), null)).toBe(false);
      expect(versionsDiffer(null, v('1.0'))).toBe(false);
      expect(versionsDiffer(v('-'), v('1.0'))).toBe(false);
    });
    it('es false si las dos son develop', () => expect(versionsDiffer(v('develop'), v('develop'))).toBe(false));
    it('es true si solo una es develop', () => expect(versionsDiffer(v('develop'), v('1.0'))).toBe(true));
  });

  describe('shortCommit', () => {
    it('recorta a 7 caracteres', () => expect(shortCommit('0123456789abcdef')).toBe('0123456'));
    it('devuelve - si falta', () => {
      expect(shortCommit('')).toBe('-');
      expect(shortCommit(null)).toBe('-');
      expect(shortCommit('-')).toBe('-');
    });
  });
});
