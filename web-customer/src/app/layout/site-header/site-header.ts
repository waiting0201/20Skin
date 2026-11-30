import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';

/**
 * 客戶前台 header，照抄正式官網（20Skin-website `SiteHeader.vue` + `base.css` §6/§7/§10）。
 * - 桌機：logo ＋ 雙層下拉主選單（CSS :hover/:focus-within）＋ 右側「立即預約／線上購物」
 * - ≤1024px：漢堡開合下拉抽屜（手風琴子選單）＋ 底下滿版「立即預約」條
 * 官網行為原本由它的 assets/app.js 事件委派處理，這裡改用 signal 重寫。
 * 見 docs/design/frontend-customer.md §外殼／視覺。
 */
@Component({
  selector: 'app-site-header',
  imports: [RouterLink],
  templateUrl: './site-header.html',
  styleUrl: './site-header.css',
})
export class SiteHeader {
  private readonly auth = inject(AuthService);
  readonly isLoggedIn = this.auth.isLoggedIn;

  readonly site = 'https://www.20skin.tw';
  readonly shop = 'https://www.20skinshop.com/';

  /** 行動版抽屜開合 */
  readonly open = signal(false);
  /** 行動版展開中的子選單（手風琴，一次一個） */
  readonly expanded = signal<string | null>(null);

  /**
   * 行銷主選單，照抄正式官網 www.20skin.tw 實際 header（2026-11-30 對齊）。
   * ⚠️ 20Skin-website repo 的 `content/menu.json` 只是快照，正式站以官網後台 MenuItems 為準；
   *    那邊改了這裡不會跟著變，需手動同步（直接看正式站 HTML）。
   */
  readonly nav: NavItem[] = [
    {
      label: '品牌理念',
      href: '/about/',
      children: [
        { label: '品牌理念', href: '/about/' },
        { label: '新中式美學', href: '/about/new-chinese-aesthetics/' },
        { label: '彩妝式輕醫美', href: '/about/makeup-style/' },
      ],
    },
    {
      label: '肌膚困擾',
      href: '/concerns/',
      children: [
        { label: '痘痘・粉刺', href: '/concerns/acne/' },
        { label: '敏感肌', href: '/concerns/sensitive-skin/' },
        { label: '斑點・色素沉澱', href: '/concerns/pigmentation/' },
        { label: '抗老・緊緻', href: '/concerns/anti-aging/' },
        { label: '生髮・落髮', href: '/concerns/hair-loss/' },
        { label: '除毛', href: '/concerns/hair-removal/' },
        { label: '多汗・狐臭', href: '/concerns/hyperhidrosis/' },
        { label: '一般皮膚疾病', href: '/concerns/dermatology/' },
      ],
    },
    {
      label: '專業服務',
      href: '/treatments/',
      children: [
        { label: '針劑微整', href: '/treatments/microneedle/' },
        { label: '雷射光電', href: '/treatments/photoelectric/' },
        { label: '抗老緊皺', href: '/treatments/laser/' },
        { label: '膚質管理', href: '/treatments/skincare/' },
      ],
    },
    { label: '醫師團隊', href: '/team/' },
    {
      label: '臻美分享',
      href: '/blog/',
      children: [
        { label: '醫美新知', href: '/blog/medical-aesthetics/' },
        { label: '皮膚新知', href: '/blog/dermatology/' },
        { label: '媒體報導', href: '/blog/media/' },
        { label: '演講授課', href: '/blog/lectures/' },
      ],
    },
    { label: '允赫齒科', href: '/dental/' },
    { label: '常見問題', href: '/faq/' },
    {
      label: '診所據點',
      href: '/clinics/',
      children: [
        { label: '四季診所', href: '/clinics/siji/' },
        { label: '二林四季皮膚科', href: '/clinics/erlin/' },
      ],
    },
  ];

  constructor() {
    // 抽屜開著時鎖住背景捲動（同官網 app.js）
    effect(() => {
      document.body.style.overflow = this.open() ? 'hidden' : '';
    });
    // 站內換頁後收起抽屜（瀏覽器上一頁等）。⚠️ 點「立即預約」另在 (click) 直接 close()：
    // 未登入時 guard 會把 / 導回目前的 /login，網址不變就不會有 NavigationEnd
    const sub = inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.close());
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  /** 站內路徑一律轉成官網絕對網址 */
  url(href: string) {
    return this.site + href;
  }

  toggle() {
    this.open.update((v) => !v);
  }

  close() {
    this.open.set(false);
    this.expanded.set(null);
  }

  /** 行動版點有子選單的頂層項目：不跳頁，改成展開／收合（桌機靠 CSS hover，照常跳頁） */
  onParentClick(e: MouseEvent, item: NavItem) {
    if (!item.children || window.innerWidth > 1024) return;
    e.preventDefault();
    this.expanded.update((v) => (v === item.href ? null : item.href));
  }

  logout() {
    this.close();
    this.auth.logout();
  }
}

/** 官網選單節點（形狀對齊 20Skin-website 的 NavItem） */
interface NavItem {
  label: string;
  href: string;
  children?: NavItem[];
}
