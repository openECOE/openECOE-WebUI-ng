import {QuestionComponent} from './question.component';
import {findOwnAnswer, sameEntity} from './answer-owner';

// Pruebas aisladas (sin TestBed).
describe('answer-owner / QuestionComponent.findAnswer', () => {
  const question: any = {id: 1, $uri: '/questions/1', schema: {type: 'radio'}};
  const ana: any = {id: 3614, $uri: '/students/3614'};
  const beto: any = {id: 3613, $uri: '/students/3613'};
  const station: any = {id: 10, $uri: '/stations/10'};
  const otherStation: any = {id: 11, $uri: '/stations/11'};

  const answerOf = (student: any, st: any = station): any => ({id: 2473, question, student, station: st});

  it('sameEntity compara por $uri o id y nunca da por iguales entidades sin identificar', () => {
    expect(sameEntity({$uri: '/a/1'}, {$uri: '/a/1'})).toBeTrue();
    expect(sameEntity({id: 1}, {id: 2})).toBeFalse();
    expect(sameEntity({}, {})).toBeFalse();
    expect(sameEntity(null, ana)).toBeFalse();
  });

  it('findOwnAnswer no devuelve respuestas de otro estudiante o estación', () => {
    expect(findOwnAnswer([answerOf(ana)], question, beto, station)).toBeUndefined();
    expect(findOwnAnswer([answerOf(ana, otherStation)], question, ana, station)).toBeUndefined();
    const own = answerOf(beto);
    expect(findOwnAnswer([answerOf(ana), own], question, beto, station)).toBe(own);
  });

  it('QuestionComponent.findAnswer crea una respuesta nueva si la existente es de otro estudiante', async () => {
    const component = new QuestionComponent(null, null);
    component.question = question;
    component.student = beto;
    component.station = station;

    const foreign = answerOf(ana);
    const result = await component.findAnswer(question, [foreign]);

    expect(result).not.toBe(foreign);
    expect(result.student).toBe(beto);
    expect(result.station).toBe(station);
    expect(result.id).toBeUndefined();
  });

  it('QuestionComponent.findAnswer reutiliza la respuesta del estudiante actual', async () => {
    const component = new QuestionComponent(null, null);
    component.question = question;
    component.student = beto;
    component.station = station;

    const own = answerOf(beto);
    expect(await component.findAnswer(question, [answerOf(ana), own])).toBe(own);
  });

  it('QuestionComponent.findAnswer devuelve null sin lista de respuestas', async () => {
    const component = new QuestionComponent(null, null);
    component.question = question;
    expect(await component.findAnswer(question, null)).toBeNull();
  });
});
