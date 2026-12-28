import { inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';

export interface User { id: string; username: string; role: 'admin' | 'moderator' }
interface Session { token: string; user: User }

@Injectable({ providedIn: 'root' })
export class Auth {
  private http = inject(HttpClient);
  private router = inject(Router);
  // sessionStorage: survives a refresh, cleared when the tab closes
  readonly session = signal<Session | null>(JSON.parse(sessionStorage.getItem('session') ?? 'null'));

  login(email: string, password: string) {
    return this.http.post<Session>('/api/auth/login', { email, password }).pipe(
      tap(s => { sessionStorage.setItem('session', JSON.stringify(s)); this.session.set(s); })
    );
  }

  logout() {
    sessionStorage.removeItem('session');
    this.session.set(null);
    this.router.navigate(['/login']);
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const token = auth.session()?.token;
  if (!token || !req.url.startsWith('/api/')) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((e: HttpErrorResponse) => {
      if (e.status === 401) auth.logout();
      return throwError(() => e);
    })
  );
};

// UI convenience only: the API is what actually enforces permissions
export const authGuard: CanActivateFn = route => {
  const user = inject(Auth).session()?.user;
  const router = inject(Router);
  if (!user) return router.parseUrl('/login');
  const roles = route.data['roles'] as string[] | undefined;
  return !roles || roles.includes(user.role) ? true : router.parseUrl('/queue');
};
