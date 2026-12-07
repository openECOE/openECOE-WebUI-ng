import { Input, OnInit, Directive } from '@angular/core';
import {Answer, Question, QuestionBase, Station, Student} from '@app/models';
import {isAnswerOf, sameEntity} from '../answer-owner';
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

  /**
   * Guarda la respuesta. Nunca modifica la de otro estudiante o estación: en ese caso
   * guarda una nueva para los actuales. Al terminar, solo se asigna `this.answer` si el
   * resultado sigue siendo el de la pantalla; si el estudiante cambió mientras tanto, se ignora.
   */
  saveAnswer(answer: Answer): Promise<Answer> {
    return new Promise<Answer>((resolve, reject) => {
      let toSave = answer;
      if (this.student && this.station) {
        const foreign = (answer.student && !sameEntity(answer.student, this.student))
          || (answer.station && !sameEntity(answer.station, this.station));
        if (foreign) {
          console.warn('[QuestionBase] respuesta de otro estudiante o estación: se guarda una nueva para los actuales');
          toSave = new Answer({
            station: this.station,
            student: this.student,
            question: this.questiondesc,
            schema: answer.schema
          });
          toSave.points = answer.points;
        }
        toSave.student = this.student;
        toSave.station = this.station;
      }
      toSave.save()
        .then(value => {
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
