import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, switchMap } from 'rxjs';

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  role: 'buyer' | 'producer';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;

  // Az admin szerepkör hozzáadva
  role: 'buyer' | 'producer' | 'admin';

  initials: string;

  // A backendtől kapott JWT token
  token: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:5063/api/Auth';
  private storageKey = 'vizsgaremek_user';

  currentUser = signal<UserResponse | null>(this.loadUserFromStorage());

  register(data: RegisterRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.apiUrl}/register`, data).pipe(

      // Sikeres regisztráció után bejelentkeztetjük a felhasználót így ő is megkapja a JWT tokent
      switchMap(() => this.login({
        email: data.email,
        password: data.password
      }))

    );
  }

  login(data: LoginRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.apiUrl}/login`, data).pipe(
      tap(user => this.setSession(user))
    );
  }

  logout(): void {
    localStorage.removeItem(this.storageKey);
    this.currentUser.set(null);
  }

  // A bejelentkezett felhasználó tokenjének lekérése
  getToken(): string | null {
    return this.currentUser()?.token ?? null;
  }

  // Megnézzük, hogy a felhasználó admin-e
  isAdmin(): boolean {
    return this.currentUser()?.role === 'admin';
  }

  private setSession(user: UserResponse): void {
    localStorage.setItem(this.storageKey, JSON.stringify(user));
    this.currentUser.set(user);
  }

  private loadUserFromStorage(): UserResponse | null {
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserResponse;
    } catch {
      return null;
    }
  }
}