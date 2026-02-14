import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Usuarios } from '../../pages/usuarios/usuarios'; // Importamos tu componente de usuarios
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, Usuarios], // Importante incluir Usuarios aquí
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin {
  seccionActual: string = 'usuarios'; // Controla qué ver en el panel principal
  usuarioLogueado: any = null;

  constructor(private authService: AuthService, private router: Router) {
    this.usuarioLogueado = this.authService.getUserData();
  }

  cambiarSeccion(seccion: string) {
    this.seccionActual = seccion;
  }

  logout() {
    this.authService.logout(); // Asegúrate de tener este método en tu service
    this.router.navigate(['/login']);
  }
}