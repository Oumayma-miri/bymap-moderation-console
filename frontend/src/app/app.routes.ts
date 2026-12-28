import { Routes } from '@angular/router';
import { authGuard } from './auth';
import { Login } from './login';
import { Queue } from './queue';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'queue', component: Queue, canActivate: [authGuard] },
  { path: '**', redirectTo: 'queue' },
];
