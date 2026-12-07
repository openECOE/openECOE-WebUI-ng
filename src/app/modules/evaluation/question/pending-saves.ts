/**
 * Registro compartido de guardados de respuestas en vuelo. Los componentes de pregunta
 * registran aquí cada guardado y `EvaluateComponent` los espera antes de pedir las
 * respuestas de un estudiante, para no crear duplicados de una respuesta aún sin `id`.
 */
/** Tope de espera a guardados en vuelo antes de cargar respuestas, y de cada guardado. */
export const SAVE_TIMEOUT_MS = 12000;

const pending = new Set<Promise<any>>();

export function trackSave<T>(promise: Promise<T>): Promise<T> {
  const done = promise.then(() => undefined, () => undefined);
  pending.add(done);
  done.then(() => pending.delete(done));
  return promise;
}

/** Promesa que se rechaza con `Error('timeout')` si `promise` no termina en `ms`. El temporizador se limpia siempre. */
export function withTimeout<T>(promise: Promise<T>, ms: number = SAVE_TIMEOUT_MS): Promise<T> {
  let timer: any;
  const timeout = new Promise<T>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([promise, timeout]).then(
    v => { clearTimeout(timer); return v; },
    e => { clearTimeout(timer); throw e; });
}

/**
 * Espera a que terminen (bien o mal) los guardados en vuelo, incluidos los que se encolen mientras tanto,
 * con un tope de `ms`. Al vencer sigue y lo registra: la protección por estudiante y estación evita mezclas.
 */
export async function waitForPendingSaves(ms: number = SAVE_TIMEOUT_MS): Promise<void> {
  const drain = async () => {
    while (pending.size > 0) {
      await Promise.all(Array.from(pending));
    }
  };
  try {
    await withTimeout(drain(), ms);
  } catch (err) {
    console.warn('[pending-saves] guardados en vuelo sin terminar tras ' + ms + ' ms; se continúa con la carga');
  }
}

/** Vacía el registro (para aislar los tests). */
export function clearPendingSaves(): void {
  pending.clear();
}
