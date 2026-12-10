import { Injectable } from '@angular/core';
import {NzMessageDataOptions, NzMessageRef, NzMessageService} from 'ng-zorro-antd/message';

/**
 * Obtiene el mensaje de un error HTTP de la API (`{"message", "status"}`).
 * Si el cuerpo no lo trae, devuelve `fallback`.
 */
export function apiErrorMessage(err: any, fallback: string): string {
  const body = err && err.error;
  if (body && typeof body === 'object' && typeof body.message === 'string' && body.message) {
    return body.message;
  }
  return fallback;
}

/**
 * Service with the NzMessageService methods.
 */
@Injectable({
  providedIn: 'root'
})
export class ActionMessagesService {

  constructor(private nzMessageService: NzMessageService) {
  }

  /**
   * Generates a success alert message.
   *
   * @param message Message to show on the alert
   */
  createSuccessMsg(message: string, options?: NzMessageDataOptions): NzMessageRef {
    return this.nzMessageService.success(message, options);
  }

  /**
   * Generates an error alert message.
   *
   * @param message Message to show on the alert
   */
  createErrorMsg(message: string, options?: NzMessageDataOptions): NzMessageRef {
    return this.nzMessageService.error(message, options);
  }

  /**
   * Generates an warning alert message.
   *
   * @param message Message to show on the alert
   */
  createWarningMsg(message: string, options?: NzMessageDataOptions): NzMessageRef {
    return this.nzMessageService.warning(message, options);
  }

  /**
   * Muestra el `message` de un error HTTP de la API (o `fallback` si no lo trae).
   */
  createApiErrorMsg(err: any, fallback: string, options?: NzMessageDataOptions): NzMessageRef {
    return this.createErrorMsg(apiErrorMessage(err, fallback), { nzDuration: 6000, ...options });
  }

  removeMessage(messageId: string): void {
    this.nzMessageService.remove(messageId);
  }

}
