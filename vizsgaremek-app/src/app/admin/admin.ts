import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

// A felhasználók adatainak meghatározása
interface User {
  id: number;
  fullName: string;
  email: string;
  role: string;
  isSuspended: boolean;
}

// Az admin komponens beállításai
@Component({
  selector: 'app-admin',
  imports: [FormsModule],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin implements OnInit {

  // A backenddel való kommunikációhoz szükséges
  private http = inject(HttpClient);

  // Képernyő frissítés
  private cdr = inject(ChangeDetectorRef);

  // Az admin backend elérési útvonala
  private apiUrl = 'http://localhost:5063/api/admin';

  // Amíg nincs kész a hitelesítés, tesztadatokat használunk
  // true = tesztadatok
  // false = backendből érkező adatok
  private testMode = true;

  // Az aktuálisan kiválasztott menüpont
  activeTab: string = 'users';

  // A felhasználók tárolása
  users: User[] = [];

  // Az oldal betöltésekor automatikusan lefut
  ngOnInit(): void {
    this.loadUsers();
  }

  // Menüpontok közötti váltás
  changeTab(tab: string): void {
    this.activeTab = tab;
  }

  // Felhasználók betöltése
  loadUsers(): void {

    // Ideiglenes tesztadatok
    if (this.testMode) {

      this.users = [
        {
          id: 1,
          fullName: 'Kovács Béla',
          email: 'bela@example.com',
          role: 'producer',
          isSuspended: false
        },
        {
          id: 2,
          fullName: 'Admin Elek',
          email: 'admin@example.com',
          role: 'admin',
          isSuspended: false
        },
        {
          id: 3,
          fullName: 'Kiss Péter',
          email: 'peter@example.com',
          role: 'buyer',
          isSuspended: true
        }
      ];

      return;
    }

    // Felhasználók lekérése a backendből
    this.http.get<User[]>(this.apiUrl + '/users').subscribe({

      // Sikeres lekérés esetén eltároljuk az adatokat
      next: (data) => {
        this.users = data;
        this.cdr.markForCheck();
      },

      // Sikertelen lekérés esetén hibaüzenetet jelenítünk meg
      error: () => {
        alert('Nem sikerült betölteni a felhasználókat.');
      }

    });

  }

  // A felhasználó szerepkörének módosítása
  changeRole(user: User, newRole: string): void {

    // Teszteléskor csak a helyi adatokat módosítjuk
    if (this.testMode) {
      user.role = newRole;
      return;
    }

    // Az új szerepkör elküldése a backendnek
    this.http.put(
      this.apiUrl + '/users/' + user.id + '/role',
      JSON.stringify(newRole),
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    ).subscribe({

      // Sikeres mentés után frissítjük a szerepkört
      next: () => {
        user.role = newRole;
        this.cdr.markForCheck();
      },

      // Sikertelen mentés esetén újra lekérjük az adatokat
      error: () => {
        alert('Nem sikerült módosítani a szerepkört.');
        this.loadUsers();
      }

    });

  }

  // Felhasználó felfüggesztése vagy aktiválása
  toggleSuspension(user: User): void {

    // Az aktuális állapot ellenkezőjének meghatározása
    const newStatus = !user.isSuspended;

    // Teszteléskor csak a helyi adatokat módosítjuk
    if (this.testMode) {
      user.isSuspended = newStatus;
      return;
    }

    // Az új állapot elküldése a backendnek
    this.http.put(
      this.apiUrl + '/users/' + user.id + '/suspension',
      newStatus,
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    ).subscribe({

      // Sikeres mentés után frissítjük az állapotot
      next: () => {
        user.isSuspended = newStatus;
        this.cdr.markForCheck();
      },

      // Sikertelen mentés esetén hibaüzenetet jelenítünk meg
      error: () => {
        alert('Nem sikerült módosítani a felhasználó állapotát.');
      }

    });

  }

}