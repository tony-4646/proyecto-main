import { Component, OnInit } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './services/auth.service';


@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class app implements OnInit {
  menuOpen = false;
  usuarioLogueado: any = null;

  constructor(private authService: AuthService, private router: Router) { }

ngOnInit() {
  this.authService.currentUser$.subscribe(user => {
    this.usuarioLogueado = user;
    console.log('Estado de la sesión actualizado:', user);
  });
}

  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  esAdmin(): boolean {
    return this.usuarioLogueado?.Rol === 'Administrador';
  }

  logout() {
    this.authService.logout();
    this.usuarioLogueado = null;
    this.router.navigate(['/login']);
  }
}
