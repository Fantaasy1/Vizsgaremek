import { Routes } from '@angular/router';
import { AuctionsCatalogComponent } from './auctions-catalog/auctions-catalog';
import { RegisterComponent } from '../Register/Register';
import { LoginComponent } from '../Login/Login';
import { Admin } from './admin/admin';
import { adminGuard } from './services/admin.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'auctions', pathMatch: 'full' },
  { path: 'auctions', component: AuctionsCatalogComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'login', component: LoginComponent },

  // Csak admin jogosultsággal lehet megnyitni
  { path: 'admin', component: Admin, canActivate: [adminGuard] },
];