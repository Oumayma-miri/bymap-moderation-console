import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from './auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <form class="login" (ngSubmit)="submit()">
      <h1>Sign in to ByMap moderation</h1>
      <label>Email <input type="email" name="email" [(ngModel)]="email" required autocomplete="username"></label>
      <label>Password <input type="password" name="password" [(ngModel)]="password" required autocomplete="current-password"></label>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      <button class="primary" [disabled]="busy() || !email || !password">{{ busy() ? 'Signing in…' : 'Sign in' }}</button>
    </form>
  `,
})
export class Login {
  private auth = inject(Auth);
  private router = inject(Router);
  email = '';
  password = '';
  busy = signal(false);
  error = signal('');

  submit() {
    this.busy.set(true);
    this.error.set('');
    this.auth.login(this.email, this.password).subscribe({
      // Both roles start on the queue; admin-only items depend on the role
      next: () => this.router.navigate(['/queue']),
      error: e => {
        this.error.set(e.status === 401 ? 'Wrong email or password.' : 'Cannot reach the server. Try again.');
        this.busy.set(false);
      },
    });
  }
}
