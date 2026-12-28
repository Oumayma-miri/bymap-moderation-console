import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Auth } from './auth';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    @if (auth.session(); as s) {
      <header>
        <strong>ByMap moderation</strong>
        <span>{{ s.user.username }} ({{ s.user.role }})</span>
        <button (click)="auth.logout()">Log out</button>
      </header>
    }
    <router-outlet />
  `,
})
export class App { auth = inject(Auth); }
