import { Component, OnDestroy, OnInit } from "@angular/core";
import { takeUntil} from "rxjs/operators";
import { FormBuilder, FormControl, FormGroup, ValidationErrors, Validators } from "@angular/forms";
import { ApiService } from "../../../services/api/api.service";
import { NzModalService } from "ng-zorro-antd/modal";
import { TranslateService } from "@ngx-translate/core";
import { Organization, UserLogged } from "@app/models";
import { ECOE } from "../../../models";
import { UserService } from "@app/services/user/user.service";
import { Observable, Observer, ReplaySubject} from "rxjs";
import { SharedService } from "@app/services/shared/shared.service";
import { ActionMessagesService } from "@app/services/action-messages/action-messages.service";
@Component({
  selector: "app-home",
  templateUrl: "./home.component.html",
  styleUrls: ["./home.component.less"],
})
export class HomeComponent implements OnInit, OnDestroy {
  showCreateEcoe: boolean;
  showEditEcoe: boolean;
  ecoesList: ECOE[];
  ecoeForm: FormControl;
  ecoesDelist: ECOE[];
  ecoe: ECOE;
  organization: Organization;

  isVisible: any;
  ecoeName: string;
  ecoeNameJSON: string;
  fileContent: any;

  user: UserLogged;
  Listed: any;
  Delisted: any;

  // Borrado definitivo de una ECOE archivada
  showDeleteModal = false;
  ecoeToDelete: ECOE = null;
  confirmDeleteName = "";
  deleting = false;
  deleteError: string = null;

  validateForm!: FormGroup;
  validateFormJSON!: FormGroup;

  // Form ECOE name
  show_ecoe_name_drawer: Boolean = false;
  ecoe_name_form_loading: Boolean = false;

  private destroyed$: ReplaySubject<boolean> = new ReplaySubject(1);

  constructor(
    private formBuilder: FormBuilder,
    public userService: UserService,
    private apiService: ApiService,
    private modalSrv: NzModalService,
    private translate: TranslateService,
    private fb: FormBuilder,
    private shared: SharedService,
    private message: ActionMessagesService
  ) {
    this.validateForm = this.fb.group({
      ecoeName: ['', [Validators.required], [this.userNameAsyncValidator]],
    });

    this.validateFormJSON = this.fb.group({
      ecoeNameJSON: ['', [Validators.required], [this.userNameAsyncValidator]],
    });
  }
  ngOnDestroy(): void {
    this.destroyed$.next(true);
    this.destroyed$.complete();
  }


  ngOnInit() {
    this.Listed = true;
    this.Delisted = false;
    this.ecoeForm = this.formBuilder.control("", Validators.required);

    if (this.userService.userData) {
      // Cuando le das a la flecha para atrás
      // se seguiran viendo las ecoes
      this.user = this.userService.userData;
      this.organization = this.user.user.organization;
      this.loadEcoes();
    } else {
      this.userService.userDataChange.pipe(takeUntil(this.destroyed$)).subscribe((user) => {
        if (!user) {
          return;
        }
        this.user = user;
        this.organization = this.user.user.organization;
        this.loadEcoes();
      });
    }
  }

  private readonly skipRelations = ['jobReports','jobCsv','organization','stages','stations','schedules','students','rounds','shifts','evaluators'];
  private loadSeq = 0;
  private delistSeq = 0;

  async loadEcoes(): Promise<void> {
    if (!this.user || !this.user.user) {
      return;
    }
    const seq = ++this.loadSeq;
    const where = {organization: this.user.user.organization};
    const skip = this.skipRelations;
    const all = await this.fetchAllPages((page) =>
      ECOE.query({where, sort: {$uri: false}, page, perPage: 200}, {paginate: false, cache: false, skip}));
    // Si hay otra recarga en curso, la última es la que manda (evita duplicados y parpadeo)
    if (seq === this.loadSeq) {
      this.ecoesList = all;
    }
  }

  closeDrawer() {
    this.showCreateEcoe = false;
    this.showEditEcoe = false;
    this.ecoeForm.reset();
  }

  showListed() {
    this.Listed = true;
    this.Delisted = false;
  }

  showDelisted() {
    this.Listed = false;
    this.Delisted = true;
    const seq = ++this.delistSeq;
    // Llamamos a ECOE (la clase), no a ecoe (instancia de la clase)
    const where = this.organization ? {organization: this.organization} : undefined;
    this.fetchAllPages((page) =>
      ECOE.archive({where, page, perPage: 200}, {paginate: false, cache: false, skip: this.skipRelations})
    ).then((delisted) => {
      if (seq === this.delistSeq) {
        // De la más reciente a la más antigua
        this.ecoesDelist = delisted.sort((a, b) => Number(b.id) - Number(a.id));
      }
    });
  }
  get canDeleteArchived(): boolean {
    const u = this.userService.userData;
    return !!(u && (u.isAdmin || u.isSuper));
  }

  openDeleteModal(ecoe: ECOE) {
    if (this.deleting) {
      return;
    }
    this.ecoeToDelete = ecoe;
    this.confirmDeleteName = "";
    this.deleteError = null;
    this.showDeleteModal = true;
  }

  closeDeleteModal() {
    if (this.deleting) {
      return;
    }
    this.showDeleteModal = false;
    this.ecoeToDelete = null;
    this.confirmDeleteName = "";
    this.deleteError = null;
  }

  get deleteConfirmed(): boolean {
    return !!this.ecoeToDelete && this.confirmDeleteName === this.ecoeToDelete.name;
  }

  deleteArchivedEcoe() {
    if (!this.deleteConfirmed || this.deleting) {
      return;
    }
    const ecoe = this.ecoeToDelete;
    this.deleting = true;
    this.deleteError = null;
    this.apiService.deleteArchivedEcoe(ecoe.id)
      .pipe(takeUntil(this.destroyed$))
      .subscribe(
        () => {
          this.deleting = false;
          this.ecoesDelist = (this.ecoesDelist || []).filter((e) => e.id !== ecoe.id);
          if (this.ecoeToDelete === ecoe) {
            this.closeDeleteModal();
          }
          this.message.createSuccessMsg(this.translate.instant("ECOE_DELETED_PERMANENTLY"));
        },
        (err) => {
          this.deleting = false;
          if (this.ecoeToDelete !== ecoe) {
            return;
          }
          this.deleteError = (err && err.error && err.error.message) || this.translate.instant("ERROR_REQUEST_CONTENT");
        }
      );
  }

  restoreEcoe(id: string) {
    const body = {
      restore: "restore",
    };
    const resource = "ecoes/archive/" + id + "/restore";
    this.apiService.createResource(resource, body).
      pipe(takeUntil(this.destroyed$))
      .subscribe((result) => {
      if (result) {
        ECOE.dearchive();
        window.location.reload();
      }
    });
  }

  private normalizeName(value: any): string {
    return (value || '').toString().trim().toLowerCase();
  }

  // La API limita per_page a 200: recorre las páginas hasta agotar resultados
  private async fetchAllPages(request: (page: number) => Promise<any>): Promise<ECOE[]> {
    const perPage = 200;
    const all: ECOE[] = [];
    for (let page = 1; ; page++) {
      const result = Array.from((await request(page)) || []) as ECOE[];
      all.push(...result);
      if (result.length < perPage) {
        return all;
      }
    }
  }

  userNameAsyncValidator = (control: FormControl) =>
    new Observable((observer: Observer<ValidationErrors | null>) => {
      setTimeout(async () => {
        try {
          const name = this.normalizeName(control.value);
          const where = {organization: this.organization};
          const skip = ['jobReports','jobCsv','organization','stages','stations','schedules','students','rounds','shifts','evaluators'];
          const _active = await this.fetchAllPages((page) =>
            ECOE.query({where, page, perPage: 200}, {paginate: false, cache: false, skip}));
          const _archived = await this.fetchAllPages((page) =>
            ECOE.archive({where, page, perPage: 200}, {paginate: false, cache: false, skip}));
          const isDuplicated = (list: ECOE[]) => list.some((e) => this.normalizeName(e.name) === name);

          if (name && (isDuplicated(_active) || isDuplicated(_archived))) {
            // you have to return `{error: true}` to mark it as an error event
            observer.next({ error: true, duplicated: true });
          } else {
            observer.next(null);
          }
        } catch (error) {
          // Si falla la consulta, la API tiene la última palabra (409 al guardar)
          observer.next(null);
        }
        observer.complete();
      }, 1000);
    });

  async submitFormECOE(form: FormGroup) {

    this.shared.doFormDirty(this.validateForm || this.validateFormJSON);
    if (form.pending) {
      const sub = form.statusChanges.subscribe(() => {
        if (form.valid) {
          this.submitForm(form.value);
        }
        sub.unsubscribe();
      });
    } else if (form.valid) {
      this.submitForm(form.value);
    }
  }

  async submitForm(value: any) {
    const _ecoe = new ECOE();
    _ecoe.name = value.ecoeName;
    _ecoe.organization = this.organization;

    try {
      const newEcoe = await _ecoe.save();
      this.ecoesList.push(newEcoe);

      this.modalSrv.success({
        nzMask: false,
        nzTitle: this.translate.instant("ECOE_CREATED", { name: newEcoe.name }),
      });
      this.closeDrawer();
    } catch (error) {
      console.log(error);
      var msg =
          error.status == 409
            ? this.translate.instant("ERROR_DUPLICATE_ECOE")
            : this.translate.instant("ERROR_REQUEST_CONTENT");
        this.modalSrv.error({
          nzMask: false,
          nzTitle: msg,
        });
    }
  }

  exportECOE(ecoe: ECOE, archived = false) {
    if (archived && this.ecoeToDelete === ecoe) {
      this.deleteError = null;
    }
    this.apiService
      .getResourceFile("ecoes/" + (archived ? "archive/" : "") + ecoe.id + "/export")
      .pipe(takeUntil(this.destroyed$))
      .subscribe(
        (results) => {
          try {
            const parsedJson = JSON.parse(new TextDecoder().decode(results as ArrayBuffer));
            const jsonFile = new Blob([JSON.stringify(parsedJson, null, 2)], { type: 'application/json' });
            const url = window.URL.createObjectURL(jsonFile);

            const link = document.createElement('a');
            link.href = url;
            link.download = ecoe.name + '.ecoe';

            document.body.appendChild(link);

            link.dispatchEvent(
              new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
                view: window
              })
            );

            document.body.removeChild(link);
          } catch (e) {
            this.showExportError(ecoe, archived, null);
          }
        },
        (err) => this.showExportError(ecoe, archived, err)
      );
  }

  private showExportError(ecoe: ECOE, archived: boolean, err: any) {
    let msg: string = err && err.error && err.error.message;
    // La respuesta se pide como arraybuffer: el cuerpo del error llega sin decodificar
    if (!msg && err && err.error instanceof ArrayBuffer) {
      try {
        msg = JSON.parse(new TextDecoder().decode(err.error)).message;
      } catch (e) {
        msg = null;
      }
    }
    msg = msg || this.translate.instant('ERROR_REQUEST_CONTENT');
    if (archived) {
      if (this.ecoeToDelete === ecoe) {
        this.deleteError = msg;
      }
    } else {
      this.message.createErrorMsg(msg);
    }
  }

  cloneECOE(ecoe: ECOE) {
    this.apiService.cloneEcoe(ecoe)
      .toPromise().then(() => {
        this.loadEcoes();
        this.message.createSuccessMsg(this.translate.instant("ECOE_CLONED_SUCCESS"));
      }).catch((err) => {
        this.message.createErrorMsg((err.error && err.error.message) || this.translate.instant("ERROR_REQUEST_CONTENT"));
      });
  }

  handleUpload = (file: any) => {
    const fr = new FileReader();
    fr.onload = (e) => {
      file.onSuccess({}, file.file, 'success');
      this.fileContent = fr.result.toString();
      this.isVisible = true;
    };
    fr.readAsText(file.file);
    this.closeDrawer();
  }

  handleFile(fileString: string) {
    // Verificar si el archivo es JSON
    try{
      const jsonObject = JSON.parse(fileString);
      if (jsonObject.areas) {
        return [jsonObject];
      }else
        this.message.createErrorMsg(this.translate.instant("CORRUPTED_JSON_FILE"));
    }catch(e){
      this.message.createErrorMsg(this.translate.instant("CORRUPTED_JSON_FILE"));
    }
  }

  handleOk(): void {
    this.isVisible = false;
    const ecoe = this.handleFile(this.fileContent);
    if (ecoe) {
      this.importECOE(ecoe);
    }
    this.ecoeNameJSON = "";
  }

  handleCancel(): void {
    this.isVisible = false;
    this.fileContent = null;
    this.ecoeNameJSON = "";
  }

  importECOE(ecoe:any): void {
    this.apiService.importEcoeJSON(ecoe[0], this.ecoeNameJSON).toPromise()
      .then(() => {
        this.message.createSuccessMsg(this.translate.instant("ECOE_IMPORTED_SUCCESS"));
        this.loadEcoes().finally()
      })
      .catch(err =>
        {
          if (err.status === 500 || err.status === 409) {
            this.message.createErrorMsg((err.error && err.error.message) || this.translate.instant("ERROR_DUPLICATE_ECOE"));
          } else {
            this.message.createErrorMsg(this.translate.instant("CORRUPTED_JSON_FILE"));
          }
        });
  }

  showEditEcoeDrawer(ecoeEdit: ECOE) {
    this.ecoe = ecoeEdit;
    this.showEditEcoe = true;
  }

  async submitFormEditECOE(form: FormGroup) {

    this.shared.doFormDirty(this.validateForm);
    if (form.pending) {
      const sub = form.statusChanges.subscribe(() => {
        if (form.valid) {
          this.submitECOENameForm(form.value);
        }
        sub.unsubscribe();
      });
    } else if (form.valid) {
      this.submitECOENameForm(form.value);
    }
  }

  submitECOENameForm(value: any) {
    // Los elementos de la lista se cargan sin sus relaciones (skipRelations): la
    // respuesta del PATCH se pide igual, para no resolver referencias que la
    // lista nunca cargó.
    new ECOE(this.ecoe).update({name: value.ecoeName}, {skip: this.skipRelations}).then(
      response => {
        this.message.createSuccessMsg(this.translate.instant('OK_REQUEST_CONTENT'), {nzDuration: 5000});
        this.ecoe.name = response.name;
        this.ecoeName = response.name;
        return this.loadEcoes();
      }
    ).catch(
      error => {
        this.message.createErrorMsg(
          this.translate.instant(error && error.status === 409 ? 'ERROR_DUPLICATE_ECOE' : 'ERROR_REQUEST_CONTENT'),
          {nzDuration: 5000});
      }
    ).finally(
      () => {
        this.closeDrawer();
      }
    );
  }
}
