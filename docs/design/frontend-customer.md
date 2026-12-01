---
title: 客戶前台設計（Angular SPA）
purpose: 規範客戶前台重寫：Angular standalone + signals 純 SPA，路由/元件對照、reservation signal store 取代舊 Session、reCAPTCHA/上傳整合
applicable_when: 要實作或修改客戶前台頁面、預約流程狀態、表單驗證、或對接客戶 API 時
related_agents:
  - frontend-architect
related_docs:
  - frontend-coding-style.md
  - visual-design.md
  - api-design.md
  - security.md
  - ../old/design/frontend-customer.md
  - ../blueprints/customer-booking.md
keywords: [frontend, customer, angular, signals, spa, main.css, reservation-store, recaptcha]
last_updated: 2026-12-01
status: draft
---

> 舊前台（MVC5 + Razor + jQuery）完整盤點見 [old/design/frontend-customer.md](../old/design/frontend-customer.md)。新前台為**獨立 Angular 專案**、純 SPA（無 SEO/SSR）、視覺不改（見 [visual-design.md](visual-design.md)）。

## 技術

Angular standalone components · **signals**（state/computed/effect）· Reactive Forms · **直接載入舊 `main.css`**（置於 `public/content/main.css`，由 `index.html <link>` 引入）· `HttpInterceptor`（Bearer）· route guard · reCAPTCHA v3。慣例見 [frontend-coding-style.md](frontend-coding-style.md)。

## 樣式策略（2026-06-30 決策：移除 Tailwind，直接套用舊 main.css）

- **`src/styles.css`**：已移除 `@import "tailwindcss"` 及所有 `@theme`/`@layer` 自訂 class。現為近空檔（僅保留注解）。
- **`index.html`**：加入 `<link rel="stylesheet" href="content/main.css">` 直接引用舊原檔（129KB）。`public/content/main.css` 為不改動的舊版原始 CSS。
- **原因**：Tailwind 重建版仍有細微視覺差異；改用原檔求像素一致，不另維護 token 重建。
- **字型**：`main.css` 內 `@font-face` 格式為 `embedded-opentype`（舊 .ttf 以此宣告），現代瀏覽器不載入，沿用系統 fallback——與舊站行為相同（舊站字型本就不穩定），不複製 27MB .ttf。
- **圖片路徑**：`main.css` 內 `url(../images/...)` → 相對解析到 `public/images`（已存在），最多 404 無害警告。
- **二林實景圖（2026-12-01）**：使用者提供二林照片取代舊裝飾圖，皆裁成與舊圖相同比例（`img.online-p` 為 `width:100%` 依原比例撐高，比例不同會跳版）、2 倍解析度：登入頁 `online/erlin-login.jpg`（740×942，取代 `in-pro.jpg`，全站共用）；分院卡 `online/erlin-branch.jpg`（866×574，招牌照，**僅二林．四季**，優先於 API photo）；健保門診卡 `online/erlin-clinic.jpg`（866×596，來源「二林-1」熊熊座椅照，**僅二林**，其他分院仍用 `4g-clinic-c.jpg`）。二林判斷沿用 `ERLIN_BRANCH_ID`（= infra 參數 `Ch`）。

## 外殼 / 視覺（已實作）

- **外框**：`app.ts` + `app.html`——`<div id="wrapper">` 包含 `<app-site-header>` + `<router-outlet>` + `<footer id="footer">`。
- **Header（2026-11-30 決策：樣式改成跟正式官網一樣）**：`layout/site-header/`（`SiteHeader` 元件）照抄官網 `20Skin-website` 的 `SiteHeader.vue` 標記與 `base.css` §1 Tokens／§6 Header·Nav／§7 Mobile CTA bar／§10 按鈕，class 名稱保持一致（`c-header`/`c-nav`/`c-hamburger`/`btn--primary`…），方便日後對照同步。取代原本照搬舊 `_Header`/`_Sidebar` 的 markup（`#header`/`.head_nav`/`#sideBar` 已移除）。
  - **桌機**：logo（官網的方形 logo `images/logo-mark.jpg`，連回官網首頁）＋ 雙層下拉主選單（CSS `:hover`/`:focus-within`）＋ 右側「立即預約」「線上購物 ↗」。
  - **≤1024px**：漢堡開合下拉抽屜（`open()` signal、手風琴子選單 `expanded()`；有子選單的頂層項目在行動版點了是展開不是跳頁）＋ 底下滿版「立即預約」條；抽屜開著鎖背景捲動。官網這部分行為原本在它的 `assets/app.js`，這裡用 signal 重寫。
  - **與官網的刻意差異**：①**「立即預約」**官網是外連本系統（有 ↗），在本系統內改成 `routerLink="/"` 站內連結、不加 ↗（桌機按鈕因此比官網窄 20px）；點下去會直接 `close()` 抽屜——未登入時 guard 會把 `/` 導回目前的 `/login`，網址不變就沒有 `NavigationEnd`，只靠 router 事件收不起來。②**定位 `fixed`**（官網 `sticky`）：各頁沿用舊版版型，上方留白（如 `.block-online .block-item` 的 `padding-top:10em`）是替舊的 fixed header 預留的，改 sticky 會多出一段空白。③抽屜尾端多一個**登出**（僅登入後）。
  - **與舊 `main.css` 的隔離**：元件為 Emulated encapsulation；檔頭一段 reset 一律用**單純元素選擇器**（`a`、`button`、`ul::before`…，加上 `[_ngcontent]` 後權重 (0,1,x)），剛好壓過 main.css 的 `a{transition:all}`、`button{height:33px}`、`nav ul:before/:after` clearfix，又低於官網 class 規則 (0,2,0)。⚠️ 寫成 `.c-header a` 這種會變 (0,2,1)，反過來蓋掉 `.container` 置中、`.c-nav__submenu` padding、`.btn--primary` 白字（實際踩過）。
  - **驗證方式**：1400px 寬下以同一段 JS 量官網與本機的 container／logo／選單／下拉／按鈕的位置、尺寸、字級、字重、顏色、padding，除上述「立即預約」寬度外全數一致（x 座標差 7px 是官網頁面有捲軸）。
  - 線上購物在桌機是頂欄按鈕、行動版才出現在抽屜尾端（`.c-nav__item--external`），同官網。舊側欄的「四季專人諮詢／看診進度、二林線上預約／看診進度」連結隨側欄一起拿掉（官網 header 也沒有這些）。
- **選單內容**：資料集中在 `site-header.ts` 的 `nav` 陣列，桌機選單與行動抽屜共用。路徑寫站內路徑，再由 `url()` 前綴 `https://www.20skin.tw` 轉成絕對網址。
  - 照抄**正式站 `www.20skin.tw` 實際 header**（2026-10-29 決策、新官網上線後 2026-11-30 merge 回 `main`）：品牌理念（含新中式美學、彩妝式輕醫美）／肌膚困擾／專業服務（針劑微整、雷射光電、抗老緊皺、膚質管理）／醫師團隊／臻美分享／允赫齒科／常見問題／診所據點。
  - ⚠️ **以正式站為準，不是 repo 的 `menu.json`**：上線前照抄的 `apps/web/content/menu.json` 只是快照，上線時官網後台已改過選單（專業服務子項改名改序、「案例分享」換成「允赫齒科」`/dental/`），2026-11-30 merge 前比對正式站才發現並對齊。下次同步請直接看正式站 HTML。
  - ⚠️ 新官網的選單可以在它的後台編輯（`MenuItems`），那邊改了這裡**不會自動同步**，得手動更新 `nav`。之所以寫死不去抓：兩個系統分開部署，選單也不常改，為了它跨站抓資料不划算。
- **Templates**：各頁 template 還原舊 `.cshtml` 的 HTML 結構與 class，Razor 語法換成 Angular 綁定，完全無 Tailwind utility class。
- **登入雙鈕**：`Login` 保留舊「預約查詢 / 進入預約」兩鈕，`submit(dest)` 控制登入後導向（`/appointments` vs `/`）。
- **登出（舊系統無，新增；2026-07-02 決策：移出 header 主選單）**：不放在桌機主選單（避免與行銷導覽列混雜）。行動版掛在 `SiteHeader` 抽屜尾端（`logout()` 收抽屜後呼叫 `AuthService.logout()`）。桌面版放在 `IndexComponent`（`/`，`authGuard` 保護、恆已登入）的 `.title-block`（「選擇預約診所」）內、以 `position:absolute` 貼右側顯示「登出」連結，直接呼叫 `auth.logout()`（清 token → 導 `/login`）；樣式為該元件 scoped styles，不影響其他頁面共用的 `.title-block`。

## 路由 / 元件對照（對應舊 Views/MainMs）

| 路由 | Component | 舊頁面 | 資料/互動 |
|---|---|---|---|
| `/login` | LoginComponent | Login.cshtml | 身分證+生日(民國年三選單)+reCAPTCHA → `/api/auth/member/login`（1/2/3：成功/新客→join/黑名單） |
| `/join-us` | JoinUsComponent | JoinUs.cshtml | 初診表單（姓名/身分證/手機/生日/血型/性別/email/地址城市→區/緊急聯絡人/過敏史/病史）→ `/api/auth/member/register` |
| `/` | IndexComponent | Index.cshtml | 分院卡片 → 設 store；BranchType=2(齒科) 直接跳預約表單，否則進診別 |
| `/booking/clinic` | ClinicComponent | Clinic.cshtml | 健保/醫美選項（台中隱藏醫美）→ store |
| `/booking/category` | CategoryComponent | Category.cshtml | 項目卡片 → store；`IsQuestion` 則先跳問卷 |
| `/booking/questionnaire` | QuestionnaireComponent | Questions.cshtml | 動態問卷（真實 DB `OptionType` 僅 1=單選/2=複選，無文字/檔案題型，見 [gotchas.md](../gotchas.md)）→ `/api/member-questions` |
| `/questionnaire` | QuestionnaireListComponent | QuestionTypes.cshtml | 含問卷項目入口 |
| `/booking/appointment-form` | AppointmentFormComponent | AppointmentForm.cshtml | 人數/日期/時段(JSON 渲染)/上傳 → `/api/appointments`（指定醫師已下架，見下方） |
| `/booking/complete/:id` | CompleteComponent | Complete.cshtml | 預約成功詳情（含 outpatientNum） |
| `/appointments` | AppointmentListComponent | Appointment.cshtml + Visit.cshtml | 個人預約分頁清單 |
| `/appointments/:id` | AppointmentDetailComponent | AppointmentDetail.cshtml | 詳情（API 端做歸屬檢查；含取消按鈕，見下方註記） |

**麵包屑「初診/複診」（2026-07-02 完成）**：`ClinicComponent`/`CategoryComponent`/`AppointmentFormComponent` 的 `.stitle-choose` 開頭補 `{{ auth.visitTitle() }}`（對應舊 `@ViewBag.VisitTitle`），值來自登入/註冊回應 `isFirstVisit`，`AuthService` 存 `localStorage` 供整個登入期間顯示，`logout()` 一併清除。詳見 [blueprints/member-auth.md](../blueprints/member-auth.md)。

**預約日期重複檢查（2026-07-02 完成）**：`AppointmentFormComponent.onDateChange()` 選日期後即呼叫 `BookingService.checkAvailability`（`POST /api/rosters/check-availability`），對應舊 `AppointmentForm.AppointmentDate` 的 `[Remote("CheckAppointmentDate")]`；未通過顯示 `dateError`（沿用舊訊息「三日內不可重複預約」為 fallback，實際文案依分院視窗天數由後端回傳），並以 `dateAvailable` signal 擋住後續選時段區塊與送出按鈕。詳見 [blueprints/customer-booking.md](../blueprints/customer-booking.md)。

**指定醫師欄位下架，改為臨櫃告知（2026-08-03）**：`AppointmentFormComponent` 移除「不指定／指定醫師」radio 與「選擇醫師」下拉，原位置改放一行靜態提示 **「指定醫師請在櫃檯報到時主動告知」**（沿用既有 `form-block`/`form-box` 版型的純訊息行寫法，**不加 `@if` 條件**——一進表單即顯示，不必先選到日期；不用 `form-red`，該 class 在本頁是必填星號與錯誤訊息的語義）。連帶移除 `designate`/`doctors`/`doctorId`/`loadingDoctors` 四個 signal 與 `setDesignate`/`onDoctorChange`/`loadDoctors` 三個方法，`showSlots` 簡化為「已選日期且通過重複檢查」，送出固定帶 `doctorId: null`＋`isAppointment: false`。**僅動前台 UI**：後端 API、DB 欄位、後台顯示、`BookingService.doctors()` 皆保留以便復原；完成頁／詳情頁的醫師顯示區塊亦保留給舊資料。決策與連帶效應見 [blueprints/customer-booking.md](../blueprints/customer-booking.md) §指定醫師：客戶前台已下架。

**預約表單老系統對齊補完（2026-07-02，第二輪 audit）**：`AppointmentFormComponent` 補 3 個 computed signal：`amountLocked`（依 `store.category()?.isAmountLocked`，鎖定人數欄位唯讀=1，對應舊 `Categorys.IsOnly` 系列）、`periodSectionTitle`（依已載入時段是否帶 `outpatientTimeTitle` 動態顯示「選擇早晚診」/「選擇時段」）；時段可用性過濾（週日/已過去時段/指定醫師 2 天前——最後一項自 2026-08-03 前台下架指定醫師後已無觸發路徑）移至後端 `BookingService.GetTimeSlotsAsync`。詳見 [blueprints/customer-booking.md](../blueprints/customer-booking.md)。

**時段呈現改依「配號時段」驅動（2026-07-04，前端零改動）**：真實資料查證發現二林時段也全綁 `OutpatientTimes`，「有 `outpatientTimeTitle` 即台中」是錯誤假設（二林先前誤顯示「選擇早晚診」與早/午/晚按鈕）。後端改為只有「配號時段」（`IsAutoRowNumber` 分院＋時段 `StartNumber` 有值）才輸出 `outpatientTimeId`/`outpatientTimeTitle`，其餘回 null——前端 `periodSectionTitle` 與時段按鈕 `{{ s.outpatientTimeTitle || s.title }}` 判斷式不變即自動正確；完成頁/詳情頁 `periodTitle`、門診號「請至現場取號」同樣由後端欄位驅動。台中細時段項目（比照二林）因此無需任何前端改動。詳見 [blueprints/customer-booking.md](../blueprints/customer-booking.md) §台中特定診療項目二林模式。

> **取消功能無獨立路由**：`AppointmentCancel.cshtml`（舊 `/MainMs/AppointmentCancel?AppointmentID=`）**已合併進 `AppointmentDetailComponent`**（`/appointments/:id` 頁內「確定取消」按鈕），並非獨立的 `AppointmentCancelComponent`／`/appointments/:id/cancel` 路由（2026-07-02 audit 修正此處先前的錯誤敘述，避免文件腐化）。
>
> 舊 `Visit`（初/複診）流程舊系統已停用（`MainMsController.Visit()` 整段被註解，無任何入口可達）→ 不重建（併入清單）。`QuestionComplete` 為孤兒中間頁（無任何頁面連結、無 POST/列印功能）→ 省略。

### 舊 URL 後方相容（2026-07-01 決策）

舊系統為 MVC 標準路由（`{controller}/{action}/{id}`，預設 `controller=MainMs`），實際網址是 `/MainMs/{Action}`。**使用者可能有舊書籤**（最關鍵是登入頁 `/MainMs/Login`），若直接連到新 SPA 會 404。因此在 `app.routes.ts` 新增 `legacyRoutes` 區塊，把所有舊 `/MainMs/*` 路徑 redirect 到新對應路由：

| 舊 URL | 新路由 |
|---|---|
| `/MainMs/Login` | `/login` |
| `/MainMs`、`/MainMs/Index` | `/` |
| `/MainMs/Clinic` | `/booking/clinic` |
| `/MainMs/Category` | `/booking/category` |
| `/MainMs/AppointmentForm` | `/booking/appointment-form` |
| `/MainMs/Appointment` | `/appointments` |
| `/MainMs/Complete?AppointmentID=` | `/booking/complete/:id`（函式型 redirect 轉 query→path，無 id 退 `/appointments`） |
| `/MainMs/AppointmentDetail?AppointmentID=` | `/appointments/:id`（同上） |
| `/MainMs/AppointmentCancel?AppointmentID=` | `/appointments/:id`（cancel 頁未獨立重建，先導詳情） |
| `/MainMs/JoinUs` | `/join-us`（初診註冊頁已重建） |
| `/MainMs/QuestionTypes`、`Questions`、`QuestionComplete` | `/questionnaire`（問卷已重建，見 [blueprints/questionnaire.md](../blueprints/questionnaire.md)） |

> **⚠️ 正式部署必辦**：Static Web Apps 需在 `staticwebapp.config.json` 設 `navigationFallback` → `/index.html`（並排除 assets），伺服器才會把 `/MainMs/*` 這類深層路徑交給 SPA 由前端路由處理；否則 SWA 會回 404，前端 redirect 根本不會執行。本機 `ng serve` 已自動 fallback，無此問題。此設定屬 P2 CI/CD（見 [infrastructure.md](infrastructure.md)）。

## 客戶前台全頁面重新對齊舊系統（2026-07-02，第三輪 audit）

使用者要求「參照舊系統重新檢視所有客戶前台頁面功能」，五組並行重新逐行比對全部 11 個新頁面對應的 14 個舊 View + Controller，發現並修復以下缺口（其餘屬「合理改良」的差異已記錄於對應段落，不再逐一列出）：

- **完成頁 / 詳情頁補回「問卷填寫狀態」欄位**：`AppointmentDetailDto` 新增 `isQuestion`/`questionAnswered`，`CompleteComponent`/`AppointmentDetailComponent` 依此顯示「不需填寫問卷／已填寫／未填寫（附連結）」，對應舊 `Complete.cshtml`/`AppointmentDetail.cshtml`。
- **完成頁補回二林分院兩則專屬提示**：`AppointmentDetailDto` 新增 `branchId`；`CompleteComponent` 依 `branchId`+`clinic==='Skin'` 顯示到院報到提醒與「請提前10分鐘報到，只保留10分鐘」（後者比照舊碼原始行為，不限診別）。
- **完成頁台中皮膚科「早晚診」標題**：`AppointmentService.GetByIdAsync` SQL 補 `LEFT JOIN OutpatientTimes`，`periodTitle` 與表單頁用同一套資料驅動邏輯，不再顯示原始時段字串。（2026-07-04 判斷條件改為「配號時段」，見上方對應段落。）
- **預約清單頁補分頁 UI**：`AppointmentListComponent` 改實際帶 `page`/`pageSize` 呼叫並用 `total` 算頁數，補上一頁/下一頁按鈕（沿用 `main.css` 既有 `.page-wrapper`/`.page-block` 樣式）。
- **診別選擇頁醫美入口改回隱藏**（業務決策，見下）：`ClinicComponent` 移除原本對非台中分院顯示「醫學美容」的分支，比照舊系統全院隱藏（舊 `Clinic.cshtml` 該選項整段被 Razor 註解）。歷史醫美預約查詢/詳情頁顯示、後台醫美排班管理不受影響。
- **額滿時段改回隱藏**：`BookingService.GetTimeSlotsAsync` 剩餘容量 ≤0 直接不回傳，前端移除對應的「灰階/餘0」死碼（`appointment-form.ts`）。
- **台中分院「不可預約當日」規則補回**：`BookingService.CheckDuplicateAsync` 新增獨立判斷（與重複視窗天數檢查無關），對應舊 `AjaxController.CheckAppointmentDate` 的 `cp==0` 規則。
- **取消預約改用精確依看診時刻判斷**（業務決策，見下）：`AppointmentService.CancelAsync` 解析 `Periods.Title` 起始時間算出實際看診時刻，判斷「距看診時刻 1 小時內不可取消」；解析失敗時 fallback 回「當天禁止取消」並記警告 log（避免複製舊系統 `DateTime.Parse` 遇多數時段格式即拋例外的崩潰風險）。

以上 8 項均已 `dotnet build`/`ng build` 通過，未做瀏覽器互動實測（僅型別檢查+編譯驗證）。業務決策詳見 [blueprints/customer-booking.md](../blueprints/customer-booking.md) 「設計決策」。

## 問卷流程（2026-07-01 實作，見 [blueprints/questionnaire.md](../blueprints/questionnaire.md)）

- **兩頁**：`QuestionnaireListComponent`（`/questionnaire`，對應舊 QuestionTypes.cshtml）＋ `QuestionnaireComponent`（`/booking/questionnaire`，對應舊 Questions.cshtml）。以 `QuestionnaireService` 呼叫 `/question-types`（清單/單份）與 `/member-questions`（作答）。
- **題型渲染**：`optionType===2` → checkbox（複選）、否則 radio（單選）；`isOther` 時額外顯示「其他」自填 text（存 `MemberQuestions.Other`）。真實 DB 無文字/檔案題型（見 [gotchas.md](../gotchas.md)）。
- **預約分支**：`category` 頁 `IsQuestion` → `navigate(['/questionnaire'],{queryParams:{categoryId, return:'booking'}})`；清單頁在**所有問卷作答完**才顯示「完成，回預約表單」，點擊回填 `store.setQuestionTypeId(第一份)` 並導 `/booking/appointment-form`（預約以此帶 `QuestionTypeID`）。
- **獨立入口**：`/questionnaire`（無參數）列出所有有啟用問卷的項目；作答後回清單。
- **pre-fill**：表單載入時以會員既有作答預選；submit 為「重填」語義（後端交易內先刪再寫）。
- **F5 防失**：`store.questionTypeId` 已同步 `sessionStorage`（`rsv_questionTypeId`），換項目時自動清除。

## Reservation signal store（取代舊 Session `myReserve`）

舊 `Reservation` 存於 server Session。新系統用**前端 signal store**（`providedIn: root`）保存多步驟狀態：

```
selectedBranch / selectedClinic+title / selectedCategory(+id,title) / questionTypeID
appointmentDate / selectedPeriodID / selectedDoctorID / isAppointment / amount / photo
memberID(來自 JWT)
```

- `setBranch()`：BranchType=2 自動設 clinic=Dentist。
- **F5/換頁防失**：關鍵步驟同步寫 `sessionStorage`（或 route query），避免重新整理中斷預約。
- `memberID` 一律由 JWT 取，不信任前端輸入。

## 認證 / 攔截

- 登入後 JWT 存瀏覽器；`authInterceptor` 加 `Authorization: Bearer`；401 → 登出導回 `/login`。
- route guard：未登入導 `/login`（`/login`、`/join-us` 公開）。

## 第三方 / 特殊邏輯（前端側）

| 項目 | 前端做法 | 對應舊 |
|---|---|---|
| reCAPTCHA v3（2026-07-01 已實作） | `RecaptchaService` 動態載入 script；登入/註冊送出前 `execute('login')` 取 token 附在請求；**後端驗證**。`environment.recaptchaSiteKey` 空（dev）→ 空 token，後端 secret 空則放行 | Login/JoinUs |
| 圖片上傳 | `multipart` → `/api/uploads` 取回 URL，附在預約 | UploadsController |
| 自動門診號 | 前端只顯示 API 回傳 `outpatientNum` | Complete |
| 生日民國年三選單 | 保留（服務年長者 + Line/FB in-app browser 相容），修舊閏年 bug | [old/gotchas.md](../old/gotchas.md) 前端段 |
| 簡訊 | 前端不處理；建立預約後由 API 雙寫 | — |

## 表單驗證（Reactive Forms）
身分證 `^[A-Z]\d{9}$`、手機 `^09\d{8}$`、生日合理性、必填項；對應舊 jQuery validate + DataAnnotation 規則。

## 不做
SSR / SEO / 預渲染；不共用後台程式碼；不在前端放業務規則（容量/重複/編號一律 API 決定）。

## 對應舊系統
- 頁面/流程/腳本：[old/design/frontend-customer.md](../old/design/frontend-customer.md)、`reference/old/20Skin/Views/MainMs/`
- 預約規格：[blueprints/customer-booking.md](../blueprints/customer-booking.md)
