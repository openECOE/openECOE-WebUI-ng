import {Answer, Question} from '@app/models';

/**
 * Compara dos entidades de la API (estudiante, estación, pregunta) por `$uri`
 * y, si no la tienen, por `id`. Si no hay forma de identificar alguna, no son la misma.
 */
export function sameEntity(a: any, b: any): boolean {
  if (!a || !b) {
    return false;
  }
  if (a['$uri'] && b['$uri']) {
    return a['$uri'] === b['$uri'];
  }
  if (a.id != null && b.id != null) {
    return a.id === b.id;
  }
  return false;
}

/**
 * Una respuesta solo es reutilizable si es de la pregunta, el estudiante y la
 * estación actuales.
 */
export function isAnswerOf(answer: Answer, question: Question, student: any, station: any): boolean {
  return !!answer
    && sameEntity(answer.question, question)
    && sameEntity(answer.student, student)
    && sameEntity(answer.station, station);
}

export function findOwnAnswer(answers: Array<Answer>, question: Question, student: any, station: any): Answer {
  return (answers || []).find(answer => isAnswerOf(answer, question, student, station));
}
