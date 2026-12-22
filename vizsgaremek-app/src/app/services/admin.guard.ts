import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of } from 'rxjs';
import { AuthService } from './auth.service';

// Adminfelület elérésének ellenőrzése
export const adminGuard: CanActivateFn = () => {

  const authService = inject(AuthService);
  const router = inject(Router);
  const http = inject(HttpClient);

  // Ha nincs bejelentkezve, a bejelentkezési oldalra kerül
  if (!authService.getToken()) {
    return router.createUrlTree(['/login']);
  }

  // Ha nem admin, visszakerül az aukciókhoz
  if (!authService.isAdmin()) {
    return router.createUrlTree(['/auctions']);
  }

  // A backend is ellenőrzi az admin jogosultságot
  return http.get('http://localhost:5063/api/admin/categories').pipe(

    // Sikeres ellenőrzés esetén megnyithatja az adminoldalt
    map(() => true),

    // Lejárt vagy érvénytelen token esetén kijelentkeztetjük
    catchError((error) => {

      if (error.status === 401) {
        authService.logout();
        return of(router.createUrlTree(['/login']));
      }

      // Sikertelen ellenőrzés esetén visszakerül az aukciókhoz
      return of(router.createUrlTree(['/auctions']));
    })

  );
};