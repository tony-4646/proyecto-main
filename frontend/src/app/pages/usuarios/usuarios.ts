import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UsuarioService } from '../../services/usuario.service';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './usuarios.html',
  styleUrls: ['./usuarios.css']
})
export class Usuarios implements OnInit {
  listaUsuarios: any[] = [];
  listaRoles: any[] = [];
  
  usuarioForm = {
    usuid: null,
    usuusuario: '',
    usucontrasena: '',
    rolid: null,
    usuactivo: 1,
    contrasena_confirmacion: '',
    nueva_contrasena: ''
  };

  editando: boolean = false;

  constructor(private usuarioService: UsuarioService) {}

  ngOnInit(): void {
    this.cargarUsuarios();
    this.cargarRoles();
  }

  cargarUsuarios() {
    this.usuarioService.getUsuarios().subscribe({
      next: (res) => this.listaUsuarios = res,
      error: (err) => console.error('Error cargando usuarios', err)
    });
  }

  cargarRoles() {
    this.usuarioService.getRoles().subscribe({
      next: (res) => this.listaRoles = res,
      error: (err) => console.error('Error cargando roles', err)
    });
  }

  guardarUsuario() {
    if (this.editando) {
      const datosUpdate = {
        contrasena_confirmacion: this.usuarioForm.contrasena_confirmacion,
        nuevo_usuario: this.usuarioForm.usuusuario,
        nueva_contrasena: this.usuarioForm.nueva_contrasena,
        nuevo_rolid: this.usuarioForm.rolid,
        nuevo_activo: this.usuarioForm.usuactivo
      };

      this.usuarioService.actualizarUsuario(this.usuarioForm.usuid!, datosUpdate).subscribe({
        next: (res) => {
          alert(res.mensaje);
          this.resetForm();
          this.cargarUsuarios();
        },
        error: (err) => alert(err.error.error)
      });
    } else {

      const datosCrear = {
        usuario: this.usuarioForm.usuusuario,
        contrasena: this.usuarioForm.usucontrasena,
        rolid: this.usuarioForm.rolid
      };

      this.usuarioService.crearUsuario(datosCrear).subscribe({
        next: () => {
          alert('Usuario creado');
          this.resetForm();
          this.cargarUsuarios();
        },
        error: (err) => alert(err.error.error)
      });
    }
  }

  prepararEdicion(usuario: any) {
    this.editando = true;
    this.usuarioForm = { ...usuario, contrasena_confirmacion: '', nueva_contrasena: '' };
  }

  eliminar(id: number) {
    if (confirm('¿Desactivar este usuario?')) {
      this.usuarioService.desactivarUsuario(id).subscribe(() => this.cargarUsuarios());
    }
  }

  recuperarPassword(id: number) {
  const llaveMaestra = window.prompt('Ingrese la LLAVE MAESTRA para desencriptar:');

  if (llaveMaestra) {
    this.usuarioService.recuperarClave(id, llaveMaestra).subscribe({
      next: (res) => {
        if (res.mensaje === 'EXITO') {
          alert(`CONTRASEÑA RECUPERADA: ${res.detalle}`);
        }
      },
      error: (err) => {
        alert('Error: ' + (err.error.error || 'Llave maestra incorrecta'));
      }
    });
  }
}

  resetForm() {
    this.editando = false;
    this.usuarioForm = { usuid: null, usuusuario: '', usucontrasena: '', rolid: null, usuactivo: 1, contrasena_confirmacion: '', nueva_contrasena: '' };
  }
}