//redirecciona al usuario loggeado
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  usuario: string = '';
  contrasena: string = '';
  errorMensaje: string = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  onLogin() {
    this.errorMensaje = '';

    this.authService.login(this.usuario, this.contrasena).subscribe({
      next: (res) => {
        // 1. IMPORTANTE: Revisa tu consola para ver la forma real del objeto 'res'
        console.log('Respuesta completa del servidor:', res);

        // Si tu backend devuelve la fila directamente, usa los nombres del SQL
        const rolRecibido = res.Rol || (res.usuario ? res.usuario.Rol : null);

        if (!rolRecibido) {
          this.errorMensaje = 'No se pudo determinar el rol del usuario';
          return;
        }

        switch (rolRecibido) {
          case 'Administrador':
            this.router.navigate(['/admin']);
            break;
          case 'Bodeguero':
            this.router.navigate(['/bodega']);
            break;
          case 'Cajero':
            this.router.navigate(['/caja']);
            break;
          default:
            console.warn('Rol no reconocido:', rolRecibido);
            this.router.navigate(['/']);
            break;
        }
      },
      error: (err) => {
        this.errorMensaje = 'Usuario o contraseña incorrectos';
        console.error(err);
      }
    });
  }
}
