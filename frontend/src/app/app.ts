import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './auth';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (auth.session(); as s) {
      <header>
        <strong>ByMap moderation</strong>
        <a routerLink="/queue" routerLinkActive="current">Queue</a>
        <a routerLink="/statistics" routerLinkActive="current">Statistics</a>
        @if (s.user.role === 'admin') { <a routerLink="/audit" routerLinkActive="current">Audit log</a> }
        <span>{{ s.user.username }} ({{ s.user.role }})</span>
        <button (click)="auth.logout()">Log out</button>
      </header>
    }
    <router-outlet />
  `,
  styles: `
    header { flex-wrap:wrap; }
    a { color:#fff; }
    .current { font-weight:700; }
  `,
})
export class App { auth = inject(Auth); }
