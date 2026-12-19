import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

// Egy aukciós tétel adatmodellje (backend/API DTO-val is könnyen egyeztethető)
export interface AuctionItem {
  id: number;
  title: string;
  category: string;
  producer: string;
  imageUrl: string;
  status: 'active' | 'upcoming' | 'closed';
  startingPrice: number; // Termékenként eltérő kezdő licit (Ft)
  currentPrice: number;  // Aktuális legmagasabb licit (induláskor a startingPrice-szal egyezik)
  bidStep?: number;      // Licitlépésköz (Ft); ha nincs megadva, 100 Ft
  bidCount: number;
  targetTime: number;
}

// Bemeneti típus a createAuctionItem segédfüggvényhez: currentPrice és bidCount opcionális
type AuctionSeedInput = Omit<AuctionItem, 'currentPrice' | 'bidCount'> & {
  currentPrice?: number;
  bidCount?: number;
};

// Időszámításhoz használt konstansok ezredmásodpercben
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// Segédfüggvény: a currentPrice nem fix érték, hanem a startingPrice-ból indul
function createAuctionItem(seed: AuctionSeedInput): AuctionItem {
  return {
    ...seed,
    currentPrice: seed.currentPrice ?? seed.startingPrice,
    bidCount: seed.bidCount ?? 0,
  };
}

@Component({
  selector: 'app-auctions-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './auctions-catalog.html',
  styleUrl: './auctions-catalog.css',
})
export class AuctionsCatalogComponent {
  // Komponens megsemmisülésekor a futó időzítők takarításához
  private readonly destroyRef = inject(DestroyRef);

  // Másodpercenként frissülő aktuális időbélyeg a visszaszámlálóhoz
  readonly now = signal(Date.now());

  // Egyszerű mock bejelentkezési és szerepkör állapot
  isAuthenticated = false;
  userRole: 'buyer' | 'producer' = 'producer';
  userInitials = 'KG';

  // Szűrési és rendezési állapotok (Angular signals)
  readonly searchQuery = signal('');
  readonly categories: string[] = [
    'Összes',
    'Húskészítmények',
    'Tejtermékek',
    'Méz',
    'Pálinka',
  ];
  readonly selectedCategory = signal('Összes');
  readonly selectedStatus = signal<'active' | 'upcoming' | 'closed'>('active');
  readonly sortBy = signal<'ending_soon' | 'lowest_price' | 'most_bids'>('ending_soon');
  readonly expiringSoonOnly = signal(false);

  // Alapértelmezett licitlépésköz (100 Ft)
  readonly defaultBidStep = 100;

  // Aukciós tételek listája: a currentPrice automatikusan a startingPrice-ról indul
  readonly auctions = signal<AuctionItem[]>([
    createAuctionItem({
      id: 1,
      title: 'Fél mangalica húscsomag (kb. 35-40 kg) – Novemberi vágás',
      category: 'Húskészítmények (Mangalica)',
      producer: 'Kovács Gazdaság – Pécs',
      imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=900&q=80',
      status: 'active',
      startingPrice: 70000,
      bidStep: 100,
      targetTime: Date.now() + 10 * 60 * 1000,
    }),
    createAuctionItem({
      id: 2,
      title: '6 hónapos érlelt juhsajt és gomolya válogatás (4,5 kg)',
      category: 'Tejtermékek',
      producer: 'Bükk-aljai Sajtműhely – Eger',
      imageUrl: 'https://images.unsplash.com/photo-1452195100486-9cc805987862?auto=format&fit=crop&w=900&q=80',
      status: 'active',
      startingPrice: 35000,
      bidStep: 100,
      targetTime: Date.now() + 6 * HOUR_MS + 41 * 60 * 1000,
    }),
    createAuctionItem({
      id: 3,
      title: '12 üveges Hársméz 1000g/db',
      category: 'Méz',
      producer: 'Méhesvölgy Családi Gazdaság – Gödöllő',
      imageUrl: 'Images/HarsfaMez.jpeg',
      status: 'active',
      startingPrice: 2500,
      bidStep: 100,
      targetTime: Date.now() + 1 * DAY_MS + 9 * HOUR_MS + 12 * 60 * 1000,
    }),
    createAuctionItem({
      id: 4,
      title: 'Hazai Pálinka /liter',
      category: 'Hazai Pálinka Válogatás',
      producer: 'Kis- és Nagy Főzde – Budapest',
      imageUrl: 'Images/HaziPalinka.jpeg',
      status: 'active',
      startingPrice: 12000,
      bidStep: 100,
      targetTime: Date.now() + 18 * HOUR_MS + 5 * 60 * 1000,
    }),
  ]);

  // Szűrt és rendezett aukciós lista, amely automatikusan frissül a signalok változásakor
  readonly filteredAuctions = computed(() => {
    const currentNow = this.now();
    const query = this.searchQuery().trim().toLowerCase();
    const category = this.selectedCategory();
    const status = this.selectedStatus();
    const sort = this.sortBy();
    const expiringOnly = this.expiringSoonOnly();

    // Hátralévő idő kiszámítása (0 alá nem mehet)
    const getRemaining = (item: AuctionItem) => Math.max(0, item.targetTime - currentNow);

    const filtered = this.auctions().filter((item) => {
      if (item.status !== status) return false;
      if (category !== 'Összes' && item.category !== category) return false;
      if (expiringOnly && getRemaining(item) > 24 * HOUR_MS) return false;
      if (query && !`${item.title} ${item.producer} ${item.category}`.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });

    // Eredeti tömb másolatán rendezünk a kiválasztott szempont szerint
    return [...filtered].sort((a, b) => {
      if (sort === 'ending_soon') return getRemaining(a) - getRemaining(b);
      if (sort === 'lowest_price') return a.currentPrice - b.currentPrice;
      if (sort === 'most_bids') return b.bidCount - a.bidCount;
      return 0;
    });
  });

  constructor() {
    // 1 másodperces intervallum a visszaszámláló frissítéséhez
    const intervalId = window.setInterval(() => {
      this.now.set(Date.now());
    }, 1000);

    // Intervallum leállítása, ha a komponens elhagyásra kerül
    this.destroyRef.onDestroy(() => window.clearInterval(intervalId));
  }

  // Kiszámolja, mennyi idő van még hátra az aukció célidőpontjáig
  getRemainingMs(auction: AuctionItem): number {
    return Math.max(0, auction.targetTime - this.now());
  }

  // Emberileg olvasható visszaszámláló szöveget készít (nap, óra, perc, mp)
  getCountdownText(auction: AuctionItem): string {
    if (auction.status === 'closed') {
      return 'Aukció lezárult';
    }

    const diffMs = this.getRemainingMs(auction);

    if (diffMs <= 0) {
      return auction.status === 'upcoming' ? 'Hamarosan indul' : 'Aukció lezárult';
    }

    const totalSeconds = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const dd = String(days).padStart(2, '0');
    const hh = String(hours).padStart(2, '0');
    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');

    const timePart = `${dd} nap ${hh} óra ${mm} perc ${ss} mp`;
    return auction.status === 'upcoming' ? `Indul: ${timePart}` : timePart;
  }

  // Akkor igaz, ha aktív aukciónál 1 órán belül lejár a határidő
  isUrgent(auction: AuctionItem): boolean {
    if (auction.status !== 'active') return false;
    const diffMs = this.getRemainingMs(auction);
    return diffMs > 0 && diffMs <= HOUR_MS;
  }

  // Kiszámolja a következő érvényes licitösszeget (kezdő licit és aktuális ár közül a nagyobb + lépésköz)
  getNextBid(auction: AuctionItem): number {
    const step = auction.bidStep ?? this.defaultBidStep;
    const basePrice = Math.max(auction.currentPrice, auction.startingPrice);
    return basePrice + step;
  }

  // Új licit leadása egy aktív aukcióra (emeli a currentPrice-t és a licitek számát)
  placeBid(auctionId: number): void {
    this.auctions.update((items) =>
      items.map((item) => {
        if (item.id !== auctionId || item.status !== 'active') {
          return item;
        }

        return {
          ...item,
          currentPrice: this.getNextBid(item),
          bidCount: item.bidCount + 1,
        };
      })
    );
  }

  // Mock bejelentkezés adott szerepkörrel
  loginAs(role: 'buyer' | 'producer'): void {
    this.isAuthenticated = true;
    this.userRole = role;
    this.userInitials = role === 'producer' ? 'KG' : 'NE';
  }

  // Kijelentkezés
  logout(): void {
    this.isAuthenticated = false;
  }

  // Kategória szűrő beállítása
  selectCategory(category: string): void {
    this.selectedCategory.set(category);
  }

  // Státusz szűrő beállítása
  selectStatus(status: 'active' | 'upcoming' | 'closed'): void {
    this.selectedStatus.set(status);
  }

  // "Hamarosan lejáró" szűrő kapcsolása (automatikusan aktív + lejáró rendezésre vált)
  toggleExpiringSoon(): void {
    const next = !this.expiringSoonOnly();
    this.expiringSoonOnly.set(next);
    if (next) {
      this.selectedStatus.set('active');
      this.sortBy.set('ending_soon');
    }
  }

  // Minden szűrő és rendezés visszaállítása alaphelyzetbe
  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedCategory.set('Összes');
    this.selectedStatus.set('active');
    this.sortBy.set('ending_soon');
    this.expiringSoonOnly.set(false);
  }

  // Ár formázása ezres tagolással (pl. 18 000 Ft)
  formatPrice(price: number): string {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Ft';
  }

  // Új aukció gomb eseménykezelője (később navigáció / modal)
  onNewAuction(): void {
    alert('Új aukció létrehozása (Termelői funkció)');
  }

  // Kártyán lévő műveletgomb eseménykezelője: azonnali licitálás + árfrissítés
  onAuctionAction(auction: AuctionItem): void {
    this.placeBid(auction.id);
  }
}