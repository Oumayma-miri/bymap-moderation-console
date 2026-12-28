import { Routes } from '@angular/router';
import { authGuard } from './auth';
import { Login } from './login';
import { Queue } from './queue';
import { Statistics } from './statistics';
import { Audit } from './audit';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'queue', component: Queue, canActivate: [authGuard] },
  { path: 'statistics', component: Statistics, canActivate: [authGuard] },
  { path: 'audit', component: Audit, canActivate: [authGuard], data: { roles: ['admin'] } },
  { path: '**', redirectTo: 'queue' },
];
