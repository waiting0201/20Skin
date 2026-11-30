import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';

/**
 * 客戶前台外殼（對應舊 _Layout + _Header + _Sidebar + _Footer）。
 * 行銷導覽列連回 www.20skin.tw（新官網的選單結構）；手機版漢堡開合右側滑出選單。
 * 見 docs/design/frontend-customer.md、docs/design/visual-design.md。
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  /** 會員登入狀態（控制登出鈕顯示；舊系統無登出功能，此為新增） */
  private readonly auth = inject(AuthService);
  readonly isLoggedIn = this.auth.isLoggedIn;

  /** 手機版側欄開合 */
  readonly sidebarOpen = signal(false);
  /** 側欄展開中的子選單 key */
  readonly expanded = signal<string | null>(null);

  /** 登出並導回 /login；側欄開著時一併關閉 */
  logout() {
    this.closeSidebar();
    this.auth.logout();
  }

  toggleSidebar() {
    this.sidebarOpen.update((v) => !v);
  }
  closeSidebar() {
    this.sidebarOpen.set(false);
  }
  toggleSection(key: string) {
    this.expanded.update((v) => (v === key ? null : key));
  }

  readonly site = 'https://www.20skin.tw';

  /**
   * 行銷主選單，照抄正式官網 www.20skin.tw 實際 header（2026-11-30 對齊）。
   * 注意 20Skin-website repo 的 `content/menu.json` 只是快照，正式站以官網後台 MenuItems 為準。
   * ⚠️ 新官網的選單是後台可編的資料，那邊改了這裡不會跟著變，需手動同步。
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

  /** 站內路徑一律轉成官網絕對網址 */
  url(href: string) {
    return this.site + href;
  }
}

/** 官網選單節點（形狀對齊 20Skin-website 的 NavItem） */
interface NavItem {
  label: string;
  href: string;
  children?: NavItem[];
}
