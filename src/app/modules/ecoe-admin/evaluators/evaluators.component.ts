import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ParserFile } from '@app/components/upload-and-parse/upload-and-parse.component';
import { Answer, ApiPermissions, ECOE, Round, Station, User } from '@app/models';
import { ApiService } from '@app/services/api/api.service';
import { SharedService } from '@app/services/shared/shared.service';
import { TranslateService } from '@ngx-translate/core';
import { Pagination } from '@openecoe/potion-client';
import { NzMessageService } from 'ng-zorro-antd/message';

interface Evaluator {
  id: number;
  user: User;
  stations: Station[];
}

@Component({
  selector: 'app-evaluators',
  templateUrl: './evaluators.component.html',
  styleUrls: ['./evaluators.component.less']
})
export class EvaluatorsComponent implements OnInit {
  // evaluators: ApiPermissions[] = [];
  asdasd = 'asdasd';
  evaluators: Evaluator[] = [];
  pagEvaluators: Pagination<User>;
  ecoeId: number;
  ecoe: ECOE;
  ecoe_name: string;
  editCache = {};
  index: number = 1;

  addEvaluatorDraw: boolean = false;

  totalItems: number = 0;
  loading: boolean = false;

  // FORMULARIO EDITAR
  evaluatorOriginal: Evaluator;

  validateForm: FormGroup;
  showAddEvaluator: boolean;
  showMessageDelete: boolean = false;
  showEditEvaluator: boolean = false;

  listStations: Station[] = [];
  listUsers: User[] = [];

  evaluatorForm: FormGroup;
  evaluatorControl: FormArray;

  logPromisesERROR = [];
  logPromisesOK = [];
  successFulPermissions = [];

  indeterminate = false;

  evaluatorsParser: ParserFile = {
    "filename": "evaluators.csv",
    "fields": ["email", "station"],
    "data": [
      ["email1@dominio.com", "E001"],
      ["email2@dominio.com", "E002"],
      ["email2@dominio.com", "E003"],
    ]
  }

  constructor(
    private apiService: ApiService,
    private route: ActivatedRoute,
    public shared: SharedService,
    private fb: FormBuilder,
    private router: Router,
    private translate: TranslateService,
    private message: NzMessageService) {

      this.evaluatorForm = this.fb.group({
        evaluatorRow: this.fb.array([])
      });

      this.evaluatorControl = <FormArray>this.evaluatorForm.controls.evaluatorRow;
    }

    ngOnInit() {
      this.route.params.subscribe((params) => {
        this.ecoeId = +params.ecoeId;
        this.loading = true;

        ECOE.fetch<ECOE>(this.ecoeId, { cache: false })
          .then((ecoe) => {
            this.ecoe = ecoe;
            this.ecoe_name = ecoe.name;
            return this.getStations()
          })
          .then(async stations => {
            this.listStations = stations;
            await this.loadEvaluators();
            this.loading = false;
            this.getPermissionForm();
          })
          .catch((error) => {
            console.error('Error:', error);
            this.loading = false;
          });
      });
  }

  async getStations(): Promise<Station[]> {
    return Station.query<Station>({where: {ecoe: this.ecoe}, sort: {order: false}});
  }

  async getUsers(): Promise<User[]> {
    const evaluators = await this.apiService.getEvaluators(this.ecoe);
    const allUsers = await User.query<User>({
      where: {organization: this.ecoe.organization},
      sort: {email: false},
      perPage: 100});

    const nonEvaluators = allUsers.filter(user => !evaluators.some(evaluator => evaluator.id === user.id));

    return nonEvaluators;
  }

  async getPermissionForm() {
    // TODO: Validate if email exists
    this.validateForm = this.fb.group({
      email: [null,[Validators.required]],
      stations: [null, [Validators.required]]
    });
  }

  async loadEvaluators() {
    this.loading = true;
    this.evaluators = [];


    try {
     const usersWithEvalautePermission = await this.apiService.getEvaluators(this.ecoe);

     await Promise.all(usersWithEvalautePermission.map(async (evaluator) => {
      const _evaluator = { id: evaluator.id, stations: null, user: evaluator };
      _evaluator.stations = await this.apiService.getStationsByEvaluator(
        _evaluator.user,
        this.ecoe
      );
      this.evaluators.push(_evaluator);
    }));

      this.evaluators = this.evaluators.sort((a, b) => {
        if (a.user.email < b.user.email) {
          return -1;
        }
        if (a.user.email > b.user.email) {
          return 1;
        }
        return 0;
      });

      this.totalItems = this.evaluators.length;
    } catch (error) {
      console.error('Error al cargar los evaluadores:', error);
    } finally {
      this.loading = false;
    }
  }

  importEvaluators(parserResult: any): void {
    const fileData: any[] = parserResult as Array<any>;
    const evaluators = fileData.filter(item => item['email'] !== null);

    this.saveEvaluators(evaluators)
      .catch((err) => {
        // Los errores por fila (logPromisesERROR) ya se muestran en el panel de errores
        if (err !== this.logPromisesERROR) {
          console.error('Error al importar los evaluadores:', err);
          this.message.error(this.translate.instant('ERROR_REQUEST_CONTENT'));
        }
      })
      .finally(() => this.loadEvaluators());
  }

  /**
   * Importación todo o nada: primero valida todas las filas sin escribir nada
   * y, solo si todas son válidas, crea los permisos en orden. Si la API falla
   * a mitad, deshace en serie lo creado.
   */
  async saveEvaluators(items: any[]): Promise<any> {
    this.logPromisesERROR = [];
    this.logPromisesOK = [];
    this.usersWithReadBefore = new Set<any>();

    const rows = await this.validateEvaluatorRows(items);
    if (this.logPromisesERROR.length > 0) {
      return Promise.reject(this.logPromisesERROR);
    }

    for (const row of rows) {
      try {
        const permission = await this.apiService.addPermision(row.user, 'evaluate', row.station.id, 'stations');
        this.logPromisesOK.push(permission);
      } catch (reason) {
        const detail = reason instanceof HttpErrorResponse
          ? new Error(this.translate.instant('PERMISSION_ALREADY_EXISTS', {username: row.item.email, station: row.item.station}))
          : reason;
        this.logPromisesERROR.push({value: row.item, reason: detail});
        await this.rollbackImport();
        return Promise.reject(this.logPromisesERROR);
      }
    }

    return items;
  }

  /** Valida las filas sin escribir: usuario existe, estación existe en la ECOE y no está repetida. */
  private async validateEvaluatorRows(items: any[]): Promise<{item: any, user: User, station: Station}[]> {
    const rows: {item: any, user: User, station: Station}[] = [];
    const users = new Map<string, User>();
    const seen = new Set<string>();
    const readChecked = new Set<any>();

    const noItem = {
      statusText: 'no Item',
      message: this.translate.instant('INVALID_ITEM')
    };

    for (const item of items) {
      if (!(item.email && item.station)) {
        this.logPromisesERROR.push({value: JSON.stringify(item), reason: noItem});
        continue;
      }

      const email = item.email.toString();
      const stationName = item.station.toString();

      if (!users.has(email)) {
        users.set(email, await User.first<User>({where: {email}}));
      }
      const user = users.get(email);
      if (!user) {
        this.logPromisesERROR.push({
          value: item,
          reason: new Error(this.translate.instant('USER_NOT_FOUND', {username: email}))
        });
        continue;
      }

      const station = this.listStations.find(st => st.name === stationName)
        || await Station.first<Station>({where: {ecoe: this.ecoe, name: stationName}});
      if (!station) {
        this.logPromisesERROR.push({
          value: item,
          reason: new Error(this.translate.instant('IMPORTED_STATION_NOT_FOUND', {stationName}))
        });
        continue;
      }

      const key = `${user.id}|${station.id}`;
      const exists = seen.has(key) || !!(await this.apiService.getPermissionForStation(user, station));
      if (exists) {
        this.logPromisesERROR.push({
          value: item,
          reason: new Error(this.translate.instant('PERMISSION_ALREADY_EXISTS', {username: email, station: stationName}))
        });
        continue;
      }

      if (!this.usersWithReadBefore.has(user.id) && !readChecked.has(user.id)) {
        readChecked.add(user.id);
        const read = await ApiPermissions.first<ApiPermissions>({
          where: {idObject: this.ecoe.id, object: 'ecoes', name: 'read', user}});
        if (read) {
          this.usersWithReadBefore.add(user.id);
        }
      }

      seen.add(key);
      rows.push({item, user, station});
    }

    return rows;
  }

  /** Deshace en serie los permisos creados por la importación. */
  /** Usuarios que ya tenían el permiso `read` de la ECOE antes de la importación. */
  private usersWithReadBefore = new Set<any>();

  private async rollbackImport(): Promise<void> {
    const created = this.logPromisesOK as ApiPermissions[];
    this.logPromisesOK = [];
    for (const permission of created) {
      try {
        await this.deletePermissions(permission, !this.usersWithReadBefore.has((permission.user as User).id));
      } catch (error) {
        if (!this.isNotFound(error)) {
          console.error('Error al deshacer la importación:', error);
        }
      }
    }
  }

  private isNotFound(error: any): boolean {
    return !!error && (error.status === 404 || (error.response && error.response.status === 404));
  }

  async delEvaluator(evaluator: Evaluator, batch: boolean = false) {
    try {
      const stations = evaluator.stations;

      for (const station of stations) {
        const permission = await this.apiService.getPermissionForStation(evaluator.user, station);
        if (permission) {
          await this.deletePermissions(permission);
        }
      }

      if (!batch) {
        this.message.success(
          this.translate.instant("EVALUATOR_DELETED", { email: evaluator.user.email })
        );
      }

      this.loadEvaluators();
    } catch (error) {
      this.message.error(this.translate.instant("ERROR_DELETE_EVALUATOR"));
    }
  }

  async addPermission(email: string, stationName: string) {
    let user = await User.first<User>({where: {email}});
    if(!user) {
      return Promise.reject(new Error(this.translate.instant('USER_NOT_FOUND', {username: email})))
    }

    let station = await Station.first<Station>({
        where: {
          ecoe: this.ecoe,
          name: stationName,
        }
      });

    if(!station) {
      return Promise.reject(new Error(this.translate.instant('IMPORTED_STATION_NOT_FOUND', {stationName})));
    }

      return this.apiService.addPermision(user, 'evaluate', station.id, 'stations');
  }

  /**
   * Borra el permiso de la estación (tolerando un 404) y, solo si al usuario
   * ya no le queda ninguna estación en la ECOE, su permiso `read` de la ECOE.
   */
  async deletePermissions(permission: ApiPermissions, deleteRead: boolean = true) {
    try {
      await permission.destroy();
    } catch (error) {
      if (!this.isNotFound(error)) {
        throw error;
      }
    }

    if (!deleteRead) {
      return;
    }

    const user = permission.user as User;
    const remaining = await this.apiService.getStationsByEvaluator(user, this.ecoe);
    if (remaining.length > 0) {
      return;
    }

    const readPermission = await ApiPermissions.first<ApiPermissions>({
      where: {
        idObject: this.ecoe.id,
        object: 'ecoes',
        name: 'read',
        user,
      }});

    if (readPermission) {
      try {
        await readPermission.destroy();
      } catch (error) {
        if (!this.isNotFound(error)) {
          throw error;
        }
      }
    }
  }

  submitFormEvaluator(form: FormGroup) {
    this.shared.doFormDirty(form);

    (async () => {
      if(this.showAddEvaluator) {
        return this.createEvaluator(form.value.email, form.value.stations);
      }
        return this.editPermissions(form.value.stations);
    })().then(() => {
      this.loadEvaluators()
      this.closeModal()
    });
  }

  async createEvaluator(email: string, stations: Station[]) {
    for (const station of stations) {
        await this.addPermission(email, station.name)
    }
  }

  async editPermissions(newStations: Station[]) {
    let user = await User.first<User>({where: {email: this.evaluatorOriginal.user.email}});
    if(!user) {
      return Promise.reject(new Error(this.translate.instant('USER_NOT_FOUND', {username: this.evaluatorOriginal.user.email})))
    }
    const previousStations = await this.apiService.getStationsByEvaluator(user, this.ecoe);

    let difference = previousStations.filter(station => !newStations.includes(station))
      .concat(newStations.filter(station => !previousStations.includes(station)));

    for (const station of difference) {
      let permission = await this.apiService.getPermissionForStation(user, station);
      if(permission) {
        await permission.destroy();
      }  else {
        await this.addPermission(user.email, station.name);
      }
    }
  }

  onBack() {
    this.router.navigate(['/ecoe/' + this.ecoeId + '/admin']).finally();
  }

  clearImportErrors() {
    this.logPromisesERROR = [];
  }
  showModal() {
    this.getUsers().then((users: User[]) => {
      this.listUsers = users;
    });
    this.showAddEvaluator = true;
  }

  showModalDelete() {
    this.showMessageDelete = true;
  }

  showModalEdit(modalEditEvaluator: Evaluator) {
    this.evaluatorOriginal = modalEditEvaluator;
    this.validateForm.controls["stations"].setValue(modalEditEvaluator.stations);

    this.showEditEvaluator = true;
  }

  closeModal() {
    this.shared.cleanForm(this.validateForm);
    this.showAddEvaluator = false;
    this.showEditEvaluator = false;
  }

}
