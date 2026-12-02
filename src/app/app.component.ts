import { Component, ElementRef, NgZone, OnInit, ViewChild } from "@angular/core";
import { TranslateService } from "@ngx-translate/core";
import { filter } from "rxjs/operators";
import { NavigationEnd, Router } from "@angular/router";
import { SharedService } from "./services/shared/shared.service";
import { AuthenticationService } from "./services/authentication/authentication.service";
import { UserService } from "./services/user/user.service";
import { Organization } from "./models";
import { ServerStatusService } from "./services/server-status/server-status.service";
import { ActionMessagesService } from "./services/action-messages/action-messages.service";
import { NzMessageRef } from "ng-zorro-antd/message";
import { GlobalErrorHandlerService } from "./services/error-handler.service";
import { VersionService } from "./services/version/version.service";
import { VersionInfo, isStaleBundle, shortCommit, versionsDiffer } from "./services/version/version.utils";

@Component({
  selector: "app-root",
  templateUrl: "./app.component.html",
  styleUrls: ["./app.component.less"],
})
export class AppComponent implements OnInit {

  language: string = "es";
  year: string = "";
  isCollapsed: Boolean = false;

  clientHeight: number;

  webuiVersion: VersionInfo;
  apiVersion: VersionInfo | null = null;
  apiVersionLoaded: boolean = false;
  staleBundle: boolean = false;
  versionsMismatch: boolean = false;
  aboutVisible: boolean = false;
  shortCommit = shortCommit;

  organizationName: string;

  @ViewChild("backTop", { static: true }) backTop: ElementRef;

  constructor(
    private translate: TranslateService,
    public router: Router,
    private sharedService: SharedService,
    public authService: AuthenticationService,
    public userService: UserService,
    private serverStatusService: ServerStatusService,
    private actionMessageService: ActionMessagesService,
    private errorHandlerSvc: GlobalErrorHandlerService,
    private ngZone: NgZone,
    private versionService: VersionService
  ) {
    this.webuiVersion = this.versionService.webui;
    this.initializeTranslate();

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.sharedService.setPageChanged(event.url);
      });
  }

  /**
   * Initializes the browser language.
   */
  initializeTranslate() {
    this.translate.setDefaultLang(this.language);
    let browserLanguage = this.translate.getBrowserLang();
    let isBrowserLangAvailable = this.translate.getLangs().includes(browserLanguage);
    this.translate.use(isBrowserLangAvailable ? browserLanguage  : this.language);
  }

  ngOnInit() {
    this.clientHeight = window.innerHeight;
    this.year = new Date().getFullYear().toString();
    this.checkServerStatus();
    this.handleErrors();
    this.loadVersions();
  }

  loadVersions(): void {
    this.versionService.getServed().subscribe((served) => {
      this.staleBundle = isStaleBundle(this.webuiVersion, served);
    });
    this.versionService.getApi().subscribe((api) => {
      this.apiVersion = api;
      this.apiVersionLoaded = true;
      this.versionsMismatch = versionsDiffer(this.webuiVersion, api);
    });
  }

  get hasVersionWarning(): boolean {
    return this.staleBundle || this.versionsMismatch;
  }

  get apiUnknown(): boolean {
    return this.apiVersionLoaded && !this.apiVersion;
  }

  openAbout(): void {
    this.aboutVisible = true;
  }

  closeAbout(): void {
    this.aboutVisible = false;
  }

  aboutText(): string {
    const w = this.webuiVersion;
    const a = this.apiVersion;
    const lines = [
      `WebUI: ${w.version} (${w.commit}) compilada ${w.buildDate}`,
      a ? `API: ${a.version} (${a.commit}) compilada ${a.buildDate}` : this.translate.instant("VERSION_API_UNKNOWN"),
    ];
    if (this.staleBundle) { lines.push(this.translate.instant("VERSION_STALE_CACHE")); }
    if (this.versionsMismatch) { lines.push(this.translate.instant("VERSION_MISMATCH")); }
    return lines.join("\n");
  }

  copyAbout(): void {
    const text = this.aboutText();
    const done = () => this.actionMessageService.createSuccessMsg(this.translate.instant("VERSION_COPIED"));
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, () => this.fallbackCopy(text, done));
    } else {
      this.fallbackCopy(text, done);
    }
  }

  private fallbackCopy(text: string, done: () => void): void {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      if (document.execCommand("copy")) { done(); }
    } finally {
      document.body.removeChild(ta);
    }
  }

  handleErrors() {
    // Captura errores en promesas no manejadas
    window.addEventListener("unhandledrejection", (event) => {
      const error = event.reason || new Error("Error en promesa no manejada");
      this.ngZone.run(() => this.errorHandlerSvc.handleError(error));
    });

    // Captura errores no manejados en eventos globales
    window.addEventListener("error", (event) => {
      const error = event.error || event.message || new Error("Error en evento global");
      this.ngZone.run(() =>this.errorHandlerSvc.handleError(error));
    });
  }

  toCollapse(event) {
    this.isCollapsed = false;
  }

  isLoggedIn(): boolean {
    return this.authService.userLogged ? true : false;
  }


  checkServerStatus(): void {
    let previousStatus = true;
    let errorMessageRef: NzMessageRef;

    this.serverStatusService.isAvailable
    .subscribe( (status: boolean) => {
        if(!status && previousStatus) {
          errorMessageRef = this.actionMessageService.createErrorMsg(this.translate.instant("LOST_BACKEND_CONNECTION"), { nzDuration: 0});
        }

        if(status && !previousStatus) {
          this.actionMessageService.removeMessage(errorMessageRef.messageId);
          this.actionMessageService.createSuccessMsg(this.translate.instant("RECOVERED_BACKEND_CONNECTION"));
        }

        previousStatus = status;

      }
    );
  }
}
