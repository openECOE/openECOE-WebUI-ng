import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, filter, map, switchMap, take } from 'rxjs/operators';
import { UserService } from '../services/user/user.service';
import { ApiService } from '../services/api/api.service';
import { UserLogged } from '@app/models';

/**
 * Guarda de gestión de una ECOE: deja pasar al administrador de la organización,
 * al superadministrador o a quien la API da `manage` sobre esa ECOE
 * (`GET /ecoes/<id>/permissions`). Si no, redirige a `/ecoe`.
 */
@Injectable({
  providedIn: 'root'
})
export class EcoeManageGuard implements CanActivate {

  constructor(private router: Router, private userService: UserService, private api: ApiService) { }

  canActivate(next: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<boolean | UrlTree> {
    const user$: Observable<UserLogged> = this.userService.userData
      ? of(this.userService.userData)
      // Espera al primer usuario no nulo y se desuscribe (también al cerrar sesión)
      : this.userService.userDataChange.pipe(filter((user: UserLogged) => !!user), take(1));

    return user$.pipe(
      switchMap((user: UserLogged) => {
        if (user.isAdmin || user.isSuper) {
          return of(true as boolean | UrlTree);
        }
        const ecoeId = next.paramMap.get('ecoeId');
        return this.api.getEcoePermissions(ecoeId).pipe(
          map(permissions => permissions && permissions.manage === true ? true : this.redirect()),
          // 404 o 403 de la API: sin acceso a la gestión
          catchError(() => of(this.redirect()))
        );
      })
    );
  }

  private redirect(): UrlTree {
    return this.router.createUrlTree(['/ecoe']);
  }
}
