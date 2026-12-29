/**
 * App.js — Controller utama iBox Gianyar Premium Dashboard (Apple Liquid Glass UI).
 * - SPA routing dengan history.pushState / popstate (tombol Back/Forward bekerja!)
 * - Donut Chart sebagai visualisasi utama + Dynamic Performance Colors
 * - Kalender Harian interaktif + Detail Performa Harian (fetch tanggal saja + cache)
 * - Resizable Sidebar & Resizable Tables
 * - Print Daily Report (A4 Portrait/Landscape) tervalidasi RBAC backend
 * - Dark Navy Liquid Glass (default) & Frosted Light Glass toggle
 */
window.App = (() => {
  const U = window.Utils;
  const S = window.AppState;
  const W = window.UIWidgets;
  const PC = W.PerformanceColors;

  const ICONS = {
    revenue: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
    qty: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
    tx: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 17v-5M12 17V7M16 17v-3"/></svg>`,
    target: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>`,
    users: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></svg>`,
    calendar: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`,
    print: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>`,
    phone: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/></svg>`,
    shield: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>`,
    signal: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" x2="12.01" y1="20" y2="20"/></svg>`,
  };

  const VIEW_META = {
    overview: { title: "", subtitle: "Ringkasan performa toko iBox Gianyar (X162) · Apple Liquid Glass." },
    daily: { title: "Kalender & Performa Harian", subtitle: "Pilih tanggal untuk melihat detail penjualan, donut target & ranking harian." },
    pencapaian: { title: "Pencapaian Saya", subtitle: "Total sales, donut kategori produk & peringkat di iBox Gianyar." },
    promo: { title: "Promo iBox", subtitle: "Performa aktual promotor financing, metode pembayaran & kunjungan." },
    acc: { title: "Ranking ACC", subtitle: "Peringkat penjualan aksesoris Original, 3rd Party, Private Label & Lifestyle." },
    bolttech: { title: "Ranking Bolttech", subtitle: "Peringkat proteksi perangkat 12 bulan & 24 bulan beserta %AR." },
    operator: { title: "Ranking Operator", subtitle: "Peringkat aktivasi carrier Telkomsel, Indosat & XL per ERO." },
    komunitas: { title: "Komunitas ERO", subtitle: "Roster ERO, indikator CSI, G. Review & agregat transaksi manual." },
    "admin-settings": { title: "Pengaturan & Akun", subtitle: "Manajemen akun, target harian/bulanan & audit kualitas data (Admin)." },
  };

  const ALLOWED_VIEWS = Object.keys(VIEW_META);
  function el(id) { return document.getElementById(id); }

  function greetingByWITA() {
    try {
      const hour = Number(
        new Intl.DateTimeFormat("en-GB", { timeZone: window.APP_CONFIG.TIMEZONE, hour: "2-digit", hour12: false }).format(new Date())
      );
      if (hour < 11) return "Selamat pagi";
      if (hour < 15) return "Selamat siang";
      if (hour < 18) return "Selamat sore";
      return "Selamat malam";
    } catch (_) {
      return "Selamat datang";
    }
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") || "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("ibox_gyr_theme_v2", next); } catch (_) {}
    if (S.dashboard && S.activeView !== "admin-settings") renderActiveView();
  }

  function showAlert(id, msg, type = "error") {
    const node = el(id);
    if (!node) return;
    if (!msg) { node.textContent = ""; node.classList.add("hidden"); return; }
    node.className = `alert alert-${type}`;
    node.textContent = msg;
    node.classList.remove("hidden");
  }

  function setLoading(isLoading, showVisual = true) {
    S.loading = isLoading;
    const bar = el("loading-bar");
    const btn = el("refresh-btn");
    const dot = el("sync-dot");
    if (bar) bar.classList.toggle("hidden", !isLoading || !showVisual);
    if (btn) btn.disabled = isLoading;
    if (dot && isLoading) dot.className = "status-dot loading";
  }

  function setSyncStatus(state, text) {
    const dot = el("sync-dot");
    const label = el("last-updated-text");
    if (dot) dot.className = `status-dot ${state}`;
    if (label) label.textContent = text;
  }

  function showSkeleton(host) {
    if (!host) return;
    host.innerHTML = `
      <div class="kpi-grid">
        <div class="skeleton skel-card"></div>
        <div class="skeleton skel-card"></div>
        <div class="skeleton skel-card"></div>
        <div class="skeleton skel-card"></div>
      </div>
      <div class="skeleton skel-panel"></div>`;
  }

  function showLoginView(message = "") {
    el("app-shell").classList.add("hidden");
    el("login-view").classList.remove("hidden");
    window.Charts.destroyAll();
    showAlert("login-error", message, "error");
    el("login-password").value = "";
  }

  function showAppShell() {
    el("login-view").classList.add("hidden");
    el("app-shell").classList.remove("hidden");

    const user = S.user;
    const isAdmin = window.Auth.isAdmin();
    document.querySelectorAll(".admin-only").forEach((n) => n.classList.toggle("hidden", !isAdmin));

    el("user-display-name").textContent = user.displayName || user.username;
    el("user-role-badge").textContent = isAdmin ? "ADMIN · Leader Store" : `ERO · ${user.eroName || user.username}`;
    el("user-avatar").textContent = U.initials(user.displayName || user.username);

    // Cek hash URL untuk SPA deep-link (tetap divalidasi role!)
    const hashView = (location.hash || "").replace(/^#\/?/, "").trim();
    const defaultView = isAdmin ? "overview" : "pencapaian";
    if (hashView && ALLOWED_VIEWS.includes(hashView) && (isAdmin || (hashView !== "overview" && hashView !== "admin-settings"))) {
      S.activeView = hashView;
    } else {
      S.activeView = defaultView;
    }

    S.filterBarOpen = false;
    el("filter-bar").classList.add("hidden");
    W.SidebarController.init();
    updateNavActive();
    startAutoRefresh();
    fetchAndRender({ forceRefresh: false });
  }

  function updateNavActive() {
    document.querySelectorAll("#sidebar-nav .nav-item, #mobile-bottom-nav .mnav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === S.activeView);
    });
    const meta = VIEW_META[S.activeView] || VIEW_META.pencapaian;
    const first = S.user ? (S.user.displayName || S.user.username).split(" ")[0] : "";
    el("page-title").textContent = S.activeView === "overview" ? `${greetingByWITA()}, ${first}` : meta.title;
    el("page-subtitle").textContent = meta.subtitle;

    const hideControls = S.activeView === "admin-settings" || S.activeView === "daily";
    el("hero-row").querySelector(".hero-actions").classList.toggle("hidden", S.activeView === "admin-settings");
    el("date-preset-select").closest(".date-preset-pill").classList.toggle("hidden", hideControls);
    el("filter-bar").classList.toggle("hidden", hideControls || !S.filterBarOpen);
    W.SidebarController.updateIndicator();
  }

  function navigateTo(view, { pushHistory = true } = {}) {
    if (!ALLOWED_VIEWS.includes(view)) return;
    if ((view === "overview" || view === "admin-settings") && !window.Auth.isAdmin()) {
      view = "pencapaian";
    }
    S.activeView = view;
    if (pushHistory && location.hash !== `#${view}`) {
      history.pushState({ view }, "", `#${view}`);
    }
    updateNavActive();
    W.SidebarController.closeMobileDrawer();

    if (view === "admin-settings") loadAdminView();
    else if (view === "daily") loadDailyView();
    else if (S.dashboard) {
      renderActiveView();
    } else fetchAndRender({ forceRefresh: false });
    const content = el("content-area");
    content?.classList.add("route-swap");
    setTimeout(() => content?.classList.remove("route-swap"), 280);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startAutoRefresh() {
    stopAutoRefresh();
    S.refreshTimerId = setInterval(() => {
      if (document.visibilityState === "visible" && S.token && S.activeView !== "admin-settings") {
        if (S.activeView === "daily") loadDailyView({ silent: true, forceRefresh: false });
        else fetchAndRender({ forceRefresh: false, silent: true });
      }
    }, window.APP_CONFIG.AUTO_REFRESH_MS);
  }
  function stopAutoRefresh() {
    if (S.refreshTimerId) { clearInterval(S.refreshTimerId); S.refreshTimerId = null; }
  }

  function shiftISO(iso, daysDelta) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d + daysDelta)).toISOString().slice(0, 10);
  }

  function applyDatePreset(preset) {
    const maxDate = S.meta && S.meta.dateMax ? S.meta.dateMax : "";
    S.filters.dateStart = "";
    S.filters.dateEnd = "";
    S.filters.month = "ALL";
    S.filters.year = "ALL";

    if (preset === "CUSTOM") {
      S.filterBarOpen = true;
      el("filter-bar").classList.remove("hidden");
      return;
    }
    if (preset === "TODAY" && maxDate) {
      S.filters.dateStart = maxDate; S.filters.dateEnd = maxDate;
    } else if (preset === "7D" && maxDate) {
      S.filters.dateStart = shiftISO(maxDate, -6); S.filters.dateEnd = maxDate;
    } else if (preset === "30D" && maxDate) {
      S.filters.dateStart = shiftISO(maxDate, -29); S.filters.dateEnd = maxDate;
    } else if (preset === "THIS_MONTH" && maxDate) {
      S.filters.year = String(Number(maxDate.slice(0, 4)));
      S.filters.month = String(Number(maxDate.slice(5, 7)));
    } else if (preset === "PREV_MONTH" && maxDate) {
      let y = Number(maxDate.slice(0, 4)), m = Number(maxDate.slice(5, 7)) - 1;
      if (m < 1) { m = 12; y -= 1; }
      S.filters.year = String(y); S.filters.month = String(m);
    }

    el("filter-year").value = S.filters.year;
    el("filter-month").value = S.filters.month;
    el("filter-date-start").value = S.filters.dateStart;
    el("filter-date-end").value = S.filters.dateEnd;
    const label = el("topbar-calendar-label");
    if (label) {
      label.textContent = S.filters.dateStart && S.filters.dateStart === S.filters.dateEnd
        ? U.formatDateID(S.filters.dateStart)
        : "Kalender";
    }
    fetchAndRender({ forceRefresh: false });
  }

  function openTopbarCalendar() {
    const popover = el("topbar-calendar-popover");
    const trigger = el("topbar-calendar-btn");
    const input = el("topbar-calendar-date");
    if (!popover || !trigger || !input) return;
    input.value = S.filters.dateStart && S.filters.dateStart === S.filters.dateEnd
      ? S.filters.dateStart
      : (S.calendar.selectedDate || S.meta?.dateMax || U.todayISO());
    popover.classList.remove("hidden");
    trigger.setAttribute("aria-expanded", "true");
    setTimeout(() => input.focus(), 0);
  }

  function closeTopbarCalendar() {
    el("topbar-calendar-popover")?.classList.add("hidden");
    el("topbar-calendar-btn")?.setAttribute("aria-expanded", "false");
  }

  function applyTopbarCalendarDate() {
    const input = el("topbar-calendar-date");
    const iso = input?.value || "";
    if (!U.isValidISODate(iso)) {
      showAlert("global-error", "Pilih tanggal yang valid.");
      return;
    }
    S.filters.dateStart = iso;
    S.filters.dateEnd = iso;
    S.filters.month = "ALL";
    S.filters.year = "ALL";
    S.calendar.selectedDate = iso;
    S.calendar.year = Number(iso.slice(0, 4));
    S.calendar.month = Number(iso.slice(5, 7));
    el("topbar-calendar-label").textContent = U.formatDateID(iso);
    el("date-preset-select").value = "CUSTOM";
    el("filter-date-start").value = iso;
    el("filter-date-end").value = iso;
    closeTopbarCalendar();
    if (S.activeView === "daily") loadDailyView({ forceRefresh: false });
    else fetchAndRender({ forceRefresh: false });
  }

  function activeViewTitle() {
    const meta = VIEW_META[S.activeView] || VIEW_META.pencapaian;
    return meta.title || S.activeView;
  }

  function cleanExportClone() {
    const source = el("content-area");
    const clone = source.cloneNode(true);
    clone.querySelectorAll("button, input, select, canvas").forEach((node) => node.remove());
    clone.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
    return clone;
  }

  function downloadWordView() {
    const title = activeViewTitle();
    const clone = cleanExportClone();
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${U.escapeHtml(title)}</title><style>
      body{font-family:Arial,sans-serif;color:#101b1d;margin:32px} h1,h2,h3{color:#101b1d}
      table{border-collapse:collapse;width:100%;font-size:11px} th,td{border:1px solid #cbd5e1;padding:6px;text-align:left}
      th{background:#eef4f3}.panel,.kpi-card,.pastel-card,.donut-card{border:1px solid #cbd5e1;border-radius:10px;padding:12px;margin:12px 0}
      .kpi-grid,.grid-2,.pastel-grid,.donut-grid{display:block}.kpi-card,.pastel-card,.donut-card{page-break-inside:avoid}
    </style></head><body><h1>${U.escapeHtml(title)}</h1><p>iBox Gianyar (X162) · ${U.escapeHtml(U.formatDateID(S.filters.dateStart || S.meta?.dateMax || U.todayISO()))}</p>${clone.innerHTML}</body></html>`;
    const blob = new Blob(["\ufeff", html], { type: "application/msword;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ibox-gianyar-${S.activeView}-${U.todayISO()}.doc`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function printActiveViewPdf() {
    const root = el("print-report-root");
    if (!root) return;
    const clone = cleanExportClone();
    root.innerHTML = `<div class="print-preview-paper"><h1>${U.escapeHtml(activeViewTitle())}</h1><p>iBox Gianyar (X162) · ${U.escapeHtml(U.formatDateID(S.filters.dateStart || S.meta?.dateMax || U.todayISO()))}</p>${clone.innerHTML}</div>`;
    root.setAttribute("aria-hidden", "false");
    document.body.classList.add("print-active-view");
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.body.classList.remove("print-active-view");
        root.setAttribute("aria-hidden", "true");
        root.innerHTML = "";
      }, 300);
    }, 50);
  }

  function exportActiveViewCsv() {
    const tables = [...document.querySelectorAll("#content-area table")];
    if (!tables.length) {
      showAlert("global-error", "Halaman ini tidak memiliki tabel yang dapat diunduh.");
      return;
    }
    const rows = tables.map((table) => {
      const lines = [];
      table.querySelectorAll("tr").forEach((tr) => {
        const cells = [...tr.querySelectorAll("th, td")].map((cell) => U.csvSafeCell(cell.innerText.trim()));
        if (cells.length) lines.push(cells.join(","));
      });
      return lines.join("\n");
    }).join("\n\n");
    U.downloadCsv(`ibox-gianyar-${S.activeView}-${U.todayISO()}.csv`, rows);
  }

  function populateFilterOptions(meta) {
    if (!meta) return;
    const yearSel = el("filter-year");
    const monthSel = el("filter-month");
    const eroSel = el("filter-ero");

    yearSel.innerHTML = `<option value="ALL">Semua Tahun</option>` + (meta.years || []).map((y) => `<option value="${y}">${y}</option>`).join("");
    yearSel.value = meta.years && meta.years.includes(Number(S.filters.year)) ? S.filters.year : "ALL";

    monthSel.innerHTML = `<option value="ALL">Semua Bulan</option>` + (meta.months || []).map((m) => `<option value="${m}">${U.escapeHtml(window.APP_CONFIG.MONTH_NAMES[m] || m)}</option>`).join("");
    monthSel.value = meta.months && meta.months.includes(Number(S.filters.month)) ? S.filters.month : "ALL";

    eroSel.innerHTML = `<option value="ALL">Semua ERO</option>` + (meta.eros || []).map((e) => `<option value="${U.escapeHtml(e)}">${U.escapeHtml(e)}</option>`).join("");
    eroSel.value = meta.eros && meta.eros.includes(S.filters.ero) ? S.filters.ero : "ALL";

    if (meta.dateMax && !S.calendar.selectedDate) {
      S.calendar.selectedDate = meta.dateMax;
      S.calendar.year = Number(meta.dateMax.slice(0, 4));
      S.calendar.month = Number(meta.dateMax.slice(5, 7));
    }

    if (meta.dateMin && meta.dateMax) {
      el("footer-coverage").textContent = `Per tanggal: ${U.formatDateID(meta.dateMin)} – ${U.formatDateID(meta.dateMax)} · ${U.formatNum(meta.totalCleanRows)} baris valid`;
    }

    // Render overlapping "Aktif (N)" ERO avatar pile at top-right (matching Realty Hub)
    const stackHost = el("online-ero-stack");
    if (stackHost && meta.eros && meta.eros.length) {
      const colors = ["#89d6cd", "#dbf29e", "#f4b5be"];
      const top3 = meta.eros.slice(0, 3);
      const rest = meta.eros.length - top3.length;
      stackHost.innerHTML = `
        <span class="online-ero-label">Tim ERO <span>(${meta.eros.length})</span></span>
        <div class="avatar-pile">
          ${top3.map((e, i) => `<span class="pile-av" style="background:${colors[i % 3]};" title="${U.escapeHtml(e)}">${U.escapeHtml(U.initials(e))}</span>`).join("")}
          ${rest > 0 ? `<span class="pile-av more">+${rest}</span>` : ""}
        </div>`;
    }

    const bellBadge = el("anomaly-badge-count");
    if (bellBadge && window.Auth.isAdmin()) {
      bellBadge.textContent = meta.anomalyCount > 99 ? "99+" : String(meta.anomalyCount);
      bellBadge.classList.toggle("hidden", !(meta.anomalyCount > 0));
    }
  }

  async function fetchAndRender({ forceRefresh = false, silent = false } = {}) {
    if (S.loading) return;
    if (S.activeView === "admin-settings") return loadAdminView();
    if (S.activeView === "daily") return loadDailyView({ forceRefresh, silent });

    if (!silent) {
      showAlert("global-error", "");
      if (!S.dashboard) showSkeleton(el("content-area"));
    }
    setLoading(true, !silent);
    setSyncStatus("loading", "Menyinkronkan...");

    try {
      const data = await window.Api.getDashboard(S.filters, forceRefresh);
      S.dashboard = data;
      S.meta = data.meta;
      S.lastUpdated = data.meta.fetchedAt || new Date().toISOString();

      populateFilterOptions(data.meta);
      setSyncStatus("ok", U.formatTimestampWITA(S.lastUpdated));

      if (window.Auth.isAdmin() && data.meta.anomalyCount > 0) {
        const modeTxt = S.filters.excludeAnomalies ? "disaring dari total" : "ikut dihitung";
        showAlert("data-quality-banner", `Terdeteksi ${data.meta.anomalyCount} baris anomali harga di spreadsheet sumber (saat ini ${modeTxt}). Klik ikon lonceng untuk audit.`, "warning");
      } else {
        showAlert("data-quality-banner", "");
      }

      renderActiveView();
    } catch (err) {
      setSyncStatus("err", "Gagal memperbarui");
      showAlert("global-error", err.message || "Gagal mengambil data dari server.", "error");
      if (!S.dashboard) {
        el("content-area").innerHTML = `
          <div class="empty-state">
            <p class="empty-title">Data gagal dimuat</p>
            <p>${U.escapeHtml(err.message || "Periksa koneksi internet atau endpoint API.")}</p>
            <button type="button" class="btn btn-primary btn-sm" id="retry-load-btn" style="margin-top:10px;">Coba Lagi</button>
          </div>`;
        el("retry-load-btn")?.addEventListener("click", () => fetchAndRender({ forceRefresh: true }));
      }
    } finally {
      setLoading(false);
    }
  }

  function renderActiveView() {
    window.Charts.destroyAll();
    const container = el("content-area");
    container.classList.remove("view-enter");
    void container.offsetWidth;
    container.classList.add("view-enter");
    container.classList.add("layout-motion");
    setTimeout(() => container.classList.remove("layout-motion"), 450);

    if (!S.dashboard && S.activeView !== "daily" && S.activeView !== "admin-settings") {
      container.innerHTML = `<div class="empty-state"><p class="empty-title">Data belum tersedia</p></div>`;
      return;
    }

    switch (S.activeView) {
      case "overview":
        const overviewResult = window.Auth.isAdmin() ? renderOverview(container) : renderPencapaian(container);
        setTimeout(() => window.MotionEffects?.init(), 30);
        return overviewResult;
      case "daily":
        renderDailyShell(container);
        setTimeout(() => window.MotionEffects?.init(), 30);
        return;
      case "pencapaian":
        renderPencapaian(container);
        setTimeout(() => window.MotionEffects?.init(), 30);
        return;
      case "promo":
        renderPromo(container);
        setTimeout(() => window.MotionEffects?.init(), 30);
        return;
      case "acc":
        renderAcc(container);
        setTimeout(() => window.MotionEffects?.init(), 30);
        return;
      case "bolttech":
        renderBolttech(container);
        setTimeout(() => window.MotionEffects?.init(), 30);
        return;
      case "operator":
        renderOperator(container);
        setTimeout(() => window.MotionEffects?.init(), 30);
        return;
      case "komunitas":
        renderKomunitas(container);
        setTimeout(() => window.MotionEffects?.init(), 30);
        return;
      default:
        return renderPencapaian(container);
    }
  }

  function deltaHtml(current, previous) {
    if (previous === null || previous === undefined || previous === 0) {
      return `<span class="muted-text">Pilih 1 bulan utk pembanding</span>`;
    }
    const diff = (current - previous) / previous;
    const cls = diff >= 0 ? "delta-up" : "delta-down";
    return `<span class="${cls}">${diff >= 0 ? "↑" : "↓"} ${U.formatPct(Math.abs(diff))}</span> <span>vs bulan sblmnya</span>`;
  }

  function donutCardHtml(id, title, centerVal, centerSub, ratio, footHtml, sizeCls = "") {
    return `
      <div class="donut-card">
        <div class="donut-card-title">${U.escapeHtml(title)}</div>
        <div class="donut-canvas-wrap ${sizeCls}">
          <canvas id="${id}"></canvas>
          <div class="donut-center">
            <div class="donut-center-val">${U.escapeHtml(centerVal)}</div>
            <div class="donut-center-sub">${U.escapeHtml(centerSub)}</div>
          </div>
        </div>
        ${PC.pillHtml(ratio)}
        <div class="donut-foot">${footHtml}</div>
      </div>`;
  }

  /* =========================================================
     OVERVIEW ADMIN (Realty Hub Mint-Pastel Layout + Donut + Live Feed)
     ========================================================= */
  function renderOverview(container) {
    const ov = S.dashboard.overview;
    if (!ov || !ov.summary || ov.summary.rowCount === 0) {
      container.innerHTML = `<div class="empty-state"><p class="empty-title">Data penjualan belum tersedia pada filter ini</p></div>`;
      return;
    }

    const s = ov.summary;
    const tcfg = S.dashboard.targets || {};
    const groupMap = {};
    (ov.categoryGroupTotals || []).forEach((g) => { groupMap[g.label] = g; });
    const devQty = (groupMap.DEVICE && groupMap.DEVICE.qty) || 0;
    const accQty = (groupMap.ACC && groupMap.ACC.qty) || 0;
    const btQty = (groupMap.BOLTECH && groupMap.BOLTECH.qty) || 0;
    const opQty = (groupMap.OPERATOR && groupMap.OPERATOR.qty) || 0;

    const isSingleMonth = S.filters.month !== "ALL" && S.filters.year !== "ALL";
    const isSingleDay = S.filters.dateStart && S.filters.dateStart === S.filters.dateEnd;
    const salesTarget = isSingleDay
      ? tcfg.storeDailySales
      : isSingleMonth
      ? tcfg.storeMonthlySales
      : null;
    const salesRatio = salesTarget ? s.totalValue / salesTarget : null;
    const pcSales = PC.get(salesRatio);

    const accRatio = isSingleDay && tcfg.accDailyQty ? accQty / tcfg.accDailyQty : null;
    const btRatio = isSingleDay && tcfg.bolttechDailyQty ? btQty / tcfg.bolttechDailyQty : null;
    const opRatio = isSingleDay && tcfg.operatorDailyQty ? opQty / tcfg.operatorDailyQty : null;

    const recentDays = [...(ov.dailyTrend || [])].slice(-5).reverse();
    const topEro = s.topEro;
    const lastSyncTxt = S.lastUpdated ? U.formatTimestampWITA(S.lastUpdated).replace(" WITA", "") : "Live";

    container.innerHTML = `
      <div class="overview-layout">
        <!-- LEFT MAIN COLUMN -->
        <div class="overview-main">
          <!-- Hero White Store Card with 3-segment Pastel Underline -->
          <div class="hero-stat-card">
            <div class="hero-stat-top">
              <div class="hero-store-avatar" aria-hidden="true">iB</div>
              <div class="hero-store-info">
                <h2>iBox Gianyar (Store X162)</h2>
                <p>${U.formatNum(s.totalEro)} ERO aktif · Top ERO: <strong>${U.escapeHtml(topEro ? topEro.ero : "-")}</strong>${topEro ? ` (${U.formatCompactIDR(topEro.value)})` : ""}</p>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" id="ov-print-btn">${ICONS.print}<span>Cetak A4</span></button>
            </div>
            <div class="hero-stat-metrics">
              <div class="hsm-item">
                <span class="hsm-label">Total Sales</span>
                <span class="hsm-val" data-count-to="${s.totalValue}" data-count-fmt="compact">${U.formatCompactIDR(s.totalValue)}</span>
              </div>
              <div class="hsm-item">
                <span class="hsm-label">Total Transaksi</span>
                <span class="hsm-val" data-count-to="${s.totalTransactions}" data-count-fmt="num">${U.formatNum(s.totalTransactions)}</span>
              </div>
              <div class="hsm-item">
                <span class="hsm-label">Total Quantity</span>
                <span class="hsm-val" data-count-to="${s.totalQty}" data-count-fmt="num">${U.formatNum(s.totalQty)}</span>
              </div>
            </div>
            <div class="hero-tri-bar" aria-hidden="true">
              <span style="background:var(--pastel-pink);"></span>
              <span style="background:var(--pastel-teal);"></span>
              <span style="background:var(--pastel-lime);"></span>
            </div>
          </div>

          <!-- Signature 3 Pastel Summary Cards (My Summary style) -->
          <div class="panel">
            <div class="panel-header">
              <div>
                <h2 class="panel-title">Ringkasan Kategori</h2>
                <p class="panel-subtitle">Klik kartu untuk membuka detail ranking kategori</p>
              </div>
              <span class="badge badge-neutral">${U.formatNum(devQty)} unit Device</span>
            </div>
            <div class="panel-body" style="padding-top:4px;">
              <div class="pastel-grid">
                <button type="button" class="pastel-card pastel-lime" data-go-view="acc">
                  <div class="pastel-top">
                    <span class="pastel-title">Accessories<br/>Performance</span>
                    <span class="pastel-arrow">↗</span>
                  </div>
                  <div class="pastel-bottom">
                    <span class="pastel-meta">Update: ${U.escapeHtml(lastSyncTxt)}<strong>${U.formatCompactIDR((groupMap.ACC && groupMap.ACC.value) || 0)}</strong></span>
                    <span class="pastel-badge">${U.formatNum(accQty)}</span>
                  </div>
                </button>

                <button type="button" class="pastel-card pastel-teal" data-go-view="bolttech">
                  <div class="pastel-top">
                    <span class="pastel-title">Bolttech<br/>Protection</span>
                    <span class="pastel-arrow">↗</span>
                  </div>
                  <div class="pastel-bottom">
                    <span class="pastel-meta">AR: ${devQty > 0 ? U.formatPct(btQty / devQty) : "—"}<strong>${U.formatCompactIDR((groupMap.BOLTECH && groupMap.BOLTECH.value) || 0)}</strong></span>
                    <span class="pastel-badge">${U.formatNum(btQty)}</span>
                  </div>
                </button>

                <button type="button" class="pastel-card pastel-pink" data-go-view="operator">
                  <div class="pastel-top">
                    <span class="pastel-title">Operator<br/>Activation</span>
                    <span class="pastel-arrow">↗</span>
                  </div>
                  <div class="pastel-bottom">
                    <span class="pastel-meta">AR: ${devQty > 0 ? U.formatPct(opQty / devQty) : "—"}<strong>${U.formatCompactIDR((groupMap.OPERATOR && groupMap.OPERATOR.value) || 0)}</strong></span>
                    <span class="pastel-badge">${U.formatNum(opQty)}</span>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <!-- Donut Performance Gauges (Dynamic Colors) -->
          <div class="donut-grid">
            ${donutCardHtml(
              "dn-ov-sales",
              "Sales Achievement",
              salesRatio !== null ? U.formatPct(salesRatio, 0) : U.formatCompactIDR(s.totalValue),
              salesRatio !== null ? "tercapai" : "aktual",
              salesRatio,
              salesTarget ? `Target: <strong>${U.formatCompactIDR(salesTarget)}</strong>` : "Atur target di Pengaturan"
            )}
            ${donutCardHtml(
              "dn-ov-acc",
              "ACC Performance",
              accRatio !== null ? U.formatPct(accRatio, 0) : U.formatNum(accQty),
              accRatio !== null ? "tercapai" : "unit ACC",
              accRatio,
              `Value: <strong>${U.formatCompactIDR((groupMap.ACC && groupMap.ACC.value) || 0)}</strong>`
            )}
            ${donutCardHtml(
              "dn-ov-bt",
              "Bolttech Performance",
              btRatio !== null ? U.formatPct(btRatio, 0) : (devQty > 0 ? U.formatPct(btQty / devQty, 0) : "0%"),
              btRatio !== null ? "tercapai" : "%AR / Dev",
              btRatio,
              `<strong>${U.formatNum(btQty)}</strong> / ${U.formatNum(devQty)} device`
            )}
            ${donutCardHtml(
              "dn-ov-op",
              "Operator Performance",
              opRatio !== null ? U.formatPct(opRatio, 0) : (devQty > 0 ? U.formatPct(opQty / devQty, 0) : "0%"),
              opRatio !== null ? "tercapai" : "%AR / Dev",
              opRatio,
              `<strong>${U.formatNum(opQty)}</strong> unit carrier`
            )}
          </div>

          <!-- Resizable Full Ranking Table -->
          <div class="panel">
            <div class="panel-header bordered">
              <div>
                <h2 class="panel-title">Ranking ERO Lengkap</h2>
                <p class="panel-subtitle">Klik header untuk urutkan · tarik batas kolom untuk resize · klik baris untuk highlight</p>
              </div>
              <span class="badge badge-neutral">Avg ${U.formatCompactIDR(s.avgSalesPerEro)} / ERO</span>
            </div>
            <div id="ov-ero-table-host"></div>
          </div>
        </div>

        <!-- RIGHT COLUMN: LIVE FEED RAIL (Daily Dates + Top ERO) -->
        <aside class="live-feed-panel" aria-label="Live Feed Penjualan Harian">
          <div class="lf-header">
            <h2>Live Feed</h2>
            <button type="button" class="dock-mini-btn" id="ov-open-cal-btn" title="Buka Kalender Harian" aria-label="Buka Kalender Harian">
              ${ICONS.calendar}
            </button>
          </div>

          ${recentDays.map((d) => `
            <div class="lf-item" data-jump-date="${d.date}">
              <div class="lf-row-top">
                <div class="lf-avatar">${U.escapeHtml(d.date.slice(8, 10))}</div>
                <div style="min-width:0;flex:1;">
                  <div class="lf-title">${U.formatDateID(d.date)}</div>
                  <div class="lf-sub">${U.formatNum(d.qty)} unit terjual</div>
                </div>
              </div>
              <div class="lf-row-bot">
                <span class="lf-pill">Lihat Detail</span>
                <strong>${U.formatIDR(d.value)}</strong>
              </div>
            </div>`).join("")}

          <div class="lf-header" style="margin-top:6px;">
            <h2>Top ERO</h2>
          </div>
          ${ov.eroRanking.slice(0, 3).map((r, i) => `
            <div class="lf-item" data-go-view="pencapaian">
              <div class="lf-row-top">
                <span class="rank-pill ${U.rankClass(i + 1)}">${i + 1}</span>
                <div style="min-width:0;flex:1;">
                  <div class="lf-title">${U.escapeHtml(r.ero)}</div>
                  <div class="lf-sub">${U.formatNum(r.qty)} unit · ${U.formatNum(r.transactions)} tx</div>
                </div>
              </div>
              <div class="lf-row-bot">
                <span class="lf-pill">${U.formatPct(s.totalValue ? r.value / s.totalValue : 0)} share</span>
                <strong>${U.formatCompactIDR(r.value)}</strong>
              </div>
            </div>`).join("")}
        </aside>
      </div>
    `;

    el("ov-open-cal-btn").addEventListener("click", () => navigateTo("daily"));
    el("ov-print-btn").addEventListener("click", () => openPrintModal(S.meta?.dateMax, "STORE"));
    container.querySelectorAll("[data-go-view]").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.dataset.goView));
    });
    container.querySelectorAll("[data-jump-date]").forEach((row) => {
      row.addEventListener("click", () => {
        S.calendar.selectedDate = row.dataset.jumpDate;
        S.calendar.year = Number(row.dataset.jumpDate.slice(0, 4));
        S.calendar.month = Number(row.dataset.jumpDate.slice(5, 7));
        navigateTo("daily");
      });
    });

    W.TableEnhancer.mount(el("ov-ero-table-host"), {
      tableId: "ov-ero-rank",
      defaultSortKey: "value",
      columns: [
        { key: "_rank", label: "Rank", width: 70, sortable: false, render: (_r, i) => `<span class="rank-pill ${U.rankClass(i + 1)}">${i + 1}</span>` },
        { key: "ero", label: "ERO", width: 135, render: (r) => `<strong>${U.escapeHtml(r.ero)}</strong>` },
        { key: "qty", label: "Qty", width: 90, num: true, render: (r) => U.formatNum(r.qty) },
        { key: "transactions", label: "Transaksi", width: 105, num: true, render: (r) => U.formatNum(r.transactions) },
        { key: "value", label: "Sales", width: 165, num: true, render: (r) => U.formatIDR(r.value) },
        { key: "share", label: "Share", width: 95, num: true, render: (r) => U.formatPct(s.totalValue ? r.value / s.totalValue : 0) },
      ],
      rows: ov.eroRanking.map((r) => Object.assign({}, r, { share: s.totalValue ? r.value / s.totalValue : 0 })),
      footerRow: {
        _rank: "", ero: "Total", qty: U.formatNum(s.totalQty),
        transactions: U.formatNum(s.totalTransactions), value: U.formatIDR(s.totalValue), share: "100,0%",
      },
    });

    window.Charts.donutGauge("dn-ov-sales", {
      ratio: salesRatio, color: pcSales.color,
      label: salesRatio !== null ? "Achievement" : "Total Sales", actualText: U.formatIDR(s.totalValue),
    });
    window.Charts.donutGauge("dn-ov-acc", {
      ratio: accRatio, color: PC.get(accRatio).key === "none" ? "#89d6cd" : PC.get(accRatio).color,
      label: "ACC", actualText: `${U.formatNum(accQty)} unit`,
    });
    window.Charts.donutGauge("dn-ov-bt", {
      ratio: btRatio !== null ? btRatio : (devQty > 0 ? btQty / devQty : null),
      color: btRatio !== null ? PC.get(btRatio).color : "#a8d94d",
      label: btRatio !== null ? "Bolttech" : "%AR Bolttech", actualText: `${U.formatNum(btQty)} polis`,
    });
    window.Charts.donutGauge("dn-ov-op", {
      ratio: opRatio !== null ? opRatio : (devQty > 0 ? opQty / devQty : null),
      color: opRatio !== null ? PC.get(opRatio).color : "#e88491",
      label: opRatio !== null ? "Operator" : "%AR Operator", actualText: `${U.formatNum(opQty)} unit`,
    });

    W.animateCounters(container);
  }

  /* =========================================================
     KALENDER & DETAIL PERFORMA HARIAN (Single-Date Fetch + Cache!)
     ========================================================= */
  async function loadDailyView({ forceRefresh = false, silent = false } = {}) {
    const container = el("content-area");
    if (!S.calendar.selectedDate && S.meta && S.meta.dateMax) {
      S.calendar.selectedDate = S.meta.dateMax;
      S.calendar.year = Number(S.meta.dateMax.slice(0, 4));
      S.calendar.month = Number(S.meta.dateMax.slice(5, 7));
    }
    if (!S.calendar.selectedDate) {
      // Ambil metadata minimal sekali bila user langsung buka #daily
      try {
        const dash = await window.Api.getDashboard(S.filters, false);
        S.dashboard = dash; S.meta = dash.meta;
        populateFilterOptions(dash.meta);
      } catch (err) {
        container.innerHTML = `<div class="empty-state"><p class="empty-title">Gagal memuat metadata kalender</p><p>${U.escapeHtml(err.message)}</p></div>`;
        return;
      }
    }

    if (!silent) {
      showAlert("global-error", "");
      if (!S.calendar.monthData) showSkeleton(container);
    }
    setLoading(true);
    setSyncStatus("loading", "Memuat kalender...");

    try {
      const [monthData, detail] = await Promise.all([
        window.Api.getCalendarMonth(S.calendar.year, S.calendar.month, S.filters.excludeAnomalies, forceRefresh),
        window.Api.getDailyDetail(S.calendar.selectedDate, S.filters.excludeAnomalies, forceRefresh),
      ]);
      S.calendar.monthData = monthData;
      S.calendar.dailyDetail = detail;
      S.lastUpdated = detail.fetchedAt || new Date().toISOString();
      setSyncStatus("ok", U.formatTimestampWITA(S.lastUpdated));
      renderDailyShell(container);
    } catch (err) {
      setSyncStatus("err", "Gagal memperbarui");
      showAlert("global-error", err.message || "Gagal memuat kalender harian.", "error");
    } finally {
      setLoading(false);
    }
  }

  async function selectCalendarDate(iso) {
    if (!U.isValidISODate(iso)) return;
    S.calendar.selectedDate = iso;
    S.calendar.loadingDetail = true;
    const selectedYear = Number(iso.slice(0, 4));
    const selectedMonth = Number(iso.slice(5, 7));
    if (selectedYear !== S.calendar.year || selectedMonth !== S.calendar.month) {
      changeCalendarMonth(selectedYear, selectedMonth);
    }
    const requestVersion = (S.calendar.detailRequestVersion || 0) + 1;
    S.calendar.detailRequestVersion = requestVersion;
    // Highlight instant di DOM tanpa reload seluruh halaman!
    document.querySelectorAll(".cal-cell[data-cal-date]").forEach((btn) => {
      btn.classList.toggle("selected", btn.dataset.calDate === iso);
    });
    const detailHost = el("daily-detail-host");
    if (detailHost) detailHost.innerHTML = `<div class="skeleton skel-panel"></div>`;
    try {
      const detail = await window.Api.getDailyDetail(iso, S.filters.excludeAnomalies, false);
      if (requestVersion !== S.calendar.detailRequestVersion || S.calendar.selectedDate !== iso) return;
      S.calendar.dailyDetail = detail;
      if (detailHost) renderDailyDetailPanel(detailHost, detail);
    } catch (err) {
      if (requestVersion === S.calendar.detailRequestVersion && detailHost) {
        detailHost.innerHTML = `<div class="alert alert-error">${U.escapeHtml(err.message)}</div>`;
      }
    } finally {
      if (requestVersion === S.calendar.detailRequestVersion) S.calendar.loadingDetail = false;
    }
  }

  async function changeCalendarMonth(year, month) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return;
    S.calendar.year = year;
    S.calendar.month = month;
    S.calendar.loadingMonth = true;
    const requestVersion = (S.calendar.monthRequestVersion || 0) + 1;
    S.calendar.monthRequestVersion = requestVersion;
    const calHost = el("calendar-host");
    if (calHost) calHost.innerHTML = `<div class="skeleton skel-panel"></div>`;
    try {
      const mData = await window.Api.getCalendarMonth(year, month, S.filters.excludeAnomalies, false);
      if (requestVersion !== S.calendar.monthRequestVersion || S.calendar.year !== year || S.calendar.month !== month) return;
      S.calendar.monthData = mData;
      if (calHost) {
        W.CalendarWidget.render(calHost, {
          year, month,
          selectedDate: S.calendar.selectedDate,
          monthData: mData,
          onMonthChange: changeCalendarMonth,
          onSelectDate: selectCalendarDate,
        });
      }
    } catch (err) {
      if (requestVersion === S.calendar.monthRequestVersion && calHost) {
        calHost.innerHTML = `<div class="alert alert-error">${U.escapeHtml(err.message)}</div>`;
      }
    } finally {
      if (requestVersion === S.calendar.monthRequestVersion) S.calendar.loadingMonth = false;
    }
  }

  function renderDailyShell(container) {
    container.innerHTML = `
      <div class="daily-split">
        <div class="panel">
          <div class="panel-header bordered">
            <div>
              <h2 class="panel-title">Kalender Performa</h2>
              <p class="panel-subtitle">Klik tanggal untuk melihat detail harian</p>
            </div>
          </div>
          <div class="panel-body" id="calendar-host"></div>
        </div>
        <div id="daily-detail-host" style="display:flex;flex-direction:column;gap:14px;"></div>
      </div>
    `;

    W.CalendarWidget.render(el("calendar-host"), {
      year: S.calendar.year,
      month: S.calendar.month,
      selectedDate: S.calendar.selectedDate,
      monthData: S.calendar.monthData,
      onMonthChange: changeCalendarMonth,
      onSelectDate: selectCalendarDate,
    });
    renderDailyDetailPanel(el("daily-detail-host"), S.calendar.dailyDetail);
  }

  function renderDailyDetailPanel(host, d) {
    if (!host) return;
    if (!d || !d.focusHasData) {
      host.innerHTML = `
        <div class="empty-state">
          <p class="empty-title">Belum ada data pada ${U.formatDateID(d ? d.date : S.calendar.selectedDate)}</p>
          <p>Pilih tanggal bertanda titik pada kalender untuk melihat laporan harian aktual dari Google Sheets.</p>
        </div>`;
      return;
    }

    const s = d.summary;
    const pcSales = PC.get(s.achievement);
    const targetTxt = s.target
      ? `${U.formatIDR(s.target)}${s.targetSource === "PRORATED_MONTHLY" ? " (prorata)" : ""}`
      : "Belum diatur";

    host.innerHTML = `
      <div class="panel">
        <div class="panel-header bordered">
          <div>
            <h2 class="panel-title">Daily Performance — ${U.formatDateID(d.date)}</h2>
            <p class="panel-subtitle">${U.escapeHtml(d.scopeLabel)} · ${U.formatNum(s.totalTransactions)} transaksi · ${U.formatNum(s.totalQty)} unit</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="daily-print-btn">${ICONS.print}<span>Cetak Laporan A4</span></button>
        </div>
        <div class="panel-body">
          <div class="donut-grid">
            ${donutCardHtml(
              "dn-dd-sales",
              "Daily Sales",
              s.achievement !== null ? U.formatPct(s.achievement, 0) : U.formatCompactIDR(s.totalValue),
              s.achievement !== null ? "vs target" : "aktual",
              s.achievement,
              `Target: <strong>${targetTxt}</strong>`
            )}
            ${donutCardHtml(
              "dn-dd-acc",
              "ACC Harian",
              d.categories.acc.achievement !== null ? U.formatPct(d.categories.acc.achievement, 0) : U.formatNum(d.categories.acc.qty),
              d.categories.acc.achievement !== null ? "tercapai" : "unit",
              d.categories.acc.achievement,
              `Value: <strong>${U.formatCompactIDR(d.categories.acc.value)}</strong>`
            )}
            ${donutCardHtml(
              "dn-dd-bt",
              "Bolttech Harian",
              d.categories.bolttech.achievement !== null ? U.formatPct(d.categories.bolttech.achievement, 0) : U.formatPct(d.categories.bolttech.ar, 0),
              d.categories.bolttech.achievement !== null ? "tercapai" : "%AR",
              d.categories.bolttech.achievement,
              `<strong>${U.formatNum(d.categories.bolttech.qty)}</strong> polis · ${U.formatCompactIDR(d.categories.bolttech.value)}`
            )}
            ${donutCardHtml(
              "dn-dd-op",
              "Operator Harian",
              d.categories.operator.achievement !== null ? U.formatPct(d.categories.operator.achievement, 0) : U.formatPct(d.categories.operator.ar, 0),
              d.categories.operator.achievement !== null ? "tercapai" : "%AR",
              d.categories.operator.achievement,
              `<strong>${U.formatNum(d.categories.operator.qty)}</strong> unit · ${U.formatCompactIDR(d.categories.operator.value)}`
            )}
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header bordered">
          <div>
            <h2 class="panel-title">Ranking &amp; Kontribusi ERO — ${U.formatDateID(d.date)}</h2>
            <p class="panel-subtitle">Rincian device, ACC, Bolttech, operator &amp; share harian</p>
          </div>
        </div>
        <div id="dd-ero-table"></div>
      </div>
    `;

    el("daily-print-btn").addEventListener("click", () => {
      openPrintModal(d.date, window.Auth.isAdmin() ? "STORE" : S.user.eroName);
    });

    W.TableEnhancer.mount(el("dd-ero-table"), {
      tableId: "daily-ero-detail",
      defaultSortKey: "value",
      highlightFn: (r) => S.user.eroName && r.ero === S.user.eroName,
      columns: [
        { key: "_rank", label: "Rank", width: 62, sortable: false, render: (_r, i) => `<span class="rank-pill ${U.rankClass(i + 1)}">${i + 1}</span>` },
        { key: "ero", label: "ERO", width: 118, render: (r) => `<strong>${U.escapeHtml(r.ero)}</strong>` },
        { key: "transactions", label: "Tx", width: 62, num: true, render: (r) => U.formatNum(r.transactions) },
        { key: "devQty", label: "Dev", width: 62, num: true, render: (r) => U.formatNum(r.devQty) },
        { key: "accQty", label: "ACC", width: 62, num: true, render: (r) => U.formatNum(r.accQty) },
        { key: "btQty", label: "BT", width: 58, num: true, render: (r) => U.formatNum(r.btQty) },
        { key: "opQty", label: "Op", width: 58, num: true, render: (r) => U.formatNum(r.opQty) },
        { key: "value", label: "Sales", width: 145, num: true, render: (r) => U.formatIDR(r.value) },
        { key: "achievement", label: "Status", width: 135, num: true, render: (r) => PC.pillHtml(r.achievement) },
      ],
      rows: d.eroRanking,
    });

    window.Charts.donutGauge("dn-dd-sales", { ratio: s.achievement, color: pcSales.color, label: "Daily Sales", actualText: U.formatIDR(s.totalValue) });
    window.Charts.donutGauge("dn-dd-acc", { ratio: d.categories.acc.achievement, color: PC.get(d.categories.acc.achievement).key === "none" ? "#4c93ff" : PC.get(d.categories.acc.achievement).color, label: "ACC", actualText: `${U.formatNum(d.categories.acc.qty)} unit` });
    window.Charts.donutGauge("dn-dd-bt", { ratio: d.categories.bolttech.achievement !== null ? d.categories.bolttech.achievement : d.categories.bolttech.ar, color: d.categories.bolttech.achievement !== null ? PC.get(d.categories.bolttech.achievement).color : "#a78bfa", label: "Bolttech", actualText: `${U.formatNum(d.categories.bolttech.qty)} polis` });
    window.Charts.donutGauge("dn-dd-op", { ratio: d.categories.operator.achievement !== null ? d.categories.operator.achievement : d.categories.operator.ar, color: d.categories.operator.achievement !== null ? PC.get(d.categories.operator.achievement).color : "#f97316", label: "Operator", actualText: `${U.formatNum(d.categories.operator.qty)} unit` });
  }

  /* =========================================================
     MENU 1 — PENCAPAIAN SAYA
     ========================================================= */
  function renderPencapaian(container) {
    const p = S.dashboard.pencapaian;
    if (!p || !p.summary || p.summary.rowCount === 0) {
      container.innerHTML = `<div class="empty-state"><p class="empty-title">Data pencapaian belum tersedia</p></div>`;
      return;
    }
    const s = p.summary;
    const tRatio = p.target && p.target.salesTarget ? p.target.achievement : null;
    const pcT = PC.get(tRatio);

    container.innerHTML = `
      <div class="grid-2">
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Ringkasan Pencapaian</h2>
              <p class="panel-subtitle">${U.escapeHtml(p.scopeLabel)}${p.personalRank ? ` · Rank #${p.personalRank}/${p.totalStoreEro}` : ""}</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="p-print-btn">${ICONS.print}<span>Cetak</span></button>
          </div>
          <div class="panel-body" style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;justify-content:center;">
            <div class="donut-canvas-wrap lg">
              <canvas id="dn-p-target"></canvas>
              <div class="donut-center">
                <div class="donut-center-val">${tRatio !== null ? U.formatPct(tRatio, 0) : U.formatCompactIDR(s.totalValue)}</div>
                <div class="donut-center-sub">${tRatio !== null ? pcT.label : "aktual"}</div>
              </div>
            </div>
            <div style="flex:1;min-width:190px;display:flex;flex-direction:column;gap:8px;">
              ${PC.pillHtml(tRatio)}
              <div style="font-size:21px;font-weight:800;">${U.formatIDR(s.totalValue)}</div>
              <div class="muted-text" style="font-size:12.2px;">${U.formatNum(s.totalTransactions)} transaksi · ${U.formatNum(s.totalQty)} unit · Device ${U.formatCompactIDR(p.deviceSales.value)}</div>
              <div class="muted-text" style="font-size:12px;">${p.target ? `Target: ${U.formatIDR(p.target.salesTarget)}` : "Data target belum tersedia"}</div>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Distribusi Kategori Produk</h2>
              <p class="panel-subtitle">iPhone, iPad, Mac, AirPods, Watch, ACC, Bolttech &amp; Operator</p>
            </div>
          </div>
          <div class="panel-body">
            <div class="donut-canvas-wrap wide"><canvas id="dn-p-lines"></canvas></div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header bordered"><h2 class="panel-title">Rincian Sales per Kategori</h2></div>
        <div class="panel-body">
          <div class="cat-chip-grid">
            ${(p.productLines || []).map((item) => `
              <div class="cat-chip">
                <span class="cat-chip-name">${U.escapeHtml(item.label)}</span>
                <span class="cat-chip-val">${U.formatCompactIDR(item.value)}</span>
                <span class="cat-chip-qty">${U.formatNum(item.qty)} unit · ${U.formatIDR(item.value)}</span>
              </div>`).join("")}
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header bordered"><h2 class="panel-title">Ranking Toko iBox Gianyar</h2></div>
        <div id="p-rank-table-host"></div>
      </div>
    `;

    el("p-print-btn").addEventListener("click", () => {
      openPrintModal(S.meta?.dateMax, window.Auth.isAdmin() ? "STORE" : S.user.eroName);
    });

    W.TableEnhancer.mount(el("p-rank-table-host"), {
      tableId: "pencapaian-store-rank",
      defaultSortKey: "value",
      highlightFn: (r) => S.user.eroName && r.ero === S.user.eroName,
      columns: [
        { key: "_rank", label: "Rank", width: 70, sortable: false, render: (_r, i) => `<span class="rank-pill ${U.rankClass(i + 1)}">${i + 1}</span>` },
        { key: "ero", label: "ERO", width: 150, render: (r) => `<strong>${U.escapeHtml(r.ero)}</strong>${S.user.eroName && r.ero === S.user.eroName ? ` <span class="badge badge-accent">Saya</span>` : ""}` },
        { key: "qty", label: "Qty", width: 90, num: true, render: (r) => U.formatNum(r.qty) },
        { key: "deviceQty", label: "Device", width: 90, num: true, render: (r) => U.formatNum(r.deviceQty) },
        { key: "value", label: "Sales", width: 180, num: true, render: (r) => U.formatIDR(r.value) },
      ],
      rows: p.storeRanking || [],
    });

    window.Charts.donutGauge("dn-p-target", { ratio: tRatio, color: pcT.color, label: "Pencapaian", actualText: U.formatIDR(s.totalValue) });
    window.Charts.donutBreakdown("dn-p-lines", (p.productLines || []).slice(0, 7).map((x) => ({ label: x.label, value: x.value })), true, "right");
  }

  /* =========================================================
     MENU 2 — PROMO IBOX
     ========================================================= */
  function renderPromo(container) {
    const pr = S.dashboard.promo;
    container.innerHTML = `
      <div class="alert alert-info">
        <strong>Keterangan Data Promo:</strong> Sheet katalog promo iBox belum tersedia di sumber. Data di bawah murni dari <code>PROMOTOR BRAND</code>, <code>PROMOTOR NAME</code>, <code>Payment Issuer</code>, dan <code>JANJIAN / WALKIN</code>.
      </div>
      <div class="grid-2">
        <div class="panel">
          <div class="panel-header"><h2 class="panel-title">Komposisi Financing / Promotor Brand</h2></div>
          <div class="panel-body">
            ${pr && pr.byBrand.length ? `<div class="donut-canvas-wrap wide"><canvas id="dn-promo-brand"></canvas></div>` : `<p class="muted-text">Data Promotor Brand belum tersedia pada periode ini.</p>`}
          </div>
        </div>
        <div class="panel">
          <div class="panel-header"><h2 class="panel-title">Komposisi Kunjungan (Janjian vs Walkin)</h2></div>
          <div class="panel-body">
            ${pr && pr.byVisitType.length ? `<div class="donut-canvas-wrap wide"><canvas id="dn-promo-visit"></canvas></div>` : `<p class="muted-text">Data belum tersedia pada periode ini.</p>`}
          </div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header bordered"><h2 class="panel-title">Top Metode Pembayaran (Payment Issuer)</h2></div>
        <div id="promo-pay-host"></div>
      </div>
    `;
    if (pr && pr.byBrand.length) window.Charts.donutBreakdown("dn-promo-brand", pr.byBrand, true, "right");
    if (pr && pr.byVisitType.length) window.Charts.donutBreakdown("dn-promo-visit", pr.byVisitType, true, "right");
    W.TableEnhancer.mount(el("promo-pay-host"), {
      tableId: "promo-payment",
      defaultSortKey: "value",
      columns: [
        { key: "label", label: "Payment Issuer", width: 280 },
        { key: "qty", label: "Qty", width: 85, num: true, render: (r) => U.formatNum(r.qty) },
        { key: "transactions", label: "Transaksi", width: 100, num: true, render: (r) => U.formatNum(r.transactions) },
        { key: "value", label: "Value", width: 170, num: true, render: (r) => U.formatIDR(r.value) },
      ],
      rows: pr?.byPayment || [],
    });
  }

  /* =========================================================
     MENU 3 — RANKING ACC
     ========================================================= */
  function renderAcc(container) {
    const acc = S.dashboard.acc;
    if (!acc || !acc.ranking.length) {
      container.innerHTML = `<div class="empty-state"><p class="empty-title">Data penjualan ACC belum tersedia</p></div>`;
      return;
    }
    const t = acc.totals;
    container.innerHTML = `
      <div class="grid-2">
        <div class="panel">
          <div class="panel-header"><h2 class="panel-title">Komposisi Sub-Kategori ACC (Unit)</h2></div>
          <div class="panel-body"><div class="donut-canvas-wrap wide"><canvas id="dn-acc-mix"></canvas></div></div>
        </div>
        <div class="panel">
          <div class="panel-header"><h2 class="panel-title">Kontribusi ACC per ERO (Value)</h2></div>
          <div class="panel-body"><div class="donut-canvas-wrap wide"><canvas id="dn-acc-ero"></canvas></div></div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header bordered"><h2 class="panel-title">Tabel Ranking ACC iBox Gianyar</h2><span class="badge badge-neutral">Total: ${U.formatNum(t.qty)} unit · ${U.formatIDR(t.value)}</span></div>
        <div id="acc-table-host"></div>
      </div>
    `;
    window.Charts.donutBreakdown("dn-acc-mix", [
      { label: "ACC Original", value: t.origQty, color: "#4c93ff" },
      { label: "ACC 3rd Party", value: t.thirdQty, color: "#a78bfa" },
      { label: "Private Label", value: t.privateQty, color: "#f97316" },
      { label: "Lifestyle", value: t.lifestyleQty, color: "#22c55e" },
      { label: "Lainnya*", value: t.otherAccQty || 0, color: "#64748b" },
    ], false, "right");
    window.Charts.donutBreakdown("dn-acc-ero", acc.ranking.map((r) => ({ label: r.ero, value: r.value })), true, "right");
    W.TableEnhancer.mount(el("acc-table-host"), {
      tableId: "ranking-acc",
      defaultSortKey: "value",
      highlightFn: (r) => S.user.eroName && r.ero === S.user.eroName,
      columns: [
        { key: "_rank", label: "Rank", width: 64, sortable: false, render: (_r, i) => `<span class="rank-pill ${U.rankClass(i + 1)}">${i + 1}</span>` },
        { key: "ero", label: "ERO", width: 120, render: (r) => `<strong>${U.escapeHtml(r.ero)}</strong>` },
        { key: "qty", label: "Total Qty", width: 92, num: true, render: (r) => `<strong>${U.formatNum(r.qty)}</strong>` },
        { key: "origQty", label: "Original", width: 85, num: true, render: (r) => U.formatNum(r.origQty) },
        { key: "thirdQty", label: "3rd Party", width: 90, num: true, render: (r) => U.formatNum(r.thirdQty) },
        { key: "privateQty", label: "Private", width: 82, num: true, render: (r) => U.formatNum(r.privateQty) },
        { key: "lifestyleQty", label: "Lifestyle", width: 88, num: true, render: (r) => U.formatNum(r.lifestyleQty) },
        { key: "arOriginal", label: "%AR Ori", width: 86, num: true, render: (r) => (r.deviceQty > 0 ? U.formatPct(r.arOriginal) : "—") },
        { key: "value", label: "Total Value", width: 155, num: true, render: (r) => U.formatIDR(r.value) },
      ],
      rows: acc.ranking,
      footerRow: {
        _rank: "", ero: "Grand Total", qty: U.formatNum(t.qty), origQty: U.formatNum(t.origQty),
        thirdQty: U.formatNum(t.thirdQty), privateQty: U.formatNum(t.privateQty), lifestyleQty: U.formatNum(t.lifestyleQty),
        arOriginal: t.deviceQty > 0 ? U.formatPct(t.origQty / t.deviceQty) : "—", value: U.formatIDR(t.value),
      },
    });
  }

  /* =========================================================
     MENU 4 — RANKING BOLTTECH
     ========================================================= */
  function renderBolttech(container) {
    const bt = S.dashboard.bolttech;
    if (!bt || !bt.ranking.length) {
      container.innerHTML = `<div class="empty-state"><p class="empty-title">Data penjualan Bolttech belum tersedia</p></div>`;
      return;
    }
    const t = bt.totals;
    container.innerHTML = `
      <div class="grid-2">
        <div class="panel">
          <div class="panel-header"><h2 class="panel-title">Mix Tenor 12 Bulan vs 24 Bulan</h2></div>
          <div class="panel-body"><div class="donut-canvas-wrap wide"><canvas id="dn-bt-mix"></canvas></div></div>
        </div>
        <div class="panel">
          <div class="panel-header"><h2 class="panel-title">Distribusi Value Bolttech per ERO</h2></div>
          <div class="panel-body"><div class="donut-canvas-wrap wide"><canvas id="dn-bt-ero"></canvas></div></div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header bordered"><h2 class="panel-title">Tabel Ranking Bolttech</h2><span class="badge badge-neutral">${U.formatNum(t.qty)} polis · %AR ${t.deviceQty > 0 ? U.formatPct(t.qty / t.deviceQty) : "—"}</span></div>
        <div id="bt-table-host"></div>
      </div>
    `;
    window.Charts.donutBreakdown("dn-bt-mix", [
      { label: "12 Bulan", value: t.qty12, color: "#4c93ff" },
      { label: "24 Bulan", value: t.qty24, color: "#22c55e" },
      { label: "Lainnya", value: t.qtyOther, color: "#64748b" },
    ], false, "right");
    window.Charts.donutBreakdown("dn-bt-ero", bt.ranking.map((r) => ({ label: r.ero, value: r.value })), true, "right");
    W.TableEnhancer.mount(el("bt-table-host"), {
      tableId: "ranking-bolttech",
      defaultSortKey: "value",
      highlightFn: (r) => S.user.eroName && r.ero === S.user.eroName,
      columns: [
        { key: "_rank", label: "Rank", width: 64, sortable: false, render: (_r, i) => `<span class="rank-pill ${U.rankClass(i + 1)}">${i + 1}</span>` },
        { key: "ero", label: "ERO", width: 120, render: (r) => `<strong>${U.escapeHtml(r.ero)}</strong>` },
        { key: "qty", label: "Total Qty", width: 90, num: true, render: (r) => `<strong>${U.formatNum(r.qty)}</strong>` },
        { key: "qty12", label: "12 Bln", width: 78, num: true, render: (r) => U.formatNum(r.qty12) },
        { key: "qty24", label: "24 Bln", width: 78, num: true, render: (r) => U.formatNum(r.qty24) },
        { key: "ar", label: "%AR", width: 82, num: true, render: (r) => (r.deviceQty > 0 ? U.formatPct(r.ar) : "—") },
        { key: "value", label: "Value", width: 160, num: true, render: (r) => U.formatIDR(r.value) },
      ],
      rows: bt.ranking,
      footerRow: { _rank: "", ero: "Grand Total", qty: U.formatNum(t.qty), qty12: U.formatNum(t.qty12), qty24: U.formatNum(t.qty24), ar: t.deviceQty > 0 ? U.formatPct(t.qty / t.deviceQty) : "—", value: U.formatIDR(t.value) },
    });
  }

  /* =========================================================
     MENU 5 — RANKING OPERATOR
     ========================================================= */
  function renderOperator(container) {
    const op = S.dashboard.operator;
    if (!op || !op.ranking.length) {
      container.innerHTML = `<div class="empty-state"><p class="empty-title">Data penjualan operator belum tersedia</p></div>`;
      return;
    }
    const t = op.totals;
    container.innerHTML = `
      <div class="grid-2">
        <div class="panel">
          <div class="panel-header"><h2 class="panel-title">Komposisi Operator (Unit)</h2></div>
          <div class="panel-body"><div class="donut-canvas-wrap wide"><canvas id="dn-op-mix"></canvas></div></div>
        </div>
        <div class="panel">
          <div class="panel-header"><h2 class="panel-title">Kontribusi Operator per ERO (Qty)</h2></div>
          <div class="panel-body"><div class="donut-canvas-wrap wide"><canvas id="dn-op-ero"></canvas></div></div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-header bordered"><h2 class="panel-title">Tabel Ranking Operator</h2><span class="badge badge-neutral">${U.formatNum(t.qty)} unit · ${U.formatIDR(t.value)}</span></div>
        <div id="op-table-host"></div>
      </div>
    `;
    window.Charts.donutBreakdown("dn-op-mix", [
      { label: "Telkomsel", value: t.tselQty, color: "#ef4444" },
      { label: "Indosat", value: t.isatQty, color: "#eab308" },
      { label: "XL", value: t.xlQty, color: "#4c93ff" },
    ], false, "right");
    window.Charts.donutBreakdown("dn-op-ero", op.ranking.map((r) => ({ label: r.ero, value: r.qty })), false, "right");
    W.TableEnhancer.mount(el("op-table-host"), {
      tableId: "ranking-operator",
      defaultSortKey: "qty",
      highlightFn: (r) => S.user.eroName && r.ero === S.user.eroName,
      columns: [
        { key: "_rank", label: "Rank", width: 64, sortable: false, render: (_r, i) => `<span class="rank-pill ${U.rankClass(i + 1)}">${i + 1}</span>` },
        { key: "ero", label: "ERO", width: 120, render: (r) => `<strong>${U.escapeHtml(r.ero)}</strong>` },
        { key: "qty", label: "Total Qty", width: 90, num: true, render: (r) => `<strong>${U.formatNum(r.qty)}</strong>` },
        { key: "tselQty", label: "Telkomsel", width: 95, num: true, render: (r) => U.formatNum(r.tselQty) },
        { key: "isatQty", label: "Indosat", width: 88, num: true, render: (r) => U.formatNum(r.isatQty) },
        { key: "xlQty", label: "XL", width: 68, num: true, render: (r) => U.formatNum(r.xlQty) },
        { key: "share", label: "Kontribusi", width: 96, num: true, render: (r) => (t.qty > 0 ? U.formatPct(r.qty / t.qty) : "—") },
        { key: "value", label: "Value", width: 155, num: true, render: (r) => U.formatIDR(r.value) },
      ],
      rows: op.ranking.map((r) => Object.assign({}, r, { share: t.qty > 0 ? r.qty / t.qty : 0 })),
      footerRow: { _rank: "", ero: "Grand Total", qty: U.formatNum(t.qty), tselQty: U.formatNum(t.tselQty), isatQty: U.formatNum(t.isatQty), xlQty: U.formatNum(t.xlQty), share: "100,0%", value: U.formatIDR(t.value) },
    });
  }

  /* =========================================================
     MENU 6 — KOMUNITAS ERO
     ========================================================= */
  function renderKomunitas(container) {
    const km = S.dashboard.komunitas;
    container.innerHTML = `
      <div class="alert alert-info"><strong>Informasi Aktivitas Komunitas:</strong> Data feed aktivitas belum tersedia di spreadsheet sumber. Menampilkan data aktual roster ERO, CSI, G. Review &amp; jumlah transaksi manual pending (tanpa PII).</div>
      <div class="kpi-grid">
        <div class="kpi-card"><div class="icon-chip chip-blue">${ICONS.target}</div><div class="kpi-label">Toko</div><div class="kpi-value">iBox Gianyar</div><div class="kpi-meta">Store X162 · WITA</div></div>
        <div class="kpi-card"><div class="icon-chip chip-green">${ICONS.users}</div><div class="kpi-label">ERO pada Periode</div><div class="kpi-value">${U.formatNum(km?.roster?.length || 0)}</div><div class="kpi-meta">Sesuai filter aktif</div></div>
        <div class="kpi-card"><div class="icon-chip chip-purple">${ICONS.tx}</div><div class="kpi-label">G. Review</div><div class="kpi-value">${U.formatNum(km?.gReviewCount || 0)}</div><div class="kpi-meta">Mulai Desember 2026</div></div>
        <div class="kpi-card"><div class="icon-chip chip-orange">${ICONS.calendar}</div><div class="kpi-label">Manual Pending</div><div class="kpi-value">${U.formatNum(km?.manualPendingCount || 0)}</div><div class="kpi-meta">Agregat baris (tanpa PII)</div></div>
      </div>
      <div class="panel">
        <div class="panel-header bordered"><h2 class="panel-title">Roster &amp; Indikator Operasional ERO</h2></div>
        <div id="km-table-host"></div>
      </div>
    `;
    W.TableEnhancer.mount(el("km-table-host"), {
      tableId: "komunitas-roster",
      defaultSortKey: "transactions",
      columns: [
        { key: "ero", label: "ERO", width: 140, render: (r) => `<strong>${U.escapeHtml(r.ero)}</strong>` },
        { key: "transactions", label: "Transaksi", width: 100, num: true, render: (r) => U.formatNum(r.transactions) },
        { key: "walkin", label: "Walkin", width: 85, num: true, render: (r) => U.formatNum(r.walkin) },
        { key: "janjian", label: "Janjian", width: 85, num: true, render: (r) => U.formatNum(r.janjian) },
        { key: "csiYes", label: "CSI=1", width: 78, num: true, render: (r) => U.formatNum(r.csiYes) },
        { key: "gReview", label: "G. Review", width: 92, num: true, render: (r) => U.formatNum(r.gReview) },
        { key: "lastDate", label: "Aktivitas Terakhir", width: 145, render: (r) => U.formatDateID(r.lastDate) },
      ],
      rows: km?.roster || [],
    });
  }

  /* =========================================================
     PRINT REPORT MODAL (ADMIN & ERO — TERVALIDASI BACKEND)
     ========================================================= */
  function openPrintModal(defaultDate, defaultScope) {
    const modal = el("print-modal");
    const dateInp = el("print-date-input");
    const scopeSel = el("print-scope-select");
    const scopeGroup = el("print-scope-group");
    const isAdmin = window.Auth.isAdmin();

    dateInp.value = defaultDate || S.calendar.selectedDate || S.meta?.dateMax || new Date().toISOString().slice(0, 10);

    if (isAdmin) {
      scopeGroup.classList.remove("hidden");
      const eros = (S.meta && S.meta.eros) || [];
      scopeSel.innerHTML = `<option value="STORE">Seluruh Toko (iBox Gianyar)</option>` + eros.map((e) => `<option value="${U.escapeHtml(e)}">ERO: ${U.escapeHtml(e)}</option>`).join("");
      scopeSel.value = defaultScope && defaultScope !== "STORE" && eros.includes(defaultScope) ? defaultScope : "STORE";
    } else {
      scopeGroup.classList.add("hidden");
      scopeSel.innerHTML = `<option value="${U.escapeHtml(S.user.eroName || "")}">Pribadi: ${U.escapeHtml(S.user.eroName || "")}</option>`;
    }

    showAlert("print-modal-error", "");
    modal.classList.remove("hidden");
    loadPrintPreview();
  }

  async function loadPrintPreview() {
    const preview = el("print-modal-preview");
    const date = el("print-date-input").value;
    const scope = window.Auth.isAdmin() ? el("print-scope-select").value : (S.user.eroName || "");
    const orient = el("print-orient-select").value;
    document.body.classList.toggle("print-landscape", orient === "landscape");
    showAlert("print-modal-error", "");
    preview.innerHTML = `<div class="skeleton skel-panel"></div>`;
    try {
      const data = await window.Api.getPrintReport(date, scope, S.filters.excludeAnomalies);
      const html = W.PrintReport.buildHtml(data);
      preview.innerHTML = html;
      el("print-report-root").innerHTML = html;
    } catch (err) {
      preview.innerHTML = "";
      showAlert("print-modal-error", err.message || "Gagal memuat laporan cetak.", "error");
    }
  }

  /* =========================================================
     ADMIN SETTINGS (Akun, Target Harian/Bulanan, Kualitas Data)
     ========================================================= */
  async function loadAdminView() {
    if (!window.Auth.isAdmin()) return;
    const container = el("content-area");
    showSkeleton(container);
    setLoading(true);
    try {
      const [users, targets, dq] = await Promise.all([
        window.Api.adminListUsers(),
        window.Api.adminGetTargets(),
        window.Api.adminGetDataQuality(),
      ]);
      S.adminUsers = users || [];
      S.adminTargets = targets || {};
      S.adminDataQuality = dq || { anomalies: [], unmappedCount: 0, overlapDeduped: 0 };
      renderAdminView(container);
    } catch (err) {
      showAlert("global-error", err.message || "Gagal memuat pengaturan admin.", "error");
    } finally {
      setLoading(false);
    }
  }

  function renderAdminView(container) {
    const tab = S.adminTab || "users";
    const eros = (S.meta && S.meta.eros) || [];
    let bodyHtml = "";

    if (tab === "users") {
      bodyHtml = `
        <div class="panel">
          <div class="panel-header bordered"><div><h2 class="panel-title">Tambah / Perbarui Akun</h2><p class="panel-subtitle">Password di-hash SHA-256 salted di PropertiesService.</p></div></div>
          <div class="panel-body">
            <form id="admin-user-form" class="form-grid">
              <div class="field-group"><label for="u-username">Username</label><input id="u-username" required placeholder="mis. eka" /></div>
              <div class="field-group"><label for="u-display">Nama Lengkap</label><input id="u-display" required placeholder="mis. Eka" /></div>
              <div class="field-group"><label for="u-role">Role</label><select id="u-role"><option value="ERO">ERO (Sales)</option><option value="ADMIN">ADMIN (Leader Store)</option></select></div>
              <div class="field-group"><label for="u-ero">ERO Name</label><input id="u-ero" list="ero-list" placeholder="mis. EKA" /><datalist id="ero-list">${eros.map((e) => `<option value="${U.escapeHtml(e)}"></option>`).join("")}</datalist></div>
              <div class="field-group"><label for="u-pass">Password</label><input id="u-pass" type="password" autocomplete="new-password" placeholder="Min. 8 karakter" /></div>
              <button type="submit" class="btn btn-primary">Simpan Akun</button>
            </form>
            <div id="admin-user-msg" class="alert hidden" style="margin-top:12px;"></div>
          </div>
        </div>
        <div class="panel"><div class="panel-header bordered"><h2 class="panel-title">Daftar Akun Terdaftar</h2></div><div id="admin-users-table"></div></div>`;
    } else if (tab === "targets") {
      const t = S.adminTargets || {};
      const eroTargets = t.eroTargets || {};
      const eroDaily = t.eroDailyTargets || {};
      bodyHtml = `
        <div class="panel">
          <div class="panel-header bordered"><div><h2 class="panel-title">Konfigurasi Target Bulanan &amp; Harian</h2><p class="panel-subtitle">Dipakai otomatis untuk Donut Chart &amp; Dynamic Performance Colors (tidak mengubah spreadsheet).</p></div></div>
          <div class="panel-body">
            <form id="admin-target-form" style="display:flex;flex-direction:column;gap:16px;">
              <div class="form-grid">
                <div class="field-group"><label for="t-store-sales">Target Sales Toko / Bulan (Rp)</label><input id="t-store-sales" type="number" min="0" value="${t.storeMonthlySales || ""}" /></div>
                <div class="field-group"><label for="t-store-daily">Target Sales Toko / Hari (Rp)</label><input id="t-store-daily" type="number" min="0" value="${t.storeDailySales || ""}" /></div>
                <div class="field-group"><label for="t-acc-daily">Target ACC / Hari (unit)</label><input id="t-acc-daily" type="number" min="0" value="${t.accDailyQty || ""}" /></div>
                <div class="field-group"><label for="t-bt-daily">Target Bolttech / Hari (polis)</label><input id="t-bt-daily" type="number" min="0" value="${t.bolttechDailyQty || ""}" /></div>
                <div class="field-group"><label for="t-op-daily">Target Operator / Hari (unit)</label><input id="t-op-daily" type="number" min="0" value="${t.operatorDailyQty || ""}" /></div>
              </div>
              <div style="border-top:1px solid var(--glass-border);padding-top:14px;">
                <p class="muted-text" style="margin:0 0 10px;font-weight:600;">Target Sales per ERO (Bulanan &amp; Harian — Opsional)</p>
                <div class="form-grid">
                  ${eros.map((ero) => `
                    <div class="field-group"><label>${U.escapeHtml(ero)} · /Bulan (Rp)</label><input data-ero-target="${U.escapeHtml(ero)}" type="number" min="0" value="${eroTargets[ero] || ""}" placeholder="Bulanan" /></div>
                    <div class="field-group"><label>${U.escapeHtml(ero)} · /Hari (Rp)</label><input data-ero-daily="${U.escapeHtml(ero)}" type="number" min="0" value="${eroDaily[ero] || ""}" placeholder="Harian" /></div>
                  `).join("")}
                </div>
              </div>
              <div><button type="submit" class="btn btn-primary">Simpan Target</button></div>
            </form>
            <div id="admin-target-msg" class="alert hidden" style="margin-top:12px;"></div>
          </div>
        </div>`;
    } else {
      const dq = S.adminDataQuality || {};
      bodyHtml = `
        <div class="kpi-grid">
          <div class="kpi-card"><div class="icon-chip chip-orange">${ICONS.shield}</div><div class="kpi-label">Anomali Harga</div><div class="kpi-value">${U.formatNum((dq.anomalies || []).length)}</div></div>
          <div class="kpi-card"><div class="icon-chip chip-blue">${ICONS.calendar}</div><div class="kpi-label">Overlap Nov Dedup</div><div class="kpi-value">${U.formatNum(dq.overlapDeduped || 0)}</div></div>
          <div class="kpi-card"><div class="icon-chip chip-purple">${ICONS.tx}</div><div class="kpi-label">SKU Belum Ter-map</div><div class="kpi-value">${U.formatNum(dq.unmappedCount || 0)}</div></div>
          <div class="kpi-card"><div class="icon-chip chip-green">${ICONS.target}</div><div class="kpi-label">Status Sumber</div><div class="kpi-value">Read-Only</div></div>
        </div>
        <div class="panel"><div class="panel-header bordered"><h2 class="panel-title">Daftar Anomali Harga Sumber</h2></div><div id="dq-table-host"></div></div>`;
    }

    container.innerHTML = `
      <div class="admin-tabs">
        <button type="button" class="tab-btn ${tab === "users" ? "active" : ""}" data-admin-tab="users">Kelola Akun</button>
        <button type="button" class="tab-btn ${tab === "targets" ? "active" : ""}" data-admin-tab="targets">Target Penjualan</button>
        <button type="button" class="tab-btn ${tab === "quality" ? "active" : ""}" data-admin-tab="quality">Kualitas Data</button>
      </div>
      ${bodyHtml}
    `;

    container.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => { S.adminTab = btn.dataset.adminTab; renderAdminView(container); });
    });

    if (tab === "users") {
      W.TableEnhancer.mount(el("admin-users-table"), {
        tableId: "admin-users",
        columns: [
          { key: "username", label: "Username", width: 130, render: (u) => `<strong>${U.escapeHtml(u.username)}</strong>` },
          { key: "displayName", label: "Nama", width: 160 },
          { key: "role", label: "Role", width: 95, render: (u) => `<span class="badge ${u.role === "ADMIN" ? "badge-accent" : "badge-neutral"}">${U.escapeHtml(u.role)}</span>` },
          { key: "eroName", label: "ERO Name", width: 110, render: (u) => U.escapeHtml(u.eroName || "-") },
          { key: "active", label: "Status", width: 95, render: (u) => `<span class="badge ${u.active ? "badge-success" : "badge-danger"}">${u.active ? "Aktif" : "Nonaktif"}</span>` },
          { key: "_act", label: "Aksi", width: 95, sortable: false, render: (u) => u.username !== S.user.username ? `<button type="button" class="btn btn-danger btn-sm" data-delete-user="${U.escapeHtml(u.username)}">Hapus</button>` : `<span class="muted-text">Aktif</span>` },
        ],
        rows: S.adminUsers,
      });
      el("admin-user-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
          await window.Api.adminSaveUser({
            username: el("u-username").value.trim(), displayName: el("u-display").value.trim(),
            role: el("u-role").value, eroName: el("u-ero").value.trim().toUpperCase(),
            password: el("u-pass").value, active: true,
          });
          S.adminUsers = await window.Api.adminListUsers();
          renderAdminView(container);
          showAlert("admin-user-msg", "Akun berhasil disimpan.", "success");
        } catch (err) { showAlert("admin-user-msg", err.message, "error"); }
      });
      container.querySelectorAll("[data-delete-user]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const uname = btn.dataset.deleteUser;
          if (!window.confirm(`Hapus akun "${uname}"?`)) return;
          try { await window.Api.adminDeleteUser(uname); S.adminUsers = await window.Api.adminListUsers(); renderAdminView(container); }
          catch (err) { showAlert("admin-user-msg", err.message, "error"); }
        });
      });
    } else if (tab === "targets") {
      el("admin-target-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const eroTargets = {}, eroDailyTargets = {};
        container.querySelectorAll("[data-ero-target]").forEach((i) => { if (Number(i.value) > 0) eroTargets[i.dataset.eroTarget] = Number(i.value); });
        container.querySelectorAll("[data-ero-daily]").forEach((i) => { if (Number(i.value) > 0) eroDailyTargets[i.dataset.eroDaily] = Number(i.value); });
        const payload = {
          storeMonthlySales: Number(el("t-store-sales").value) || null,
          storeDailySales: Number(el("t-store-daily").value) || null,
          accDailyQty: Number(el("t-acc-daily").value) || null,
          bolttechDailyQty: Number(el("t-bt-daily").value) || null,
          operatorDailyQty: Number(el("t-op-daily").value) || null,
          eroTargets, eroDailyTargets,
        };
        try {
          await window.Api.adminSaveTargets(payload);
          S.adminTargets = payload;
          showAlert("admin-target-msg", "Target berhasil disimpan. Donut & status warna otomatis diperbarui.", "success");
        } catch (err) { showAlert("admin-target-msg", err.message, "error"); }
      });
    } else {
      W.TableEnhancer.mount(el("dq-table-host"), {
        tableId: "admin-dq",
        columns: [
          { key: "sheet", label: "Sheet", width: 100, render: (a) => `<span class="badge badge-neutral">${U.escapeHtml(a.sheet)}</span>` },
          { key: "row", label: "Baris", width: 70, num: true },
          { key: "date", label: "Tanggal", width: 110, render: (a) => U.formatDateID(a.date) },
          { key: "ero", label: "ERO", width: 85 },
          { key: "materialCode", label: "Material", width: 115, render: (a) => `<code>${U.escapeHtml(a.materialCode)}</code>` },
          { key: "description", label: "Deskripsi", width: 210 },
          { key: "value", label: "Price", width: 145, num: true, render: (a) => `<strong>${U.formatIDR(a.value)}</strong>` },
          { key: "reason", label: "Alasan", width: 200, render: (a) => `<span class="badge badge-warning">${U.escapeHtml(a.reason)}</span>` },
        ],
        rows: (S.adminDataQuality && S.adminDataQuality.anomalies) || [],
      });
    }
  }

  /* =========================================================
     EVENT BINDINGS
     ========================================================= */
  function bindEvents() {
    document.querySelectorAll(".theme-toggle-btn").forEach((b) => b.addEventListener("click", toggleTheme));

    el("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const username = el("login-username").value.trim();
      const password = el("login-password").value;
      if (!username || !password) return showAlert("login-error", "Username dan password wajib diisi.", "error");
      const btn = el("login-submit-btn");
      btn.disabled = true;
      btn.classList.add("is-loading");
      btn.innerHTML = `<span class="btn-loading-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="sr-only">Memproses login</span>`;
      showAlert("login-error", "");
      try { await window.Auth.login(username, password); showAppShell(); }
      catch (err) { showAlert("login-error", err.message || "Login gagal.", "error"); }
      finally {
        btn.disabled = false;
        btn.classList.remove("is-loading");
        btn.innerHTML = `<span class="btn-label">Masuk ke Dashboard</span>`;
      }
    });

    el("toggle-password-btn").addEventListener("click", () => {
      const inp = el("login-password");
      inp.type = inp.type === "password" ? "text" : "password";
    });

    el("open-api-config-btn").addEventListener("click", () => {
      el("api-url-input").value = window.Api.getApiUrl();
      showAlert("api-config-feedback", "");
      el("api-config-modal").classList.remove("hidden");
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => el(btn.dataset.closeModal).classList.add("hidden"));
    });

    el("save-api-url-btn").addEventListener("click", () => {
      try {
        window.Api.setApiUrl(el("api-url-input").value);
        showAlert("api-config-feedback", "Endpoint API berhasil disimpan.", "success");
        setTimeout(() => el("api-config-modal").classList.add("hidden"), 650);
      } catch (err) { showAlert("api-config-feedback", err.message, "error"); }
    });

    // Print report modal
    el("open-print-btn")?.addEventListener("click", () => openPrintModal(S.calendar.selectedDate || S.meta?.dateMax, window.Auth.isAdmin() ? "STORE" : S.user?.eroName));
    el("print-load-btn").addEventListener("click", loadPrintPreview);
    el("print-orient-select").addEventListener("change", () => document.body.classList.toggle("print-landscape", el("print-orient-select").value === "landscape"));
    el("print-execute-btn").addEventListener("click", () => {
      if (!el("print-report-root").innerHTML.trim()) return;
      window.print();
    });

    // Calendar filter available on every dashboard view
    el("topbar-calendar-btn").addEventListener("click", () => {
      const popover = el("topbar-calendar-popover");
      if (popover && popover.classList.contains("hidden")) openTopbarCalendar();
      else closeTopbarCalendar();
    });
    el("export-view-btn").addEventListener("click", () => {
      const menu = el("export-view-menu");
      const trigger = el("export-view-btn");
      const open = menu.classList.toggle("hidden");
      trigger.setAttribute("aria-expanded", String(!open));
    });
    document.querySelectorAll("[data-export-format]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const format = btn.dataset.exportFormat;
        el("export-view-menu").classList.add("hidden");
        el("export-view-btn").setAttribute("aria-expanded", "false");
        if (format === "pdf") printActiveViewPdf();
        else if (format === "doc") downloadWordView();
        else if (format === "csv") exportActiveViewCsv();
      });
    });
    el("quick-calendar-btn")?.addEventListener("click", openTopbarCalendar);
    el("close-topbar-calendar-btn").addEventListener("click", closeTopbarCalendar);
    el("apply-topbar-calendar-btn").addEventListener("click", applyTopbarCalendarDate);
    el("topbar-calendar-date").addEventListener("keydown", (e) => {
      if (e.key === "Enter") applyTopbarCalendarDate();
      if (e.key === "Escape") closeTopbarCalendar();
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#topbar-calendar-popover") && !e.target.closest("#topbar-calendar-btn") && !e.target.closest("#quick-calendar-btn")) {
        closeTopbarCalendar();
      }
      if (!e.target.closest("#export-view-menu") && !e.target.closest("#export-view-btn")) {
        el("export-view-menu")?.classList.add("hidden");
        el("export-view-btn")?.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeTopbarCalendar();
    });
    el("dock-print-btn")?.addEventListener("click", () => openPrintModal(S.calendar.selectedDate || S.meta?.dateMax, window.Auth.isAdmin() ? "STORE" : S.user?.eroName));
    el("dock-cal-btn")?.addEventListener("click", () => navigateTo("daily"));

    // Global topbar search input -> filter tabel aktif tanpa mencuri fokus
    el("global-search-input")?.addEventListener("input", (e) => {
      const val = e.target.value;
      const firstTableSearch = document.querySelector("#content-area .table-search-input");
      if (firstTableSearch) {
        firstTableSearch.value = val;
        firstTableSearch.dispatchEvent(new Event("input", { bubbles: true }));
        setTimeout(() => el("global-search-input")?.focus(), 0);
      }
    });

    // Navigation clicks
    el("sidebar-nav").addEventListener("click", (e) => { const btn = e.target.closest(".nav-item"); if (btn) navigateTo(btn.dataset.view); });
    el("mobile-bottom-nav").addEventListener("click", (e) => { const btn = e.target.closest(".mnav-item"); if (btn) navigateTo(btn.dataset.view); });

    // SPA browser Back / Forward
    window.addEventListener("popstate", () => {
      if (!S.token) return;
      const view = (location.hash || "").replace(/^#\/?/, "").trim();
      if (ALLOWED_VIEWS.includes(view)) navigateTo(view, { pushHistory: false });
    });

    // Mobile drawer
    el("mobile-menu-btn").addEventListener("click", () => W.SidebarController.openMobileDrawer());
    el("sidebar-backdrop").addEventListener("click", () => W.SidebarController.closeMobileDrawer());

    el("toggle-filter-drawer-btn").addEventListener("click", () => {
      if (S.activeView === "admin-settings" || S.activeView === "daily") return;
      S.filterBarOpen = !S.filterBarOpen;
      el("filter-bar").classList.toggle("hidden", !S.filterBarOpen);
    });

    el("anomaly-bell-btn").addEventListener("click", () => {
      if (!window.Auth.isAdmin()) return;
      S.adminTab = "quality";
      navigateTo("admin-settings");
    });

    el("date-preset-select").addEventListener("change", (e) => applyDatePreset(e.target.value));
    el("logout-btn").addEventListener("click", () => window.Auth.logout());
    el("refresh-btn").addEventListener("click", () => fetchAndRender({ forceRefresh: true }));
    el("sidebar-refresh-btn").addEventListener("click", () => { W.SidebarController.closeMobileDrawer(); fetchAndRender({ forceRefresh: true }); });

    el("export-csv-btn")?.addEventListener("click", async () => {
      if (!window.Auth.isAdmin()) return;
      setLoading(true);
      try {
        const res = await window.Api.adminExportCsv(S.filters);
        U.downloadCsv(res.filename || "ibox-gianyar-report.csv", res.csv || "");
      } catch (err) { showAlert("global-error", err.message || "Gagal mengunduh CSV.", "error"); }
      finally { setLoading(false); }
    });

    [["filter-year", "year"], ["filter-month", "month"], ["filter-date-start", "dateStart"], ["filter-date-end", "dateEnd"], ["filter-ero", "ero"], ["filter-category", "category"]].forEach(([id, key]) => {
      el(id).addEventListener("change", (e) => {
        S.filters[key] = e.target.value;
        el("date-preset-select").value = "CUSTOM";
        fetchAndRender({ forceRefresh: false });
      });
    });

    el("filter-exclude-anomalies").addEventListener("change", (e) => {
      S.filters.excludeAnomalies = e.target.checked;
      fetchAndRender({ forceRefresh: false });
    });

    el("reset-filters-btn").addEventListener("click", () => {
      S.filters = { year: "ALL", month: "ALL", dateStart: "", dateEnd: "", ero: "ALL", category: "ALL", excludeAnomalies: true };
      el("date-preset-select").value = "ALL";
      el("filter-year").value = "ALL"; el("filter-month").value = "ALL";
      el("filter-date-start").value = ""; el("filter-date-end").value = "";
      el("filter-ero").value = "ALL"; el("filter-category").value = "ALL";
      el("filter-exclude-anomalies").checked = true;
      fetchAndRender({ forceRefresh: false });
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && S.token && S.activeView !== "admin-settings") {
        if (S.activeView === "daily") loadDailyView({ silent: true, forceRefresh: false });
        else fetchAndRender({ forceRefresh: false, silent: true });
      }
    });
  }

  async function init() {
    bindEvents();
    const restored = await window.Auth.restore();
    if (restored) showAppShell();
    else showLoginView("");
  }

  return { init, showLoginView, stopAutoRefresh };
})();

document.addEventListener("DOMContentLoaded", () => { window.App.init(); });
