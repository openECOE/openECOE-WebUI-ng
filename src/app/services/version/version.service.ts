import { Injectable } from '@angular/core';
import { HttpBackend, HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { BUILD_VERSION } from '../../../environments/version';
import { VersionInfo } from './version.utils';

@Injectable({
  providedIn: 'root'
})
export class VersionService {

  // Cliente sin interceptores: estas llamadas no llevan token ni disparan avisos de sesión o de error.
  private http: HttpClient;

  constructor(handler: HttpBackend) {
    this.http = new HttpClient(handler);
  }

  /** Versión fijada al compilar la WebUI. */
  get webui(): VersionInfo {
    return {...BUILD_VERSION};
  }

  /** Versión de assets/version.json tal como está en el servidor (sin caché). null si no llega. */
  getServed(): Observable<VersionInfo | null> {
    const headers = new HttpHeaders({'Cache-Control': 'no-cache', 'Pragma': 'no-cache'});
    return this.http.get<any>(`assets/version.json?t=${Date.now()}`, {headers})
      .pipe(
        map(r => this.toInfo(r)),
        catchError(() => of(null))
      );
  }

  /** Versión de la API. null si no responde a /status/version. */
  getApi(): Observable<VersionInfo | null> {
    return this.http.get<any>(`${environment.API_ROUTE}/status/version`)
      .pipe(
        map(r => this.toInfo(r)),
        catchError(() => of(null))
      );
  }

  private toInfo(r: any): VersionInfo | null {
    if (!r || typeof r !== 'object' || !r.version) {
      return null;
    }
    return {version: String(r.version), commit: String(r.commit || '-'), buildDate: String(r.build_date || '-')};
  }
}
