import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteHeader } from './layout/site-header/site-header';

/**
 * 客戶前台外殼：header（照抄正式官網，見 SiteHeader）+ 頁面 + footer。
 * 見 docs/design/frontend-customer.md §外殼／視覺。
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SiteHeader],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
