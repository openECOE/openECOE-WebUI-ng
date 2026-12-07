/**
 * Registro compartido de guardados de respuestas en vuelo. Los componentes de pregunta
 * registran aquí cada guardado y `EvaluateComponent` los espera antes de pedir las
 * respuestas de un estudiante, para no crear duplicados de una respuesta aún sin `id`.
 */
const pending = new Set<Promise<any>>();

export function trackSave<T>(promise: Promise<T>): Promise<T> {
  const done = promise.then(() => undefined, () => undefined);
  pending.add(done);
  done.then(() => pending.delete(done));
  return promise;
}

/** Espera a que terminen (bien o mal) todos los guardados en vuelo, incluidos los que se encolen mientras tanto. */
export async function waitForPendingSaves(): Promise<void> {
  while (pending.size > 0) {
    await Promise.all(Array.from(pending));
  }
}
