import { Routes } from '@angular/router';
import { AuctionsCatalogComponent } from './auctions-catalog/auctions-catalog';
import { RegisterComponent } from '../Register/Register';

export const routes: Routes = [
  { path: '', redirectTo: 'auctions', pathMatch: 'full' },
  { path: 'auctions', component: AuctionsCatalogComponent },
  { path: 'register', component: RegisterComponent },
];