import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService, LoginRequest } from '../app/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './Login.html',
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
      background:
        radial-gradient(circle at 20% 20%, rgba(147, 197, 253, 0.55), transparent 45%),
        radial-gradient(circle at 80% 30%, rgba(191, 219, 254, 0.65), transparent 50%),
        linear-gradient(160deg, #dbeafe 0%, #eff6ff 55%, #e0f2fe 100%);
      padding: 2rem 1rem;
    }

    .auth-card {
      max-width: 420px;
      margin: 3rem auto;
      padding: 2rem;
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.92);
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.12);
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }

    input {
      padding: 0.7rem 0.85rem;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      font-size: 1rem;
    }

    button {
      padding: 0.8rem 1rem;
      border: 0;
      border-radius: 10px;
      background: #1d4ed8;
      color: #fff;
      font-weight: 600;
      cursor: pointer;
    }

    button:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }

    .error-banner {
      padding: 0.75rem 0.9rem;
      border-radius: 10px;
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #fecaca;
      font-size: 0.95rem;
    }
  `]
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = signal(false);
  errorMessage = signal<string | null>(null);

  onSubmit(): void {
    this.errorMessage.set(null);

    const payload: LoginRequest = {
      email: this.email.trim(),
      password: this.password
    };

    if (!payload.email || !payload.password) {
      this.errorMessage.set('Add meg az e-mail címedet és a jelszavadat.');
      return;
    }

    this.loading.set(true);

    this.authService.login(payload).subscribe({
      next: (response) => {
        this.loading.set(false);

        // Admin felhasználó átirányítása az adminfelületre
        if (response.role === 'admin') {
          this.router.navigate(['/admin']);
        }
        else {
          // A többi felhasználó az aukciókhoz kerül
          this.router.navigate(['/auctions']);
        }
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const httpError = err as HttpErrorResponse;

        if (httpError.status === 401) {
          this.errorMessage.set('Hibás e-mail cím vagy jelszó.');
        } else if (httpError.status === 403) {

          // Felfüggesztett felhasználó üzenete
          this.errorMessage.set('A fiókod fel van függesztve.');

        } else if (httpError.status === 400) {
          this.errorMessage.set('Érvénytelen bejelentkezési adatok.');
        } else {
          this.errorMessage.set('A bejelentkezés jelenleg nem elérhető.');
        }
      }
    });
  }
}