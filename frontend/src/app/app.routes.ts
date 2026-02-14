import { Routes } from '@angular/router';
import { authGuard } from './auth-guard';
import { Login } from './pages1/login/login';
import { Admin } from './pages1/admin/admin';
import { Caja } from './pages1/caja/caja';
import { Bodega } from './pages1/bodega/bodega';
export const routes: Routes = [
    { path: 'login', component: Login },
    {
        path: 'admin',
        component: Admin,
        canActivate: [authGuard],
        data: { expectedRole: 'Administrador' }
    },
    {
        path: 'caja',
        component: Caja,
        canActivate: [authGuard],
        data: { expectedRole: 'Cajero' }
    },
    {
        path: 'bodega',
        component: Bodega,
        canActivate: [authGuard],
        data: { expectedRole: 'Bodeguero' }
    },
    { path: '', redirectTo: '/login', pathMatch: 'full' }
];


