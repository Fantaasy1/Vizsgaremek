import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

// Felhasználók adatainak meghatározása
interface User {
  id: number;
  fullName: string;
  email: string;
  role: string;
  isSuspended: boolean;
}

// Aukciók adatainak meghatározása
interface Auction {
  id: number;
  title: string;
  producerName: string;
  status: string;
  description: string;
  category: string;
  imageUrl: string;
  startingPrice: number;
  currentPrice: number;
  bidCount: number;
  startTime: string;
  endTime: string;
}

// Kategóriák adatainak meghatározása
interface Category {
  id: number;
  name: string;
  description: string | null;
}

// Az admin komponens beállításai
@Component({
  selector: 'app-admin',
  imports: [FormsModule],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin implements OnInit {

  // Backenddel való kommunikáció
  private http = inject(HttpClient);

  // Képernyő frissítése
  private cdr = inject(ChangeDetectorRef);

  // Backend elérési útvonala
  private apiUrl = 'http://localhost:5063/api/admin';

  // Ideiglenes tesztelési mód
  // true = tesztadatok
  // false = backendből érkező adatok
  private testMode = true;

  // Aktuálisan kiválasztott menüpont
  activeTab: string = 'users';

  // Felhasználók listája
  users: User[] = [];

  // Aukciók listája
  auctions: Auction[] = [];

  // Kategóriák listája
  categories: Category[] = [];

  // Az új kategória neve
  newCategoryName: string = '';

  // A megtekintésre kiválasztott aukció azonosítója
  selectedId: number | null = null;

  // A törlés alatt álló aukció azonosítója
  deletingId: number | null = null;

  // Aukciókkal kapcsolatos hibaüzenet
  auctionError: string = '';

  // Aukciók betöltésének állapota
  loadingAuctions: boolean = false;

  // Az oldal megnyitásakor betöltjük az adatokat
  ngOnInit(): void {
    this.loadUsers();
    this.loadAuctions();
    this.loadCategories();
  }

  // Menüpontok közötti váltás
  changeTab(tab: string): void {
    this.activeTab = tab;

    // Fülváltáskor bezárjuk a megnyitott részleteket
    this.selectedId = null;
  }

  // ---------------- FELHASZNÁLÓK KEZELÉSE ----------------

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

  // Szerepkör módosítása
  changeRole(user: User, newRole: string): void {

    // Módosítás tesztelési módban
    if (this.testMode) {
      user.role = newRole;
      return;
    }

    // Új szerepkör elküldése a backendnek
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

    // Az állapot ellenkezőjének meghatározása
    const newStatus = !user.isSuspended;

    // Tesztelési mód
    if (this.testMode) {
      user.isSuspended = newStatus;
      return;
    }

    // Állapot elküldése a backendnek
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

      error: () => {
        alert('Nem sikerült módosítani az állapotot.');
      }

    });
  }

  //AUKCIÓK KEZELÉSE
  loadAuctions(): void {

    // Ideiglenes tesztadatok
    if (this.testMode) {

      // Aktuális idő milliszekundumban
      const now = Date.now();

      // Egy óra milliszekundumban
      const hour = 3600000;

      this.auctions = [
        {
          id: 1,
          title: 'Hársméz',
          producerName: 'Minta Méhészet',
          status: 'Aktív',
          description: '12 üveg, egyenként 1 kg hársméz.',
          category: 'Méz',
          imageUrl: 'Images/HarsfaMez.jpeg',
          startingPrice: 10000,
          currentPrice: 10500,
          bidCount: 2,
          startTime: new Date(now - hour).toISOString(),
          endTime: new Date(now + 12 * hour).toISOString()
        },
        {
          id: 2,
          title: 'Gomolyaválogatás',
          producerName: 'Minta Sajtműhely',
          status: 'Lezárt',
          description: 'Háromféle gomolya egy csomagban.',
          category: 'Tejtermékek',
          imageUrl: '',
          startingPrice: 8000,
          currentPrice: 9000,
          bidCount: 4,
          startTime: new Date(now - 24 * hour).toISOString(),
          endTime: new Date(now - hour).toISOString()
        }
      ];

      return;
    }

    // Betöltés megkezdése
    this.loadingAuctions = true;
    this.auctionError = '';

    // Aukciók lekérése a backendből
    this.http.get<Auction[]>(
      this.apiUrl + '/auctions'
    ).subscribe({

      // Sikeres lekérés
      next: (data) => {
        this.auctions = data;
        this.loadingAuctions = false;
        this.cdr.markForCheck();
      },

      // Sikertelen lekérés
      error: () => {
        this.auctionError =
          'Nem sikerült betölteni az aukciókat.';

        this.loadingAuctions = false;
        this.cdr.markForCheck();
      }

    });
  }

  // Aukció részleteinek megjelenítése
  showDetails(id: number): void {

    // Ha már nyitva van, akkor bezárjuk
    if (this.selectedId === id) {
      this.selectedId = null;
    }
    else {
      // A kiválasztott aukció megnyitása
      this.selectedId = id;
    }
  }

  // Dátum megjelenítése magyar formátumban
  formatDate(value: string): string {

    // Az adatbázisból UTC időpont érkezik
    const utc = /Z$|[+-]\\d\\d:\\d\\d$/i.test(value)
      ? value : value + 'Z';

    return new Date(utc).toLocaleString('hu-HU');
  }

  // Aukció törlése
  deleteAuction(auction: Auction): void {

    // Megakadályozzuk a többszörös törlést
    if (this.deletingId !== null) {
      return;
    }

    // Megerősítést kérünk a törlés előtt
    const answer = confirm(
      'Biztosan törlöd ezt az aukciót? ' + auction.title
    );

    // Ha a Mégse gombra kattintottunk, kilépünk
    if (!answer) {
      return;
    }

    this.auctionError = '';

    // Tesztmódban csak a listából törlünk
    if (this.testMode) {
      this.removeFromList(auction.id);
      return;
    }

    // A törlés alatt álló aukció eltárolása
    this.deletingId = auction.id;

    // Törlési kérés elküldése a backendnek
    this.http.delete(
      this.apiUrl + '/auctions/' + auction.id
    ).subscribe({

      // Sikeres törlés esetén frissítjük a listát
      next: () => {
        this.removeFromList(auction.id);
      },

      // Sikertelen törlés esetén hibaüzenet
      error: () => {
        this.deletingId = null;
        this.auctionError =
          'Nem sikerült törölni az aukciót.';

        this.cdr.markForCheck();
      }

    });
  }

  // A törölt aukció eltávolítása a listából
  private removeFromList(id: number): void {

    // Csak azokat az aukciókat tartjuk meg, amelyeknek az azonosítója eltér a törölt elemétől
    this.auctions = this.auctions.filter(a => a.id !== id);

    // Ha a törölt aukció volt megnyitva, bezárjuk
    if (this.selectedId === id) {
      this.selectedId = null;
    }

    this.deletingId = null;

    // Képernyő frissítése
    this.cdr.markForCheck();
  }

  // ---------------- KATEGÓRIÁK KEZELÉSE ----------------

  // Kategóriák betöltése
  loadCategories(): void {

    // Ideiglenes tesztadatok
    if (this.testMode) {

      this.categories = [
        {
          id: 1,
          name: 'Húskészítmények',
          description: null
        },
        {
          id: 2,
          name: 'Tejtermékek',
          description: null
        },
        {
          id: 3,
          name: 'Méz',
          description: null
        },
        {
          id: 4,
          name: 'Pálinka',
          description: null
        }
      ];

      return;
    }

    // Kategóriák lekérése a backendből
    this.http.get<Category[]>(
      this.apiUrl + '/categories'
    ).subscribe({

      // A kapott kategóriák eltárolása
      next: (data) => {
        this.categories = data;
        this.cdr.markForCheck();
      },

      // Sikertelen lekérés esetén hibaüzenet
      error: () => {
        alert('Nem sikerült betölteni a kategóriákat.');
      }

    });
  }

  // Új kategória hozzáadása
  addCategory(): void {

    // Kategória hozzáadása tesztelési módban
    if (this.testMode) {

      // Új kategória hozzáadása a lista végéhez
      this.categories.push({
        id: this.categories.length + 1,
        name: this.newCategoryName,
        description: null
      });

      // A beviteli mező kiürítése
      this.newCategoryName = '';

      return;
    }

    // Az új kategória nevének elküldése a backendnek
    this.http.post<Category>(
      this.apiUrl + '/categories',
      JSON.stringify(this.newCategoryName),
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    ).subscribe({

      // Mentés után megkapjuk az új kategóriát
      next: (data) => {

        // Hozzáadjuk a listához az adatbázisba mentett kategóriát
        this.categories.push(data);

        // A beviteli mező kiürítése
        this.newCategoryName = '';

        // Képernyő frissítése
        this.cdr.markForCheck();
      },

      // Sikertelen mentés esetén hibaüzenet
      error: () => {
        alert('Nem sikerült hozzáadni a kategóriát.');
      }

    });
  }

}