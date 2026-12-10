import {Component, Input, OnInit} from '@angular/core';
import {Answer, AnswerSchema, Question, QuestionBase, Station, Student} from '@app/models';
import { TranslateService } from '@ngx-translate/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import {findOwnAnswer} from './answer-owner';

@Component({
  selector: 'app-question',
  templateUrl: './question.component.html',
  styleUrls: ['./question.component.less']
})
export class QuestionComponent implements OnInit {
  private _answers: Array<Answer> = null;


  @Input() question: Question;
  @Input() station?: Station = null;
  @Input() student?: Student = null;

  private _findSeq = 0;

  @Input()
  set answers(answers: Array<Answer>) {
    this._answers = answers;
    // Sin respuestas cargadas no hay nada que responder: se anula la respuesta vigente en el acto.
    this._questionAnswer = null;
    this.loading = true;
    const seq = ++this._findSeq;
    this.findAnswer(this.question, this._answers).then(value => {
      // Si mientras tanto cambió el estudiante (nuevo `answers`), no se toca nada.
      if (seq === this._findSeq) {
        this._questionAnswer = value;
        this.loading = value === null;
      }
    });
  }

  get answers(): Array<Answer> {
    return this._answers;
  }

// answers?: Array<Answer> = null;


  _questionSchema: QuestionBase = null;
  _questionAnswer: Answer = null;
  loading: boolean = true;

  constructor(
    private message: NzMessageService,
    private translate: TranslateService
  ) {
  }

  ngOnInit() {
    this._questionSchema = this.question.schema as QuestionBase;
  }

  async findAnswer(question: Question, answersList: Array<Answer>): Promise<Answer> {
    let _answer = null;
    if (answersList) {
      // Solo se reutiliza una respuesta del estudiante y la estación actuales.
      _answer = findOwnAnswer(answersList, question, this.student, this.station);
      _answer = _answer || await this.createAnswer(question);
    }
    return _answer;
  }

  async createAnswer(question: Question) {
    const _answer = new Answer({
      station: this.station,
      student: this.student,
      question: this.question,
      schema: new AnswerSchema(question.schema.type)
    })

    return _answer
  }

}
