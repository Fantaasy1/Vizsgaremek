import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../app/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './Register.html',
  styles: [`
    :host {
      display: block;
    }

    .register-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      box-sizing: border-box;
      background:
        radial-gradient(ellipse 65% 45% at 20% 22%, rgba(255, 255, 255, 0.85), transparent 70%),
        radial-gradient(ellipse 70% 50% at 80% 28%, rgba(224, 242, 254, 0.9), transparent 72%),
        radial-gradient(ellipse 80% 55% at 50% 88%, rgba(186, 230, 253, 0.78), transparent 75%),
        linear-gradient(160deg, #dbeafe 0%, #93c5fd 60%, #bfdbfe 100%);
    }

    .register-form {
      width: 100%;
      max-width: 380px;
      padding: 28px 24px;
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.92);
      box-shadow: 0 14px 36px rgba(30, 64, 175, 0.16);
      display: flex;
      flex-direction: column;
      gap: 14px;
      box-sizing: border-box;
    }

    .register-form h2 {
      margin: 0 0 4px;
      text-align: center;
      color: #0f172a;
    }

    .field-stack {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 0.95rem;
      font-weight: 500;
      color: #1e293b;
    }

    .field input {
      width: 100%;
      box-sizing: border-box;
      padding: 10px 12px;
      border: 1px solid #94a3b8;
      border-radius: 10px;
      background: #ffffff;
      font-size: 1rem;
    }

    .field input:focus {
      outline: 2px solid #38bdf8;
      border-color: #0284c7;
    }

    .submit-btn {
      width: 100%;
      margin-top: 4px;
      padding: 11px 14px;
      border: none;
      border-radius: 10px;
      background: #0284c7;
      color: #ffffff;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
    }

    .submit-btn:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }

    .alert-error {
      padding: 10px 12px;
      border-radius: 10px;
      background: #fee2e2;
      color: #991b1b;
      font-size: 0.9rem;
    }
  `],
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  name = '';
  email = '';
  password = '';

  readonly isSubmitting = signal(false);
  readonly registerError = signal<string | null>(null);

  submit(): void {
    if (this.isSubmitting()) {
      return;
    }

    this.registerError.set(null);

    const trimmedName = this.name.trim();
    const trimmedEmail = this.email.trim();

    if (!trimmedName || !trimmedEmail || this.password.length < 8) {
      this.registerError.set('Tölts ki minden mezőt (a jelszó legalább 8 karakter legyen).');
      return;
    }

    this.isSubmitting.set(true);

    this.auth
      .register({
        email: trimmedEmail,
        password: this.password,
        fullName: trimmedName,
        role: 'buyer',
      })
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.router.navigate(['/auctions']);
        },
        error: (err: unknown) => {
          this.isSubmitting.set(false);
          const status = (err as HttpErrorResponse)?.status;

          if (status === 409) {
            this.registerError.set('Ezzel az e-mail címmel már létezik fiók.');
          } else if (status === 400) {
            this.registerError.set('Érvénytelen regisztrációs adatok.');
          } else {
            this.registerError.set('A regisztráció nem sikerült, próbáld újra.');
          }
        },
      });
  }
}