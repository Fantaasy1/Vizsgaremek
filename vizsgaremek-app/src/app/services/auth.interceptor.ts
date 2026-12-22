import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { AuthService } from './auth.service';

// JWT token hozzáadása a kérésekhez
export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const authService = inject(AuthService);

  // Token lekérése
  const token = authService.getToken();

  // Token hozzáadása a backendnek küldött kéréshez
  if (token && req.url.startsWith('http://localhost:5063/api/')) {

    const newRequest = req.clone({
      setHeaders: {
        Authorization: 'Bearer ' + token
      }
    });

    return next(newRequest);
  }

  return next(req);
};