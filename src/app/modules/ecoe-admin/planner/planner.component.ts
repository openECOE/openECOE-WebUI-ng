import {Component, ElementRef, OnInit, ViewChild} from '@angular/core';
import {ApiService} from '../../../services/api/api.service';
import {ActivatedRoute, Router} from '@angular/router';
import {forkJoin, from} from 'rxjs';
import {FormBuilder, FormGroup, Validators} from '@angular/forms';
import {ECOE, Station, Student} from '../../../models';
import {Planner, Round, Shift} from '../../../models';
import {Item, Pagination} from '@openecoe/potion-client';
import {ActionMessagesService} from '@app/services/action-messages/action-messages.service';
import {TranslateService} from '@ngx-translate/core';
import { PlannerService } from '@app/services/planner/planner.service';
import { saveAs } from "file-saver";
import {SORT_CRITERIA, SortCriterion, sortStudents} from './sort-students';

/**
 * Component with the relations of rounds and shifts to create plannersMatrix.
 */
@Component({
  selector: 'app-planner',
  templateUrl: './planner.component.html',
  styleUrls: ['./planner.component.less']
})
export class PlannerComponent implements OnInit {

  ecoeId: number;
  ecoe: ECOE | Item;
  ecoe_name: String;

  shifts: Shift[] = [];
  rounds: Round[] = [];
  stations: any[] = [];
  stationsTotal: number;

  showAddShift: boolean = false;
  showAddRound: boolean = false;

  isEditing: { itemRef: any, edit: boolean };

  shiftForm: FormGroup;
  roundForm: FormGroup;

  loading: boolean = false;

  showAutoAssignModal = false;
  sortCriteria = SORT_CRITERIA;
  selectedCriterion: SortCriterion = 'AZ';

  logPromisesERROR: any[] = [];
  totalStudents: number;
  importErrors: { row: number, message: string }[] = [];
  importErrorMessage = '';

  @ViewChild('fileInputXLSX') fileInputXLSXRef!: ElementRef;

  constructor(private apiService: ApiService,
              private route: ActivatedRoute,
              private formBuilder: FormBuilder,
              private router: Router,
              private message: ActionMessagesService,
              private translate: TranslateService,
              private plannerService: PlannerService) {

    this.shiftForm = this.formBuilder.group({
      shift_code: [null, Validators.required],
      datePicker: [null, Validators.required],
      timePicker: [null, Validators.required],
    });

    this.roundForm = this.formBuilder.group({
      round_code: ['', Validators.required],
      description: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.plannerService.registerCheckStudentCapacity(this.checkStudentCapacity.bind(this));

    this.route.params.subscribe(params => {
      this.loading = true;
      const excludeItems = [];
      this.ecoeId = +params.ecoeId;
      ECOE.fetch(this.ecoeId, { skip: excludeItems })
        .then(value => {
          this.ecoe = value;
          this.ecoe_name = this.ecoe.name;
          this.loadStations();
          this.loadRoundsShifts().then(() => {
            this.loading = false;
            this.checkStudentCapacity().then(() => {
              this.warningMessage();
              this.loading = false;
            });
          });
        });
    });
  }

  loadStations() {
    const excludeItems = [];

    Station.query({where: {ecoe: this.ecoeId}}, {skip: excludeItems, paginate: true})
      .then(value => {
        this.stations = value['items'];
        this.stationsTotal = value['total'];
      });
  }

  checkStudentCapacity(): Promise<void> {
    return this.getStudents().then(pageStudents => {
      this.totalStudents = pageStudents.total;
    });
  }

  warningMessage() {
    if (this.totalStudents !== 0) {
      this.message.createWarningMsg(this.translate.instant("AUTO_ASSINGMENT_EXCESS_STUDENTS", {totalStudents : this.totalStudents}));
    }else{
      this.message.createSuccessMsg(this.translate.instant("AUTO_ASSINGMENT_SUCCESS"));
    }
  }
  
  /**
   * Delete the planner passed.
   * Then reloads all plannersMatrix and hides the modal.
   *
   * @param planner Reference of the selected planner
   */
  deletePlanner(planner: Planner): Promise<any> {
    return planner.destroy();
  }

  saveRound(round: Round | Item): Promise<any> {
    this.logPromisesERROR = [];
    return round.save()
      .then(value => console.log('Round Saved', value))
      .catch(err => {
        this.logPromisesERROR.push({
          value: round,
          reason: err
        });
        return err;
      });
  }

  createRound(round_code: string, description: string): Promise<void> {
    return this.updateRound(new Round(), round_code, description);
  }

  updateRound(round: Round, round_code: string, description: string): Promise<void> {
    round.ecoe = this.ecoeId;
    round.round_code = round_code;
    round.description = description;

    return this.saveRound(round);
  }

  /**
   * Delete the round passed and all Planners linked.
   *
   * @param round Reference of the selected round
   */
  deleteRound(round: Round): Promise<void> {
    let planners: Planner[];

    return new Promise((resolve, reject) => {
      const promises = [];

      Planner.query({where: {round: +round.id}})
        .then((result: Planner[]) => {
          planners = result;

          // Delete all planners linked
          planners.forEach(planner => {
            promises.push(this.deletePlanner(planner));
          });

          Promise.all(promises)
            .then(() => {
              this.checkStudentCapacity();
              round.destroy()
                .then(() => resolve())
                .catch(reason => reject(reason));
            });
        });
    });
  }

  /**
   * Invokes the method save() of the shift passed
   *
   * @param shift Reference of the selected Shift
   */
  saveShift(shift: Shift | Item): Promise<any> {
    return shift.save()
      .then(value => console.log('Shift Saved', value))
      .catch(err => {
        this.logPromisesERROR.push({
          value: shift,
          reason: err
        });
        return err;
      });
  }

  /**
   * Create the shift with the values passed
   *
   * @param shift_code Code of the shift created
   * @param time_start Date and hour of the shift
   */
  createShift(shift_code: string, time_start: Date): Promise<void> {
    return this.updateShift(new Shift(), shift_code, time_start);
  }

  /**
   * Update the shift with the values
   *
   * @param shift Reference of the selected Shift
   * @param shift_code Code of the shift created
   * @param time_start Date and hour of the shift
   */
  updateShift(shift: Shift, shift_code: string, time_start: Date): Promise<void> {
    shift.ecoe = this.ecoeId;
    shift.shift_code = shift_code;
    shift.timeStart = time_start;

    return this.saveShift(shift);
  }

  /**
   * Delete the shift passed and all Planners linked.
   *
   * @param shift Reference of the selected Shift
   */
  deleteShift(shift: Shift): Promise<void> {
    return new Promise((resolve, reject) => {
      let planners: Planner[];
      const promises = [];

      Planner.query({where: {shift: +shift.id}})
        .then((result: Planner[]) => {
          planners = result;

          // Delete all planners linked
          planners.forEach(planner => {
            promises.push(this.deletePlanner(planner));
          });

          console.log(shift, this.shifts);

          Promise.all(promises)
            .then(() => {
              this.checkStudentCapacity();
              shift.destroy()
                .then(value => resolve(value))
                .catch(reason => reject(reason));
            });
        });
    });
  }

  /**
   * Load shifts and rounds by the passed ECOE.
   * Then calls [buildPlanner] function.
   */
  loadRoundsShifts(): Promise<any> {
    return new Promise(resolve => {
      this.rounds = [];
      this.shifts = [];

      const excludeItems = [];

      forkJoin(
        from(Round.query<Round>({
            where: {'ecoe': this.ecoeId},
            sort: {'round_code': false}
          }, {cache: false, skip: excludeItems})
        ),
        from(Shift.query<Shift>({
            where: {'ecoe': this.ecoeId},
            sort: {'time_start': false}
          }, {cache: false, skip: excludeItems})
        )
      ).subscribe(response => {
        this.rounds = response[0];
        this.shifts = response[1];
        resolve(response);
      });
    });
  }

  /**
   * Creates or updates the shift selected.
   * Then reloads all plannersMatrix and hides the modal.
   */
  submitFormShift($event: any, value: any) {
    if (!this.shiftForm.valid) {
      return;
    }
    const time = value.timePicker;
    const timeStart = value.datePicker;

    timeStart.setHours(time.getHours());
    timeStart.setMinutes(time.getMinutes());
    timeStart.setSeconds(0);

    const request = (
      this.isEditing.edit ?
        this.updateShift(this.isEditing.itemRef, value.shift_code, timeStart) :
        this.createShift(value.shift_code, timeStart)
    );

    request.then(() => {
      this.loadRoundsShifts();
      this.closeModalShift();
    });
  }

  /**
   * Hides the shift modal and resets the form.
   */
  closeModalShift() {
    this.showAddShift = false;
    this.shiftForm.reset();
  }

  /**
   * Calls ApiService to delete the shift selected.
   * Then reloads all plannersMatrix and hides the modal.
   *
   * @param shift Reference of the selected shift
   */
  modalDeleteShift(shift: Shift) {
    this.deleteShift(shift)
      .then(() => {
        this.loadRoundsShifts();
        this.closeModalShift();
      });
  }

  /**
   * Shows the shift modal, then fills the form inputs with the shift if passed.
   *
   * @param shift? Resource selected
   */
  addShift(shift?: any) {
    this.showAddShift = true;

    if (shift) {
      this.shiftForm.setValue({shift_code: shift.shiftCode, datePicker: shift.timeStart, timePicker: shift.timeStart});
    } else {
      if (this.shifts.length > 0) {
        const lastShift = this.shifts[this.shifts.length - 1];

        this.ecoe.configuration()
          .then(conf => {
            const stagesDuration = conf.schedules.reduce((sum, current) => sum + current.duration, 0);
            const totalShift = stagesDuration * conf.reruns;

            const timeDefault = new Date(lastShift.timeStart.getTime() + totalShift * 1000);

            // TODO: Calculate next shift with stages time
            this.shiftForm.setValue({shift_code: '', datePicker: timeDefault, timePicker: timeDefault});
          });
      }
    }

    this.isEditing = {
      itemRef: shift ? shift : null,
      edit: (typeof shift !== 'undefined')
    };
  }

  /**
   * Creates or updates the round selected.
   * Then reloads all plannersMatrix and hides the modal.
   */
  submitFormRound($event: any, value: any) {
    if (!this.roundForm.valid) {
      return;
    }

    const request = (
      this.isEditing.edit ?
        this.updateRound(this.isEditing.itemRef, value.round_code, value.description) :
        this.createRound(value.round_code, value.description)
    );

    request.then(() => {
      this.loadRoundsShifts();
      this.closeModalRound();
    });
  }

  /**
   * Hides the round modal and resets the form.
   */
  closeModalRound() {
    this.showAddRound = false;
    this.roundForm.reset();
  }

  /**
   * Calls ApiService to delete the round selected.
   * Then reloads all plannersMatrix and hides the modal.
   *
   * @param round Reference of the selected round
   */
  modalDeleteRound(round: any) {
    this.loading = true;
    this.deleteRound(round)
      .then(() => {
        this.loadRoundsShifts().finally(() =>
          this.closeModalRound());
      })
      .finally(() => this.loading = false);
  }

  /**
   * Shows the round modal, then fills the form inputs with the round if passed.
   *
   * @param round? Resource selected
   */
  addRound(round?: Round) {
    this.showAddRound = true;

    if (round) {
      this.roundForm.setValue({description: round.description, round_code: round.roundCode});
    }

    this.isEditing = {
      itemRef: round ? round : null,
      edit: (typeof round !== 'undefined')
    };
  }

  getStudents(page: number = 1, perPage: number = 100): Promise<Pagination<Student>> {
    const excludeItems = [];

    return Student.query<Student, Pagination<Student>>({
        where: {ecoe: this.ecoeId, planner: null},
        sort: {surnames: false, name: false},
        perPage: perPage,
        page: page
      },
      {paginate: true, skip: excludeItems}
    );
  }

  /**
   * Reads every page of students without planner, before any of them is assigned.
   */
  private async getAllUnassignedStudents(): Promise<Student[]> {
    const first = await this.getStudents();
    const students: Student[] = [...first['items']];

    for (let i = 2; i <= first.pages; i += 1) {
      const page = await this.getStudents(i);
      students.push(...page['items']);
    }

    return students;
  }

  /**
   * Shows an error with the real number of students still without planner.
   * If it cannot be obtained, the message has no number.
   */
  private async showAssignmentError(knownCount?: number) {
    let count = knownCount;
    if (count === undefined) {
      try {
        count = (await this.getStudents()).total;
      } catch (err) {
        console.error(err);
      }
    }
    if (typeof count === 'number') {
      this.message.createErrorMsg(this.translate.instant('AUTO_ASSINGMENT_ERROR', {totalStudents: count}));
    } else {
      this.message.createErrorMsg(this.translate.instant('AUTO_ASSINGMENT_ERROR_GENERIC'));
    }
  }

  /**
   * Reloads rounds/shifts and the count of students, ignoring failures.
   */
  private async refreshScreen(): Promise<boolean> {
    try {
      await this.loadRoundsShifts();
      await this.checkStudentCapacity();
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  }

  /** Abre el modal para elegir el criterio de ordenación (A-Z por defecto). */
  openAutoAssignModal(): void {
    if (this.loading) {
      return;
    }
    this.selectedCriterion = 'AZ';
    this.showAutoAssignModal = true;
  }

  cancelAutoAssignModal(): void {
    this.showAutoAssignModal = false;
  }

  confirmAutoAssignModal(): void {
    this.showAutoAssignModal = false;
    this.autoCreatePlanners(this.selectedCriterion);
  }

  async autoCreatePlanners(criterion: SortCriterion = 'AZ') {
    if (this.loading) {
      return;
    }

    const batchSize = 10;
    this.loading = true;

    try {
      let students: Student[];
      let listPlanners: Planner[];
      let listStations: Station[];

      try {
        [listPlanners, listStations] = await Promise.all([
          this.createAllPlanners(),
          Station.query<Station>({ where: { ecoe: this.ecoeId } })
        ]) as [Planner[], Station[]];
      } catch (err) {
        console.error(err);
        this.message.createErrorMsg(this.translate.instant('AUTO_ASSINGMENT_READ_ERROR'));
        await this.refreshScreen();
        return;
      }

      try {
        students = await this.getAllUnassignedStudents();
      } catch (err) {
        console.error(err);
        this.message.createErrorMsg(this.translate.instant('AUTO_ASSINGMENT_READ_ERROR'));
        // Planners may have been created: refresh the screen
        await this.refreshScreen();
        return;
      }

      if (students.length === 0) {
        await this.refreshScreen();
        this.message.createWarningMsg(this.translate.instant('AUTO_ASSINGMENT_NONE'));
        return;
      }

      // Sort the whole list (never page by page) before pairing
      students = sortStudents(students, criterion);

      // Pair each student with a free planner (in memory) before saving
      const pairs: { student: Student, planner: Planner }[] = [];
      students.forEach(student => {
        const freePlanner = listPlanners.find(value => {
          const assigned = (value.students ? value.students.length : 0)
            + pairs.filter(p => p.planner === value).length;
          return assigned < listStations.length;
        });
        if (freePlanner) {
          pairs.push({student, planner: freePlanner});
        }
      });

      let rejected = 0;
      for (let i = 0; i < pairs.length; i += batchSize) {
        const results = await Promise.allSettled(
          pairs.slice(i, i + batchSize).map(p => this.assignStudentToPlanner(p.student, p.planner))
        );
        rejected += results.filter(r => r.status === 'rejected').length;
      }

      const refreshed = await this.refreshScreen();

      if (rejected > 0) {
        await this.showAssignmentError(rejected);
      } else if (refreshed) {
        this.warningMessage();
      } else {
        await this.showAssignmentError();
      }
    } catch (err) {
      console.error(err);
      await this.showAssignmentError();
    } finally {
      this.loading = false;
    }
  }

  assignStudentToPlanner(itemStudent: Student, itemPlanner: Planner): Promise<any> {
    itemPlanner.students = itemPlanner.students || [];
    itemStudent.planner = itemPlanner;
    itemStudent.plannerOrder = (itemPlanner.students.length || 0) + 1;
    itemPlanner.students.push(itemStudent);
    return itemStudent.save();
  }

  findPlanner(shift: Shift, round: Round): Promise<any> {
    return new Promise((resolve) => {
      Planner.first({where: {'round': round, 'shift': shift}})
        .then(value => {
          if (value) {
            resolve(value);
          } else {
            const newPlanner = new Planner();
            newPlanner.shift = shift;
            newPlanner.round = round;
            newPlanner.save()
              .then(savedPlanner => {
                if (!shift.planners) { shift.planners = []; }
                if (!round.planners) { round.planners = []; }
                shift.planners.push(newPlanner);
                round.planners.push(newPlanner);
                resolve(savedPlanner);
              });
          }
        });
    });
  }

  createAllPlanners(): Promise<any> {
    const promises = [];


    this.rounds.forEach((round) => {
      this.shifts.forEach((shift) => {

        // Create all planners, if created catch error and ignore
        promises.push(this.findPlanner(shift, round));
      });
    });

    return Promise.all(promises);
  }

  onBack() {
    this.router.navigate(['/ecoe/' + this.ecoeId + '/admin']).finally();
  }

  /**
   * Resets the array of promise errors when tried to save on
   * data base.
   */
   clearImportErrors() {
    this.logPromisesERROR = [];
  }

  /**
   * Function in order to save the result set of the assigned
   * students query into an XLSX file
   * 
   */
  exportPlannersTable() {
    this.apiService
      .getResourceFile("ecoes/" + this.ecoeId + "/planners/export")
      .subscribe((response) => {
        const blob = new Blob([response], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download= "PlannerStudents_ECOE_" + this.ecoeId + ".xlsx";

        document.body.appendChild(link);

        link.dispatchEvent(
          new MouseEvent("click", {
            bubbles: true,
            cancelable: true,
            view: window
          })
        );
        
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      },
    (error) => {
      console.error("Error al exportar el fichero XLSX:", error);
      this.message.createErrorMsg(this.translate.instant("ERROR_EXPORTING_PLANNER"));
    });
  }

  importPlannersFileSelection(): void{
    this.fileInputXLSXRef.nativeElement.click();
  }
  importPlannersTable(event: Event) {
    const target = event.target as HTMLInputElement;
    if (!target.files || target.files.length === 0) {
      return;
    }
    const file: File = target.files[0];
    const formData = new FormData();
    formData.append('file', file, file.name);
    this.importErrors = [];
    this.importErrorMessage = '';
    if (!(this.ecoe instanceof ECOE)) {
      this.message.createErrorMsg(this.translate.instant('ERROR_IMPORTING_PLANNER_TYPE'));
      this.resetImportInput();
      return;
    }
    this.loading = true;
    this.apiService.importPlannerXLSX(this.ecoe, formData).subscribe({
      next: (res: any) => {
        this.resetImportInput();
        this.message.createSuccessMsg(
          this.translate.instant('PLANNER_IMPORTED_STUDENTS', {count: res && res.imported != null ? res.imported : 0}));
        this.reloadAfterImport();
      },
      error: (err) => {
        this.resetImportInput();
        this.loading = false;
        const body = err && err.error ? err.error : {};
        this.importErrors = Array.isArray(body.errors) ? body.errors : [];
        this.importErrorMessage = typeof body.message === 'string' && body.message
          ? body.message : this.translate.instant('ERROR_IMPORTING_PLANNER');
        if (this.importErrors.length === 0) {
          this.message.createErrorMsg(this.importErrorMessage);
        }
      }
    });
  }

  /** Limpia el input de fichero para poder reimportar el mismo fichero. */
  private resetImportInput(): void {
    if (this.fileInputXLSXRef) {
      this.fileInputXLSXRef.nativeElement.value = '';
    }
  }

  private reloadAfterImport(): void {
    this.loadRoundsShifts()
      .then(() => this.checkStudentCapacity())
      .catch(() => undefined)
      .then(() => { this.loading = false; });
  }

  clearImportResult(): void {
    this.importErrors = [];
    this.importErrorMessage = '';
  }
}
