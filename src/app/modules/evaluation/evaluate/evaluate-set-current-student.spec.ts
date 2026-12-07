import {EvaluateComponent} from './evaluate.component';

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
    component = new EvaluateComponent(null, null, null, null, null, null, null);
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
});
