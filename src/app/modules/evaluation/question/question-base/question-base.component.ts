import { Input, OnInit, Directive } from '@angular/core';
import {Answer, Question, QuestionBase, Station, Student} from '@app/models';
import {isAnswerOf, sameEntity} from '../answer-owner';
import {trackSave, withTimeout} from '../pending-saves';
import { NzMessageService } from 'ng-zorro-antd/message';
import {TranslateService} from '@ngx-translate/core';

@Directive()
export class QuestionBaseComponent implements OnInit {
  protected _answer: Answer = null;

  @Input() questiondesc?: Question;
  @Input() question: QuestionBase;
  @Input() station?: Station = null;
  @Input() student?: Student = null;

  @Input()
  set answer(answer: Answer) {
    this._answer = answer;
    this.loadSelected(answer);
  }

  get answer(): Answer {
    return this._answer;
  }

  constructor(protected message: NzMessageService,
              protected translate: TranslateService) {
  }

  ngOnInit() {
    // Load question init values
    this.loadQuestion(this.question);
  }

  loadQuestion(question: QuestionBase) {
    // Create any additional structure needed for the template
  }

  loadSelected(answer: Answer) {
    if (answer) {
      // Logic to assign selected values
    }
  }

  /** ¿La respuesta es de la pregunta, el estudiante y la estación que se ven ahora? */
  protected isCurrent(answer: Answer): boolean {
    return isAnswerOf(answer, this.questiondesc, this.student, this.station);
  }

  /** Cola de guardados de este componente: cada uno espera al anterior. */
  private _saveChain: Promise<any> = Promise.resolve();

  /**
   * Guarda la respuesta. Los guardados de un componente se serializan: si hay uno en vuelo,
   * el siguiente espera y guarda sobre la respuesta ya creada (PATCH), con el último valor elegido.
   * Nunca modifica la respuesta de otro estudiante o estación: en ese caso guarda una nueva
   * para los actuales. Al terminar, solo se asigna `this.answer` si el resultado sigue siendo
   * el de la pantalla; si el estudiante cambió mientras tanto, se ignora.
   */
  saveAnswer(answer: Answer): Promise<Answer> {
    // El contexto se fija al encolar: un guardado pendiente es del estudiante que se veía entonces.
    const ctx = {student: this.student, station: this.station};
    const run = () => this.doSave(answer, ctx);
    // Un guardado colgado no bloquea los siguientes: al vencer el tope se avisa y la cadena sigue.
    // Si la petición termina más tarde, doSave solo asigna el resultado si sigue siendo el de la pantalla.
    const result = withTimeout(this._saveChain.then(run, run)).catch(err => {
      if (err && err.message === 'timeout') {
        console.warn('[QuestionBase] guardado sin respuesta tras el tope de tiempo');
        this.message.error(
          this.translate.instant('ANSWER_SAVING_ERROR', {questionName: this.question.description}),
          {nzDuration: 30});
      }
      throw err;
    });
    this._saveChain = result.catch(() => undefined);
    return trackSave(result);
  }

  /** Último resultado de un guardado: permite reutilizar la respuesta ya creada aunque el componente cambie de estudiante. */
  private _lastSaved: Answer = null;

  private doSave(answer: Answer, ctx: {student: Student, station: Station}): Promise<Answer> {
    return new Promise<Answer>((resolve, reject) => {
      let toSave = answer;
      // Si un guardado anterior ya creó la respuesta, se guarda sobre ella con el último valor.
      const last = this._lastSaved;
      if (!toSave.id && last && last !== toSave && last.id && isAnswerOf(last, this.questiondesc, ctx.student, ctx.station)) {
        last.schema = toSave.schema;
        last.points = toSave.points;
        toSave = last;
      }
      if (ctx.student && ctx.station) {
        const foreign = (toSave.student && !sameEntity(toSave.student, ctx.student))
          || (toSave.station && !sameEntity(toSave.station, ctx.station));
        if (foreign) {
          console.warn('[QuestionBase] respuesta de otro estudiante o estación: se guarda una nueva para los actuales');
          const points = toSave.points;
          toSave = new Answer({
            station: ctx.station,
            student: ctx.student,
            question: this.questiondesc,
            schema: toSave.schema
          });
          toSave.points = points;
        }
        if (!toSave.id) {
          toSave.student = ctx.student;
          toSave.station = ctx.station;
        }
      }
      toSave.save()
        .then(value => {
          this._lastSaved = value;
          if (this.isCurrent(value)) {
            this.answer = value;
          }
          resolve(value);
        })
        .catch(reason => {
          this.message.error(
            this.translate.instant('ANSWER_SAVING_ERROR', {questionName: this.question.description}),
            {nzDuration: 30});
          console.error(reason);
          reject(reason);
        });
    });
  }

}
