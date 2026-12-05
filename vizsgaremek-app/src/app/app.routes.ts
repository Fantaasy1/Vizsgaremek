import { Routes } from '@angular/router';
import { AuctionsCatalogComponent } from './auctions-catalog/auctions-catalog';

export const routes: Routes = [
  { path: '', redirectTo: 'auctions', pathMatch: 'full' },
  { path: 'auctions', component: AuctionsCatalogComponent },
];