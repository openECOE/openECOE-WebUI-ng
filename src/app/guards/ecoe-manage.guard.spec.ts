import { Router, UrlTree } from '@angular/router';
import { of, throwError } from 'rxjs';
import { EcoeManageGuard } from './ecoe-manage.guard';

describe('EcoeManageGuard', () => {
  const tree = {} as UrlTree;
  const route: any = { paramMap: { get: () => '7' } };
  let router: any;
  let api: any;

  const build = (user: any) => {
    router = { createUrlTree: jasmine.createSpy('createUrlTree').and.returnValue(tree) };
    return new EcoeManageGuard(router as Router, { userData: user } as any, api);
  };

  beforeEach(() => {
    api = { getEcoePermissions: jasmine.createSpy('getEcoePermissions') };
  });

  it('deja pasar al administrador sin consultar la API', (done) => {
    build({ isAdmin: true, isSuper: false }).canActivate(route, null).subscribe(r => {
      expect(r).toBe(true);
      expect(api.getEcoePermissions).not.toHaveBeenCalled();
      done();
    });
  });

  it('deja pasar a quien tiene manage', (done) => {
    api.getEcoePermissions.and.returnValue(of({ manage: true }));
    build({ isAdmin: false, isSuper: false }).canActivate(route, null).subscribe(r => {
      expect(r).toBe(true);
      done();
    });
  });

  it('redirige a /ecoe sin manage', (done) => {
    api.getEcoePermissions.and.returnValue(of({ manage: false }));
    build({ isAdmin: false, isSuper: false }).canActivate(route, null).subscribe(r => {
      expect(r).toBe(tree);
      expect(router.createUrlTree).toHaveBeenCalledWith(['/ecoe']);
      done();
    });
  });

  it('redirige a /ecoe ante un 404 o 403', (done) => {
    api.getEcoePermissions.and.returnValue(throwError({ status: 404 }));
    build({ isAdmin: false, isSuper: false }).canActivate(route, null).subscribe(r => {
      expect(r).toBe(tree);
      done();
    });
  });
});
