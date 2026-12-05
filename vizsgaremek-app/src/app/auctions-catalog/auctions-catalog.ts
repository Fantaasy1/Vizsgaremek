import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

export interface AuctionItem {
  id: number;
  title: string;
  category: string;
  producer: string;
  imageUrl: string;
  status: 'active' | 'upcoming' | 'closed';
  currentPrice: number;
  bidCount: number;
  hoursLeft: number;
  countdownText: string;
}

@Component({
  selector: 'app-auctions-catalog',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
 templateUrl: './auctions-catalog.html',
styleUrl: './auctions-catalog.css',
})
export class AuctionsCatalogComponent {
  // Bejelentkezési állapot (teszteléshez a fejléc gombjaival váltható)
  isAuthenticated = false;
  userRole: 'buyer' | 'producer' = 'producer';
  userInitials = 'KG';

  // Szűrők és keresés
  searchQuery = '';
  categories: string[] = [
    'Összes',
    'Húskészítmények (Mangalica)',
    'Tejtermékek',
    'Méz & Lekvár',
    'Zöldség/Gyümölcs',
  ];
  selectedCategory = 'Összes';
  selectedStatus: 'active' | 'upcoming' | 'closed' = 'active';
  sortBy: 'ending_soon' | 'lowest_price' | 'most_bids' = 'ending_soon';
  expiringSoonOnly = false;

  // Minta aukciók
  auctions: AuctionItem[] = [
    {
      id: 1,
      title: 'Fél mangalica húscsomag (kb. 35-40 kg) – Novemberi vágás',
      category: 'Húskészítmények (Mangalica)',
      producer: 'Kovács Gazdaság – Pécs',
      imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=900&q=80',
      status: 'active',
      currentPrice: 85000,
      bidCount: 12,
      hoursLeft: 62,
      countdownText: '02 nap 14 óra 22 perc',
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
      hoursLeft: 7,
      countdownText: '00 nap 06 óra 41 perc',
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
      hoursLeft: 33,
      countdownText: '01 nap 09 óra 12 perc',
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
      hoursLeft: 18,
      countdownText: '00 nap 18 óra 05 perc',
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
      hoursLeft: 76,
      countdownText: 'Indul: 00 nap 04 óra 15 perc',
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
      hoursLeft: 0,
      countdownText: 'Aukció lezárult',
    },
  ];

  get filteredAuctions(): AuctionItem[] {
    const query = this.searchQuery.trim().toLowerCase();

    const filtered = this.auctions.filter((item) => {
      if (item.status !== this.selectedStatus) return false;
      if (this.selectedCategory !== 'Összes' && item.category !== this.selectedCategory) return false;
      if (this.expiringSoonOnly && item.hoursLeft > 24) return false;
      if (query && !`${item.title} ${item.producer} ${item.category}`.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (this.sortBy === 'ending_soon') return a.hoursLeft - b.hoursLeft;
      if (this.sortBy === 'lowest_price') return a.currentPrice - b.currentPrice;
      if (this.sortBy === 'most_bids') return b.bidCount - a.bidCount;
      return 0;
    });
  }

  loginAs(role: 'buyer' | 'producer'): void {
    this.isAuthenticated = true;
    this.userRole = role;
    this.userInitials = role === 'producer' ? 'KG' : 'NE';
  }

  logout(): void {
    this.isAuthenticated = false;
  }

  selectCategory(category: string): void {
    this.selectedCategory = category;
  }

  selectStatus(status: 'active' | 'upcoming' | 'closed'): void {
    this.selectedStatus = status;
  }

  toggleExpiringSoon(): void {
    this.expiringSoonOnly = !this.expiringSoonOnly;
    if (this.expiringSoonOnly) {
      this.selectedStatus = 'active';
      this.sortBy = 'ending_soon';
    }
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.selectedCategory = 'Összes';
    this.selectedStatus = 'active';
    this.sortBy = 'ending_soon';
    this.expiringSoonOnly = false;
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