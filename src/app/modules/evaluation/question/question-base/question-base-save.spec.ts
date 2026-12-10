import {fakeAsync, tick} from '@angular/core/testing';
import {Answer} from '@app/models';
import {SAVE_TIMEOUT_MS} from '../pending-saves';
import {QuestionBaseComponent} from './question-base.component';

// Pruebas aisladas (sin TestBed).
describe('QuestionBaseComponent.saveAnswer', () => {
  const questiondesc: any = {id: 1, $uri: '/questions/1'};
  const ana: any = {id: 3614, $uri: '/students/3614'};
  const beto: any = {id: 3613, $uri: '/students/3613'};
  const station: any = {id: 10, $uri: '/stations/10'};
  let component: QuestionBaseComponent;
  let message: any;

  function deferred<T>() {
    let resolve: (v: T) => void;
    const promise = new Promise<T>(r => resolve = r);
    return {promise, resolve};
  }

  const answerOf = (student: any, id?: number): any => ({
    id, question: questiondesc, student, station, points: 0, schema: {type: 'radio'}, save: undefined
  });

  beforeEach(() => {
    message = {error: jasmine.createSpy('error')};
    component = new QuestionBaseComponent(message, {instant: (k: string) => k} as any);
    component.question = {description: 'q'} as any;
    component.questiondesc = questiondesc;
    component.station = station;
    component.student = ana;
  });

  it('un guardado que termina después de cambiar de estudiante no cambia answer', async () => {
    const d = deferred<any>();
    const anaAnswer = answerOf(ana);
    anaAnswer.save = () => d.promise;

    const pending = component.saveAnswer(anaAnswer);
    component.student = beto;
    const betoAnswer = answerOf(beto);
    component.answer = betoAnswer;

    d.resolve(answerOf(ana, 2473));
    await pending;

    expect(component.answer).toBe(betoAnswer);
  });

  it('un guardado vigente asigna el resultado a answer', async () => {
    const saved = answerOf(ana, 2473);
    const a = answerOf(ana);
    a.save = () => Promise.resolve(saved);

    await component.saveAnswer(a);

    expect(component.answer).toBe(saved);
  });

  it('con una respuesta ajena guarda una nueva para el estudiante actual y no toca la ajena', async () => {
    component.student = beto;
    const foreign = answerOf(ana, 2473);
    foreign.save = jasmine.createSpy('save');
    foreign.points = 3;
    const warn = spyOn(console, 'warn');
    const error = spyOn(console, 'error');
    let savedAnswer: any;
    spyOn(Answer.prototype as any, 'save').and.callFake(function () {
      savedAnswer = this;
      return Promise.resolve(this);
    });

    await component.saveAnswer(foreign);

    expect(foreign.save).not.toHaveBeenCalled();
    expect(foreign.student).toBe(ana);
    expect(savedAnswer.student).toBe(beto);
    expect(savedAnswer.station).toBe(station);
    expect(savedAnswer.points).toBe(3);
    expect(warn).toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it('dos guardados seguidos de una respuesta sin id dan un POST y un PATCH con el último valor', async () => {
    const calls: any[] = [];
    const first = answerOf(ana);
    first.save = () => { calls.push({id: first.id, points: first.points}); first.id = 2473; return Promise.resolve(first); };
    const second = answerOf(ana);
    second.points = 5;
    second.save = () => { throw new Error('no debería guardar un objeto sin id'); };

    first.points = 1;
    const p1 = component.saveAnswer(first);
    const p2 = component.saveAnswer(second);
    await Promise.all([p1, p2]);

    expect(calls.length).toBe(2);
    expect(calls[0].id).toBeUndefined();
    expect(calls[1]).toEqual({id: 2473, points: 5});
  });

  it('no reasigna student/station en una respuesta existente', async () => {
    const existing = answerOf(ana, 2473);
    const original = existing.student;
    existing.save = () => Promise.resolve(existing);
    await component.saveAnswer(existing);
    expect(existing.student).toBe(original);
  });

  it('Ana guarda y luego Beto guarda una respuesta nueva: _lastSaved no cruza estudiantes', async () => {
    const anaAnswer = answerOf(ana);
    anaAnswer.save = () => { anaAnswer.id = 1; return Promise.resolve(anaAnswer); };
    await component.saveAnswer(anaAnswer);

    component.student = beto;
    const betoAnswer = answerOf(beto);
    betoAnswer.points = 4;
    betoAnswer.save = jasmine.createSpy('save').and.callFake(() => { betoAnswer.id = 2; return Promise.resolve(betoAnswer); });
    await component.saveAnswer(betoAnswer);

    expect(betoAnswer.save).toHaveBeenCalledTimes(1);
    expect(anaAnswer.points).toBe(0);
    expect(anaAnswer.student).toBe(ana);
    expect(component.answer).toBe(betoAnswer);
  });

  it('un guardado colgado avisa al vencer el tope y no bloquea el siguiente', fakeAsync(() => {
    const hung = answerOf(ana);
    hung.save = () => new Promise(() => {});
    const next = answerOf(ana, 5);
    next.save = jasmine.createSpy('save').and.callFake(() => Promise.resolve(next));
    spyOn(console, 'warn');
    spyOn(console, 'error');

    let hungError: any;
    component.saveAnswer(hung).catch(e => hungError = e);
    component.saveAnswer(next);
    tick(SAVE_TIMEOUT_MS + 1);

    expect(hungError).toBeDefined();
    expect(message.error).toHaveBeenCalledTimes(1);
    expect(next.save).toHaveBeenCalledTimes(1);
  }));
});
