import { Input, OnInit, Directive } from '@angular/core';
import {Answer, QuestionBase, Station, Student} from '@app/models';
import {sameEntity} from '../answer-owner';
import { NzMessageService } from 'ng-zorro-antd/message';
import {TranslateService} from '@ngx-translate/core';

@Directive()
export class QuestionBaseComponent implements OnInit {
  protected _answer: Answer = null;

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

  saveAnswer(answer: Answer): Promise<Answer> {
    return new Promise<Answer>((resolve, reject) => {
      if (this.student && this.station) {
        // Nunca se modifica una respuesta de otro estudiante u otra estación.
        const foreign = (answer.student && !sameEntity(answer.student, this.student))
          || (answer.station && !sameEntity(answer.station, this.station));
        if (foreign) {
          const err = new Error('La respuesta no es del estudiante o la estación en pantalla');
          console.error(err);
          reject(err);
          return;
        }
        answer.student = this.student;
        answer.station = this.station;
      }
      answer.save()
        .then(value => {
          this.answer = value
          resolve(value)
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
