import { Component, DestroyRef, OnInit, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../services/auth.service';

export interface AuctionItem {
  id: number;
  title: string;
  description: string;
  category: string;
  producer: string;
  imageUrl: string;
  status: 'active' | 'upcoming' | 'closed';
  startingPrice: number;
  currentPrice: number;
  bidStep: number;
  bidCount: number;
  targetTime: number;
}

export interface BidApiDto {
  id: number;
  auctionId: number;
  userId: number;
  bidderName: string;
  amount: number;
  createdAt: string;
}

interface AuctionApiDto {
  id: number;
  title: string;
  description?: string;
  category: string;
  sellerName: string;
  startingPrice: number;
  currentPrice: number;
  minBidIncrement?: number;
  bidCount: number;
  endTime: string;
  imageUrl: string;
}

const HOUR_MS = 60 * 60 * 1000;

@Component({
  selector: 'app-auctions-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './auctions-catalog.html',
  styleUrl: './auctions-catalog.css',
})
export class AuctionsCatalogComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiBaseUrl = 'http://localhost:5063/api';
  private readonly apiUrl = `${this.apiBaseUrl}/auctions`;

  readonly now = signal(Date.now());
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly bidError = signal<string | null>(null);
  readonly submittingAuctionId = signal<number | null>(null);
  readonly bidsByAuction = signal<Record<number, BidApiDto[]>>({});

  get isAuthenticated(): boolean {
    return !!this.authService.currentUser();
  }

  get userRole(): 'buyer' | 'producer' {
    const role = this.authService.currentUser()?.role?.toLowerCase();
    return role === 'producer' ? 'producer' : 'buyer';
  }

  get userInitials(): string {
    const name =
      this.authService.currentUser()?.fullName ||
      this.authService.currentUser()?.email ||
      'KG';
    return (
      name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('') || 'KG'
    );
  }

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

  readonly defaultBidStep = 100;
  readonly auctions = signal<AuctionItem[]>([]);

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
      if (category !== 'Összes' && !item.category.toLowerCase().includes(category.toLowerCase())) {
        return false;
      }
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

    effect(() => {
      this.authService.currentUser();
    });
  }

  ngOnInit(): void {
    this.loadAuctions();
  }

  loadAuctions(): void {
    this.loading.set(true);
    this.error.set(null);

    this.http.get<AuctionApiDto[]>(this.apiUrl).subscribe({
      next: (rows) => {
        const mapped = rows.map((dto) => this.mapDtoToItem(dto));
        this.auctions.set(mapped);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Nem sikerült betölteni az aukciókat a szerverről.');
        this.loading.set(false);
      },
    });
  }

  loadBids(auctionId: number): void {
    this.http.get<BidApiDto[]>(`${this.apiUrl}/${auctionId}/bids`).subscribe({
      next: (bids) => {
        this.bidsByAuction.update((map) => ({ ...map, [auctionId]: bids }));
      },
      error: () => {
        // Demóban ne akassza meg a kártyalistát
      },
    });
  }

  private mapDtoToItem(dto: AuctionApiDto): AuctionItem {
    const nowMs = Date.now();
    const endMs = Date.parse(dto.endTime);
    const validEndMs = Number.isNaN(endMs) ? nowMs + HOUR_MS : endMs;
    const status: AuctionItem['status'] = validEndMs <= nowMs ? 'closed' : 'active';
    const normalizedStep =
      dto.minBidIncrement && dto.minBidIncrement > 0
        ? dto.minBidIncrement
        : this.defaultBidStep;

    const basePrice = Number(dto.startingPrice) || 0;
    const apiCurrent = Number(dto.currentPrice) || 0;

    return {
      id: dto.id,
      title: dto.title,
      description: dto.description ?? '',
      category: dto.category,
      producer: dto.sellerName,
      imageUrl: dto.imageUrl,
      status,
      startingPrice: basePrice,
      currentPrice: apiCurrent > 0 ? apiCurrent : basePrice,
      bidStep: normalizedStep,
      bidCount: dto.bidCount,
      targetTime: validEndMs,
    };
  }

  getBidStep(auction: AuctionItem): number {
    return auction.bidStep > 0 ? auction.bidStep : this.defaultBidStep;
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

  getNextBid(auction: AuctionItem): number {
    const step = this.getBidStep(auction);
    const basePrice = Math.max(auction.currentPrice, auction.startingPrice);
    return basePrice + step;
  }

  placeBid(auctionId: number): void {
    const auction = this.auctions().find((item) => item.id === auctionId);
    if (!auction || auction.status !== 'active' || this.submittingAuctionId() === auctionId) {
      return;
    }

    const user = this.authService.currentUser();
    const userId = user?.id ?? 1;
    const amount = this.getNextBid(auction);

    this.bidError.set(null);
    this.submittingAuctionId.set(auctionId);

    this.http
      .post<BidApiDto>(`${this.apiUrl}/${auctionId}/bids`, {
        userId,
        amount,
      })
      .subscribe({
        next: (created) => {
          const newPrice = Number(created?.amount) || amount;
          this.auctions.update((items) =>
            items.map((item) => {
              if (item.id !== auctionId) return item;
              return {
                ...item,
                currentPrice: newPrice,
                bidCount: item.bidCount + 1,
              };
            })
          );
          this.loadBids(auctionId);
          this.submittingAuctionId.set(null);
        },
        error: (err) => {
          const serverMessage =
            typeof err?.error === 'string'
              ? err.error
              : err?.error?.message ?? err?.error?.title;
          this.bidError.set(
            serverMessage || 'A licit mentése nem sikerült (ellenőrizd a szervert és az összeget).'
          );
          if (err?.status === 409) {
            this.loadAuctions();
          }
          this.submittingAuctionId.set(null);
        },
      });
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
    this.placeBid(auction.id);
  }
}