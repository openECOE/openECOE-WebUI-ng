import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { UserLogged } from '@app/models';
import { AuthenticationService } from '@app/services/authentication/authentication.service';
import { UserService } from '@app/services/user/user.service';
import { ReplaySubject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-usermenu',
  templateUrl: './usermenu.component.html',
  styleUrls: ['./usermenu.component.less']
})
export class UsermenuComponent implements OnInit, OnDestroy {

  userData: UserLogged;
  private destroyed$: ReplaySubject<boolean> = new ReplaySubject(1);

  constructor(
    private userService: UserService, 
    public auth: AuthenticationService,
    private router: Router) {
    this.userService.userDataChange.pipe(takeUntil(this.destroyed$)).subscribe(user => {
      this.userData = user;
    });
  }

  ngOnDestroy() {
    this.destroyed$.next(true);
    this.destroyed$.complete();
  }

  ngOnInit() {
  }

  logout(){
    this.auth.logout();
  }

  goTo(route: string){
    this.router.navigate([route])
  }

}
