import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, BehaviorSubject, tap } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = 'http://localhost:3000/api/usuarios/login';

  private currentUserSubject = new BehaviorSubject<any>(this.getUserFromStorage());
  
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  private getUserFromStorage() {
    const user = localStorage.getItem('user_session');
    return user ? JSON.parse(user) : null;
  }

  login(usuario: string, contrasena: string): Observable<any> {
    return this.http.post<any>(this.apiUrl, { usuario, contrasena }).pipe(
      tap(res => {
        if (res && res.usuario) {
          localStorage.setItem('user_session', JSON.stringify(res.usuario));
          this.currentUserSubject.next(res.usuario);
        }
      })
    );
  }

  getUserData() {
    return this.currentUserSubject.value;
  }

  isLoggedIn(): boolean {
    return !!this.currentUserSubject.value;
  }

  logout() {
    localStorage.removeItem('user_session');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }
}