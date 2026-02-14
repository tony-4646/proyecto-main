import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isLoggedIn()) {
    router.navigate(['/login']);
    return false;
  }

  const user = authService.getUserData();
  const rolEsperado = route.data?.['expectedRole'];

  if (rolEsperado && user.Rol !== rolEsperado) {
    alert('Acceso denegado: No tienes permisos para esta sección.');
    router.navigate(['/login']); 
    return false;
  }

  return true;
};