import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

export interface AuctionItem {
  id: number;
  title: string;
  category: string;
  producer: string;
  imageUrl: string;
  status: 'active' | 'upcoming' | 'closed';
  currentPrice: number;
  bidCount: number;
  targetTime: number;
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

@Component({
  selector: 'app-auctions-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './auctions-catalog.html',
  styleUrl: './auctions-catalog.css',
})
export class AuctionsCatalogComponent {
  private readonly destroyRef = inject(DestroyRef);
  readonly authService = inject(AuthService);

  readonly now = signal(Date.now());

  // Felugró ablak (modal) állapota a Bejelentkezés / Regisztráció gombokhoz
  readonly authModalMode = signal<'login' | 'register' | null>(null);
  readonly authLoading = signal(false);
  readonly authError = signal('');

  authFullName = '';
  authEmail = '';
  authPassword = '';
  authRole: 'buyer' | 'producer' = 'buyer';

  readonly searchQuery = signal('');
  readonly categories: string[] = [
    'Összes',
    'Húskészítmények (Mangalica)',
    'Tejtermékek',
    'Méz & Lekvár',
    'Zöldség/Gyümölcs',
  ];
  readonly selectedCategory = signal('Összes');
  readonly selectedStatus = signal<'active' | 'upcoming' | 'closed'>('active');
  readonly sortBy = signal<'ending_soon' | 'lowest_price' | 'most_bids'>('ending_soon');
  readonly expiringSoonOnly = signal(false);

  readonly auctions = signal<AuctionItem[]>([
    {
      id: 1,
      title: 'Fél mangalica húscsomag (kb. 35-40 kg) – Novemberi vágás',
      category: 'Húskészítmények (Mangalica)',
      producer: 'Kovács Gazdaság – Pécs',
      imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=900&q=80',
      status: 'active',
      currentPrice: 85000,
      bidCount: 12,
      targetTime: Date.now() + 10 * 60 * 1000,
    },
    {
      id: 2,
      title: '6 hónapos érlelt juhsajt és gomolya válogatás (4,5 kg)',
      category: 'Tejtermékek',
      producer: 'Bükk-aljai Sajtműhely – Eger',
      imageUrl: 'https://images.unsplash.com/photo-1452195100486-9cc805987862?auto=format&fit=crop&w=900&q=80',
      status: 'active',
      currentPrice: 24500,
      bidCount: 8,
      targetTime: Date.now() + 6 * HOUR_MS + 41 * 60 * 1000,
    },
    {
      id: 3,
      title: '12 üveges nyers akác-, hársméz és szilvalekvár csomag',
      category: 'Méz & Lekvár',
      producer: 'Méhesvölgy Családi Gazdaság – Gödöllő',
      imageUrl: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=900&q=80',
      status: 'active',
      currentPrice: 19800,
      bidCount: 15,
      targetTime: Date.now() + 1 * DAY_MS + 9 * HOUR_MS + 12 * 60 * 1000,
    },
    {
      id: 4,
      title: 'Téli vermelt bio gyökérzöldség és alma láda (20 kg)',
      category: 'Zöldség/Gyümölcs',
      producer: 'Őrségi Kiskert – Őriszentpéter',
      imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80',
      status: 'active',
      currentPrice: 11200,
      bidCount: 6,
      targetTime: Date.now() + 18 * HOUR_MS + 5 * 60 * 1000,
    },
    {
      id: 5,
      title: 'Prémium érlelt mangalica sonka és füstölt oldalas szett',
      category: 'Húskészítmények (Mangalica)',
      producer: 'Duna-Tisza Közi Húsmanufaktúra – Kecskemét',
      imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80',
      status: 'upcoming',
      currentPrice: 36000,
      bidCount: 0,
      targetTime: Date.now() + 4 * HOUR_MS + 15 * 60 * 1000,
    },
    {
      id: 6,
      title: 'Hársfavirág krémméz és homoktövis-méz válogatás (8 üveg)',
      category: 'Méz & Lekvár',
      producer: 'Zempléni Méhészet – Sárospatak',
      imageUrl: 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=900&q=80',
      status: 'closed',
      currentPrice: 15400,
      bidCount: 19,
      targetTime: Date.now() - 2 * HOUR_MS,
    },
  ]);

  readonly filteredAuctions = computed(() => {
    const currentNow = this.now();
    const query = this.searchQuery().trim().toLowerCase();
    const category = this.selectedCategory();
    const status = this.selectedStatus();
    const sort = this.sortBy();
    const expiringOnly = this.expiringSoonOnly();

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

    return [...filtered].sort((a, b) => {
      if (sort === 'ending_soon') return getRemaining(a) - getRemaining(b);
      if (sort === 'lowest_price') return a.currentPrice - b.currentPrice;
      if (sort === 'most_bids') return b.bidCount - a.bidCount;
      return 0;
    });
  });

  constructor() {
    const intervalId = window.setInterval(() => {
      this.now.set(Date.now());
    }, 1000);

    this.destroyRef.onDestroy(() => window.clearInterval(intervalId));
  }

  getRemainingMs(auction: AuctionItem): number {
    return Math.max(0, auction.targetTime - this.now());
  }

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

  isUrgent(auction: AuctionItem): boolean {
    if (auction.status !== 'active') return false;
    const diffMs = this.getRemainingMs(auction);
    return diffMs > 0 && diffMs <= HOUR_MS;
  }

  openAuthModal(mode: 'login' | 'register'): void {
    this.authModalMode.set(mode);
    this.authError.set('');
  }

  closeAuthModal(): void {
    this.authModalMode.set(null);
    this.authError.set('');
    this.authLoading.set(false);
  }

  submitAuth(): void {
    const mode = this.authModalMode();
    if (!mode) return;

    this.authError.set('');
    this.authLoading.set(true);

    if (mode === 'login') {
      this.authService.login({
        email: this.authEmail,
        password: this.authPassword,
      }).subscribe({
        next: () => {
          this.authPassword = '';
          this.closeAuthModal();
        },
        error: (err) => {
          this.authLoading.set(false);
          this.authError.set(err.error?.message || 'Hibás e-mail cím vagy jelszó.');
        },
      });
    } else {
      this.authService.register({
        fullName: this.authFullName,
        email: this.authEmail,
        password: this.authPassword,
        role: this.authRole,
      }).subscribe({
        next: () => {
          this.authPassword = '';
          this.closeAuthModal();
        },
        error: (err) => {
          this.authLoading.set(false);
          this.authError.set(err.error?.message || 'Sikertelen regisztráció.');
        },
      });
    }
  }

  logout(): void {
    this.authService.logout();
  }

  selectCategory(category: string): void {
    this.selectedCategory.set(category);
  }

  selectStatus(status: 'active' | 'upcoming' | 'closed'): void {
    this.selectedStatus.set(status);
  }

  toggleExpiringSoon(): void {
    const next = !this.expiringSoonOnly();
    this.expiringSoonOnly.set(next);
    if (next) {
      this.selectedStatus.set('active');
      this.sortBy.set('ending_soon');
    }
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedCategory.set('Összes');
    this.selectedStatus.set('active');
    this.sortBy.set('ending_soon');
    this.expiringSoonOnly.set(false);
  }

  formatPrice(price: number): string {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Ft';
  }

  onNewAuction(): void {
    alert('Új aukció létrehozása (Termelői funkció)');
  }

  onAuctionAction(auction: AuctionItem): void {
    alert(`Kiválasztott aukció: ${auction.title} (${this.formatPrice(auction.currentPrice)})`);
  }
}