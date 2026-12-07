import {fakeAsync, tick} from '@angular/core/testing';
import {EvaluateComponent} from './evaluate.component';
import {clearPendingSaves, SAVE_TIMEOUT_MS, trackSave} from '../question/pending-saves';

// Prueba aislada (sin TestBed): se instancia el componente con dependencias nulas.
describe('EvaluateComponent.setCurrentStudent', () => {
  let component: EvaluateComponent;
  const ana: any = {id: 1, name: 'Ana'};
  const beto: any = {id: 2, name: 'Beto'};
  const carla: any = {id: 3, name: 'Carla'};

  function deferred<T>() {
    let resolve: (v: T) => void;
    const promise = new Promise<T>(r => resolve = r);
    return {promise, resolve};
  }

  beforeEach(() => {
    clearPendingSaves();
    component = new EvaluateComponent(null, null, null, null, null, null,
      {error: jasmine.createSpy('error')} as any, {instant: (k: string) => k} as any, null);
    component.students = [ana, beto, carla];
    component.station = {id: 10} as any;
  });

  it('vacía las respuestas en el acto y las asigna al terminar la carga', async () => {
    const d = deferred<any[]>();
    spyOn(component, 'getAnswers').and.returnValue(d.promise);
    component.currentStudent.answers = [{id: 99} as any];

    const done = component.setCurrentStudent(beto);

    expect(component.currentStudent.answers).toBeNull();
    expect(component.currentStudent.student.id).toBe(2);
    expect(component.isSpinning).toBeTrue();

    d.resolve([{id: 5} as any]);
    await done;

    expect(component.currentStudent.answers).toEqual([{id: 5} as any]);
    expect(component.isSpinning).toBeFalse();
  });

  it('descarta las respuestas de una petición anterior que llega tarde', async () => {
    const first = deferred<any[]>();
    const second = deferred<any[]>();
    spyOn(component, 'getAnswers').and.returnValues(first.promise, second.promise);

    const p1 = component.setCurrentStudent(beto);
    const p2 = component.setCurrentStudent(carla);

    second.resolve([{id: 30} as any]);
    await p2;
    expect(component.isSpinning).toBeFalse();

    first.resolve([{id: 20} as any]);
    await p1;

    expect(component.currentStudent.student.id).toBe(3);
    expect(component.currentStudent.answers).toEqual([{id: 30} as any]);
    expect(component.isSpinning).toBeFalse();
  });

  it('mantiene el spinner mientras la carga vigente no termine aunque la antigua acabe', async () => {
    const first = deferred<any[]>();
    const second = deferred<any[]>();
    spyOn(component, 'getAnswers').and.returnValues(first.promise, second.promise);

    const p1 = component.setCurrentStudent(beto);
    const p2 = component.setCurrentStudent(carla);

    first.resolve([{id: 20} as any]);
    await p1;
    expect(component.currentStudent.answers).toBeNull();
    expect(component.isSpinning).toBeTrue();

    second.resolve([]);
    await p2;
    expect(component.currentStudent.answers).toEqual([]);
    expect(component.isSpinning).toBeFalse();
  });

  it('si falla la carga avisa, deja answers a null y retryAnswers recarga al estudiante actual', async () => {
    const spy = spyOn(component, 'getAnswers').and.returnValues(Promise.reject(new Error('red')), Promise.resolve([{id: 7} as any]));
    spyOn(console, 'warn');

    await component.setCurrentStudent(beto);

    expect(component.currentStudent.answers).toBeNull();
    expect(component.answersError).toBeTrue();
    expect(component.isSpinning).toBeFalse();
    expect((component as any).message.error).toHaveBeenCalled();

    await component.retryAnswers();

    expect(spy).toHaveBeenCalledTimes(2);
    expect(component.answersError).toBeFalse();
    expect(component.currentStudent.answers).toEqual([{id: 7} as any]);
  });

  it('espera a los guardados en vuelo antes de pedir las respuestas', async () => {
    const save = deferred<void>();
    trackSave(save.promise);
    const spy = spyOn(component, 'getAnswers').and.returnValue(Promise.resolve([]));

    const done = component.setCurrentStudent(beto);
    await Promise.resolve();
    expect(spy).not.toHaveBeenCalled();

    save.resolve();
    await done;
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('un guardado colgado no bloquea la carga: tras el tope sigue y lo registra', fakeAsync(() => {
    trackSave(new Promise<void>(() => {}));
    const warn = spyOn(console, 'warn');
    const spy = spyOn(component, 'getAnswers').and.returnValue(Promise.resolve([{id: 9} as any]));

    component.setCurrentStudent(beto);
    tick(SAVE_TIMEOUT_MS - 1);
    expect(spy).not.toHaveBeenCalled();

    tick(2);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalled();
    expect(component.currentStudent.answers).toEqual([{id: 9} as any]);
  }));

  afterAll(() => clearPendingSaves());
});
