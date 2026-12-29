/**
 * UIWidgets.js — Modul interaksi premium iBox Gianyar:
 * 1. PerformanceColors: sistem warna otomatis berdasarkan achievement % terhadap target
 * 2. CountUp: animasi counter angka ringan (requestAnimationFrame)
 * 3. SidebarController: drag resize handle, collapse/expand, icon-only, gliding active pill, drawer
 * 4. TableEnhancer: resizable columns (drag), sorting, search, pagination, row selection
 * 5. CalendarWidget: kalender interaktif Liquid Glass per bulan & tahun
 * 6. PrintReport: generator laporan A4 Portrait/Landscape untuk Admin & ERO
 */
window.UIWidgets = (() => {
  const U = window.Utils;

  /* =========================================================
     1. DYNAMIC PERFORMANCE COLORS (sesuai ketentuan Section 9)
     ========================================================= */
  const PerformanceColors = {
    get(ratio) {
      if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) {
        return { key: "none", label: "Target Belum Tersedia", color: "#64748b", bg: "rgba(100,116,139,0.16)", border: "rgba(100,116,139,0.34)" };
      }
      const pct = ratio * 100;
      if (pct >= 90) return { key: "excellent", label: "Excellent", color: "#22c55e", bg: "rgba(34,197,94,0.16)", border: "rgba(34,197,94,0.36)" };
      if (pct >= 75) return { key: "good", label: "Good", color: "#84cc16", bg: "rgba(132,204,22,0.16)", border: "rgba(132,204,22,0.36)" };
      if (pct >= 50) return { key: "attention", label: "Attention", color: "#eab308", bg: "rgba(234,179,8,0.16)", border: "rgba(234,179,8,0.36)" };
      if (pct >= 25) return { key: "low", label: "Low", color: "#f97316", bg: "rgba(249,115,22,0.16)", border: "rgba(249,115,22,0.36)" };
      return { key: "critical", label: "Critical", color: "#ef4444", bg: "rgba(239,68,68,0.16)", border: "rgba(239,68,68,0.36)" };
    },
    pillHtml(ratio) {
      const p = this.get(ratio);
      const txt = ratio !== null && ratio !== undefined && Number.isFinite(ratio)
        ? `${U.formatPct(ratio)} · ${p.label}`
        : p.label;
      return `<span class="perf-pill" style="color:${p.color};background:${p.bg};border-color:${p.border};"><span class="perf-dot" style="background:${p.color};"></span>${U.escapeHtml(txt)}</span>`;
    },
    legendHtml() {
      const items = [
        ["#22c55e", "90–100%+ Excellent"],
        ["#84cc16", "75–89% Good"],
        ["#eab308", "50–74% Attention"],
        ["#f97316", "25–49% Low"],
        ["#ef4444", "0–24% Critical"],
        ["#64748b", "Target blm ada"],
      ];
      return `<div class="perf-legend">${items.map(([c, l]) => `<span><span class="perf-dot" style="display:inline-block;margin-right:4px;background:${c};"></span>${l}</span>`).join("")}</div>`;
    },
  };

  /* =========================================================
     2. ANIMATED NUMBER COUNTER
     ========================================================= */
  function animateCounters(root = document) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.querySelectorAll("[data-count-to]").forEach((node) => {
      const target = Number(node.dataset.countTo);
      const fmt = node.dataset.countFmt || "num";
      if (!Number.isFinite(target)) return;
      const start = 0;
      const dur = 520;
      const t0 = performance.now();

      function tick(now) {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = start + (target - start) * eased;
        if (fmt === "idr") node.textContent = U.formatIDR(val);
        else if (fmt === "compact") node.textContent = U.formatCompactIDR(val);
        else if (fmt === "pct") node.textContent = U.formatPct(val);
        else node.textContent = U.formatNum(Math.round(val));
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  /* =========================================================
     3. RESIZABLE & COLLAPSIBLE SIDEBAR + GLIDING PILL
     ========================================================= */
  const SidebarController = (() => {
    const MIN_W = 192;
    const MAX_W = 360;
    let initialized = false;

    function updateIndicator() {
      const nav = document.getElementById("sidebar-nav");
      const ind = document.getElementById("nav-active-indicator");
      if (!nav || !ind) return;
      const active = nav.querySelector(".nav-item.active:not(.hidden)");
      if (!active || active.offsetHeight === 0) {
        ind.style.opacity = "0";
        return;
      }
      ind.style.opacity = "1";
      ind.style.height = `${active.offsetHeight}px`;
      ind.style.transform = `translateY(${active.offsetTop}px)`;
    }

    function applyWidth(w) {
      const sidebar = document.getElementById("sidebar");
      if (!sidebar) return;
      const clamped = Math.max(MIN_W, Math.min(MAX_W, Math.round(w)));
      sidebar.style.width = `${clamped}px`;
      document.documentElement.style.setProperty("--sidebar-w", `${clamped}px`);
      try {
        localStorage.setItem(window.APP_CONFIG.STORAGE_KEYS.SIDEBAR_WIDTH, String(clamped));
      } catch (_) {}
    }

    function setCollapsed(collapsed) {
      const sidebar = document.getElementById("sidebar");
      const btn = document.getElementById("sidebar-collapse-btn");
      if (!sidebar) return;
      sidebar.classList.toggle("collapsed", collapsed);
      document.documentElement.classList.toggle("sidebar-is-collapsed", collapsed);
      if (!collapsed) {
        sidebar.classList.remove("hover-expanded");
        document.documentElement.classList.remove("sidebar-hover-expanded");
      }
      if (btn) btn.setAttribute("aria-expanded", String(!collapsed));
      if (btn) {
        const label = collapsed ? "Buka sidebar" : "Tutup sidebar";
        btn.setAttribute("aria-label", label);
        btn.setAttribute("title", label);
      }
      try {
        localStorage.setItem(window.APP_CONFIG.STORAGE_KEYS.SIDEBAR_COLLAPSED, collapsed ? "1" : "0");
      } catch (_) {}
      setTimeout(updateIndicator, 120);
      setTimeout(updateIndicator, 300);
    }

    function init() {
      if (initialized) {
        updateIndicator();
        return;
      }
      initialized = true;
      const sidebar = document.getElementById("sidebar");
      const handle = document.getElementById("sidebar-resize-handle");
      const collapseBtn = document.getElementById("sidebar-collapse-btn");
      if (!sidebar) return;

      // Pulihkan ukuran & mode tersimpan
      try {
        const savedW = Number(localStorage.getItem(window.APP_CONFIG.STORAGE_KEYS.SIDEBAR_WIDTH));
        if (savedW >= MIN_W && savedW <= MAX_W) applyWidth(savedW);
      } catch (_) {}
      setCollapsed(true);

      if (collapseBtn) {
        collapseBtn.addEventListener("click", () => {
          setCollapsed(!sidebar.classList.contains("collapsed"));
        });
      }

      let hoverTimer = null;
      const canAutoExpand = () => window.innerWidth > 820;
      sidebar.addEventListener("pointerenter", () => {
        if (!canAutoExpand() || !sidebar.classList.contains("collapsed")) return;
        clearTimeout(hoverTimer);
        sidebar.classList.add("hover-expanded");
        document.documentElement.classList.add("sidebar-hover-expanded");
        setTimeout(updateIndicator, 40);
      });
      sidebar.addEventListener("pointerleave", () => {
        if (!canAutoExpand()) return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
          sidebar.classList.remove("hover-expanded");
          document.documentElement.classList.remove("sidebar-hover-expanded");
          setTimeout(updateIndicator, 40);
        }, 120);
      });

      // Drag handle resize (desktop only)
      if (handle) {
        let dragging = false;
        let startX = 0;
        let startW = 0;

        handle.addEventListener("pointerdown", (e) => {
          if (window.innerWidth <= 820 || sidebar.classList.contains("collapsed")) return;
          dragging = true;
          startX = e.clientX;
          startW = sidebar.getBoundingClientRect().width;
          sidebar.classList.add("resizing");
          handle.setPointerCapture(e.pointerId);
          e.preventDefault();
        });

        handle.addEventListener("pointermove", (e) => {
          if (!dragging) return;
          const next = startW + (e.clientX - startX);
          applyWidth(next);
          updateIndicator();
        });

        const stopDrag = () => {
          if (!dragging) return;
          dragging = false;
          sidebar.classList.remove("resizing");
          updateIndicator();
        };
        handle.addEventListener("pointerup", stopDrag);
        handle.addEventListener("pointercancel", stopDrag);
      }

      window.addEventListener("resize", () => {
        if (window.innerWidth <= 820) {
          sidebar.classList.remove("hover-expanded");
          document.documentElement.classList.remove("sidebar-hover-expanded");
        }
        updateIndicator();
      });

      let scrollFrame = 0;
      const updateScrollPanels = () => {
        const scrolled = window.scrollY > 8;
        document.querySelector(".topbar")?.classList.toggle("is-scrolled", scrolled);
        document.getElementById("sidebar")?.classList.toggle("is-scrolled", scrolled);
        document.getElementById("mobile-bottom-nav")?.classList.toggle("is-scrolled", scrolled);
        document.querySelector(".topbar")?.style.setProperty("--scroll-blur", scrolled ? "24px" : "18px");
        scrollFrame = 0;
      };
      window.addEventListener("scroll", () => {
        if (scrollFrame) return;
        scrollFrame = window.requestAnimationFrame(updateScrollPanels);
      }, { passive: true });
      updateScrollPanels();
      setTimeout(updateIndicator, 60);
    }

    function openMobileDrawer() {
      const sb = document.getElementById("sidebar");
      const bd = document.getElementById("sidebar-backdrop");
      if (sb) sb.classList.add("open");
      if (bd) bd.classList.add("visible");
    }

    function closeMobileDrawer() {
      const sb = document.getElementById("sidebar");
      const bd = document.getElementById("sidebar-backdrop");
      if (sb) sb.classList.remove("open");
      if (bd) bd.classList.remove("visible");
    }

    return { init, updateIndicator, openMobileDrawer, closeMobileDrawer };
  })();

  function initMotionEffects() {
    const root = document.getElementById("content-area");
    if (!root) return;

    root.querySelectorAll(".kpi-card, .pastel-card, .donut-card, .panel, .hero-stat-card, .lf-item").forEach((card, index) => {
      card.style.setProperty("--stagger-index", String(index % 12));
      card.classList.add("stagger-item");
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--spotlight-x", `${event.clientX - rect.left}px`);
        card.style.setProperty("--spotlight-y", `${event.clientY - rect.top}px`);
      });
    });

    const revealTargets = root.querySelectorAll(".panel, .hero-stat-card, .kpi-card, .pastel-card, .donut-card");
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("reveal-visible");
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -24px" });
      revealTargets.forEach((target) => {
        if (!target.classList.contains("stagger-item")) target.classList.add("reveal-ready");
        observer.observe(target);
      });
    }

    root.querySelectorAll("[data-count-to]").forEach((el) => el.classList.add("rolling-number"));
  }

  window.MotionEffects = { init: initMotionEffects };

  /* =========================================================
     4. ADVANCED RESIZABLE TABLE (drag col, sort, search, paginate, select)
     ========================================================= */
  const TableEnhancer = (() => {
    function loadWidths(tableId) {
      try {
        const all = JSON.parse(localStorage.getItem(window.APP_CONFIG.STORAGE_KEYS.TABLE_COL_WIDTHS) || "{}");
        return all[tableId] || {};
      } catch (_) {
        return {};
      }
    }

    function saveWidth(tableId, colIdx, width) {
      try {
        const all = JSON.parse(localStorage.getItem(window.APP_CONFIG.STORAGE_KEYS.TABLE_COL_WIDTHS) || "{}");
        if (!all[tableId]) all[tableId] = {};
        all[tableId][colIdx] = Math.round(width);
        localStorage.setItem(window.APP_CONFIG.STORAGE_KEYS.TABLE_COL_WIDTHS, JSON.stringify(all));
      } catch (_) {}
    }

    /**
     * Render tabel interaktif lengkap ke dalam element target.
     * @param {HTMLElement} host
     * @param {object} cfg { tableId, columns, rows, footerRow, pageSize, searchable, highlightFn }
     */
    function mount(host, cfg) {
      if (!host) return;
      const state = {
        sortKey: cfg.defaultSortKey || null,
        sortDir: cfg.defaultSortDir || "desc",
        query: "",
        page: 1,
        selectedIdx: -1,
      };
      const pageSize = cfg.pageSize || 15;
      const savedWidths = loadWidths(cfg.tableId);

      function render() {
        let filtered = cfg.rows || [];
        if (state.query.trim()) {
          const q = state.query.trim().toLowerCase();
          filtered = filtered.filter((r) =>
            cfg.columns.some((c) => String(r[c.key] ?? "").toLowerCase().includes(q))
          );
        }

        if (state.sortKey) {
          const col = cfg.columns.find((c) => c.key === state.sortKey);
          const dir = state.sortDir === "asc" ? 1 : -1;
          filtered = [...filtered].sort((a, b) => {
            const va = a[state.sortKey];
            const vb = b[state.sortKey];
            if (col && col.num) return ((Number(va) || 0) - (Number(vb) || 0)) * dir;
            return String(va ?? "").localeCompare(String(vb ?? ""), "id") * dir;
          });
        }

        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        if (state.page > totalPages) state.page = totalPages;
        const slice = filtered.slice((state.page - 1) * pageSize, state.page * pageSize);

        const colgroup = cfg.columns
          .map((c, idx) => {
            const w = savedWidths[idx] || c.width || 120;
            return `<col style="width:${w}px;" data-col-idx="${idx}" />`;
          })
          .join("");

        const thead = cfg.columns
          .map((c, idx) => {
            const isSorted = state.sortKey === c.key;
            const arrow = isSorted ? (state.sortDir === "asc" ? "▲" : "▼") : "";
            return `<th class="${c.num ? "num" : ""} ${c.sortable !== false ? "sortable" : ""}" data-sort-key="${U.escapeHtml(c.key)}" title="${U.escapeHtml(c.label)}">
              <span>${U.escapeHtml(c.label)}</span>${arrow ? `<span class="sort-arrow">${arrow}</span>` : ""}
              <span class="col-resizer" data-resize-idx="${idx}" aria-hidden="true"></span>
            </th>`;
          })
          .join("");

        const tbody = slice.length
          ? slice
              .map((r, i) => {
                const absIdx = (state.page - 1) * pageSize + i;
                const hi = cfg.highlightFn && cfg.highlightFn(r) ? "row-highlight" : "";
                const sel = state.selectedIdx === absIdx ? "row-selected" : "";
                const tds = cfg.columns
                  .map((c) => {
                    const out = c.render ? c.render(r, absIdx) : U.escapeHtml(r[c.key] ?? "-");
                    return `<td class="${c.num ? "num" : ""}">${out}</td>`;
                  })
                  .join("");
                return `<tr class="${hi} ${sel}" data-row-idx="${absIdx}">${tds}</tr>`;
              })
              .join("")
          : `<tr><td colspan="${cfg.columns.length}" class="muted-text" style="text-align:center;padding:24px;">Tidak ada data yang sesuai.</td></tr>`;

        const tfoot = cfg.footerRow
          ? `<tfoot><tr>${cfg.columns
              .map((c) => `<td class="${c.num ? "num" : ""}">${cfg.footerRow[c.key] ?? ""}</td>`)
              .join("")}</tr></tfoot>`
          : "";

        host.innerHTML = `
          ${
            cfg.searchable !== false
              ? `<div class="table-toolbar">
                  <input type="search" class="table-search-input" placeholder="Cari di tabel..." value="${U.escapeHtml(state.query)}" aria-label="Cari di tabel" />
                  <span class="muted-text" style="font-size:11.5px;">${U.formatNum(total)} baris · tarik batas kolom untuk resize</span>
                </div>`
              : ""
          }
          <div class="table-wrap">
            <table class="data-table" data-table-id="${U.escapeHtml(cfg.tableId)}">
              <colgroup>${colgroup}</colgroup>
              <thead><tr>${thead}</tr></thead>
              <tbody>${tbody}</tbody>
              ${tfoot}
            </table>
          </div>
          ${
            totalPages > 1
              ? `<div class="table-pagination">
                  <span>Hal. ${state.page} / ${totalPages}</span>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="btn btn-secondary btn-sm" data-page-delta="-1" ${state.page <= 1 ? "disabled" : ""}>Sebelumnya</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-page-delta="1" ${state.page >= totalPages ? "disabled" : ""}>Berikutnya</button>
                  </div>
                </div>`
              : ""
          }
        `;

        // Events: search
        const searchInp = host.querySelector(".table-search-input");
        if (searchInp) {
          searchInp.addEventListener("input", (e) => {
            state.query = e.target.value;
            state.page = 1;
            const caret = e.target.selectionStart;
            render();
            const nextInp = host.querySelector(".table-search-input");
            if (nextInp) {
              nextInp.focus();
              try { nextInp.setSelectionRange(caret, caret); } catch (_) {}
            }
          });
        }

        // Events: sort
        host.querySelectorAll("th[data-sort-key]").forEach((th) => {
          th.addEventListener("click", (e) => {
            if (e.target.classList.contains("col-resizer")) return;
            const key = th.dataset.sortKey;
            if (!th.classList.contains("sortable")) return;
            if (state.sortKey === key) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
            else { state.sortKey = key; state.sortDir = "desc"; }
            render();
          });
        });

        // Events: row selection highlight
        host.querySelectorAll("tbody tr[data-row-idx]").forEach((tr) => {
          tr.addEventListener("click", () => {
            const idx = Number(tr.dataset.rowIdx);
            state.selectedIdx = state.selectedIdx === idx ? -1 : idx;
            host.querySelectorAll("tbody tr.row-selected").forEach((n) => n.classList.remove("row-selected"));
            if (state.selectedIdx === idx) tr.classList.add("row-selected");
          });
        });

        // Events: pagination
        host.querySelectorAll("[data-page-delta]").forEach((btn) => {
          btn.addEventListener("click", () => {
            state.page += Number(btn.dataset.pageDelta);
            render();
          });
        });

        // Events: drag column resize
        host.querySelectorAll(".col-resizer").forEach((resizer) => {
          resizer.addEventListener("pointerdown", (e) => {
            e.stopPropagation();
            e.preventDefault();
            const idx = Number(resizer.dataset.resizeIdx);
            const colEl = host.querySelector(`col[data-col-idx="${idx}"]`);
            if (!colEl) return;
            const startX = e.clientX;
            const startW = colEl.getBoundingClientRect().width || 110;
            resizer.classList.add("active");
            resizer.setPointerCapture(e.pointerId);

            const onMove = (ev) => {
              const nw = Math.max(64, Math.min(460, startW + (ev.clientX - startX)));
              colEl.style.width = `${nw}px`;
              savedWidths[idx] = Math.round(nw);
            };
            const onUp = () => {
              resizer.classList.remove("active");
              resizer.removeEventListener("pointermove", onMove);
              resizer.removeEventListener("pointerup", onUp);
              resizer.removeEventListener("pointercancel", onUp);
              saveWidth(cfg.tableId, idx, savedWidths[idx] || startW);
            };
            resizer.addEventListener("pointermove", onMove);
            resizer.addEventListener("pointerup", onUp);
            resizer.addEventListener("pointercancel", onUp);
          });
        });
      }

      render();
    }

    return { mount };
  })();

  /* =========================================================
     5. INTERACTIVE LIQUID GLASS CALENDAR
     ========================================================= */
  const CalendarWidget = {
    render(host, { year, month, selectedDate, monthData, onMonthChange, onSelectDate }) {
      if (!host) return;
      const monthNames = window.APP_CONFIG.MONTH_NAMES;
      const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
      // Sen=0 .. Min=6
      const firstDayJs = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
      const offset = (firstDayJs + 6) % 7;
      const daysMap = (monthData && monthData.days) || {};

      const years = new Set([year - 1, year, year + 1, 2025, 2026, 2027]);
      if (monthData && monthData.availableMonths) {
        monthData.availableMonths.forEach((ym) => years.add(Number(ym.slice(0, 4))));
      }
      const yearOpts = [...years].sort((a, b) => a - b)
        .map((y) => `<option value="${y}" ${y === year ? "selected" : ""}>${y}</option>`).join("");
      const monthOpts = monthNames.slice(1)
        .map((nm, i) => `<option value="${i + 1}" ${i + 1 === month ? "selected" : ""}>${nm}</option>`).join("");

      const cells = [];
      for (let i = 0; i < offset; i++) cells.push(`<div class="cal-cell empty"></div>`);
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const info = daysMap[iso];
        const hasData = Boolean(info && (info.value > 0 || info.qty > 0));
        const isSel = selectedDate === iso;
        const pc = hasData ? PerformanceColors.get(info.achievement) : null;
        const dotColor = hasData
          ? (info.achievement !== null ? pc.color : "var(--primary)")
          : "transparent";
        const title = hasData
          ? `${U.formatDateID(iso)}: ${U.formatIDR(info.value)} · ${U.formatNum(info.qty)} unit`
          : `${U.formatDateID(iso)}: Belum ada data`;

        cells.push(`
          <button type="button" class="cal-cell ${hasData ? "has-data" : "no-data"} ${isSel ? "selected" : ""}" data-cal-date="${iso}" title="${U.escapeHtml(title)}">
            <span>${d}</span>
            <span class="cal-indicator" style="background:${dotColor};"></span>
          </button>`);
      }

      host.innerHTML = `
        <div class="cal-controls">
          <div class="cal-nav-group">
            <button type="button" class="icon-pill-btn" data-cal-step="-1" aria-label="Bulan sebelumnya">‹</button>
            <select class="cal-select" data-cal-month aria-label="Pilih bulan">${monthOpts}</select>
            <select class="cal-select" data-cal-year aria-label="Pilih tahun">${yearOpts}</select>
            <button type="button" class="icon-pill-btn" data-cal-step="1" aria-label="Bulan berikutnya">›</button>
          </div>
          <button type="button" class="btn btn-secondary btn-sm cal-today-btn" data-cal-today>Hari ini</button>
        </div>
        <div class="cal-weekdays">
          <span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span><span>Min</span>
        </div>
        <div class="cal-grid">${cells.join("")}</div>
        <div class="cal-legend">
          ${PerformanceColors.legendHtml()}
          <span><span class="perf-dot" style="display:inline-block;margin-right:4px;background:var(--primary);"></span>Ada data (tanpa target)</span>
        </div>
      `;

      host.querySelectorAll("[data-cal-step]").forEach((btn) => {
        btn.addEventListener("click", () => {
          let m = month + Number(btn.dataset.calStep);
          let y = year;
          if (m < 1) { m = 12; y -= 1; }
          if (m > 12) { m = 1; y += 1; }
          onMonthChange(y, m);
        });
      });
      host.querySelector("[data-cal-month]").addEventListener("change", (e) => onMonthChange(year, Number(e.target.value)));
      host.querySelector("[data-cal-year]").addEventListener("change", (e) => onMonthChange(Number(e.target.value), month));
      host.querySelector("[data-cal-today]").addEventListener("click", () => onSelectDate(U.todayISO()));
      host.querySelectorAll("[data-cal-date]").forEach((btn) => {
        btn.addEventListener("click", () => onSelectDate(btn.dataset.calDate));
      });
    },
  };

  /* =========================================================
     6. PRINT DAILY REPORT (A4 Portrait / Landscape + Vector SVG Donuts)
     ========================================================= */
  const PrintReport = {
    buildHtml(payload) {
      const r = payload.report;
      const s = r.summary;
      const pcSales = PerformanceColors.get(s.achievement);
      const pcAcc = PerformanceColors.get(r.categories.acc.achievement);
      const pcBt = PerformanceColors.get(r.categories.bolttech.achievement);
      const pcOp = PerformanceColors.get(r.categories.operator.achievement);

      const targetText = s.target
        ? `${U.formatIDR(s.target)}${s.targetSource === "PRORATED_MONTHLY" ? " (prorata)" : ""}`
        : "Belum tersedia";

      return `
        <div class="print-preview-paper">
          <div class="pr-header">
            <div>
              <div class="pr-brand">${U.escapeHtml(payload.storeName)} (${U.escapeHtml(payload.storeCode)})</div>
              <div class="pr-title">Daily Performance Report · ${U.escapeHtml(payload.reportScope)}</div>
            </div>
            <div class="pr-meta">
              <div><strong>Tanggal Laporan:</strong> ${U.formatDateID(r.date)}</div>
              <div><strong>Dicetak oleh:</strong> ${U.escapeHtml(payload.printedBy)} (${U.escapeHtml(payload.printedRole)})</div>
              <div><strong>Waktu cetak:</strong> ${U.formatTimestampWITA(payload.generatedAt)}</div>
            </div>
          </div>

          ${
            !r.focusHasData
              ? `<p style="padding:18px;border:1px dashed #94a3b8;border-radius:8px;text-align:center;color:#475569;">Tidak ada transaksi tercatat pada tanggal ${U.formatDateID(r.date)} untuk cakupan ini.</p>`
              : `
            <div class="pr-kpi-row">
              <div class="pr-kpi"><div class="pr-kpi-lbl">Total Sales</div><div class="pr-kpi-val">${U.formatIDR(s.totalValue)}</div></div>
              <div class="pr-kpi"><div class="pr-kpi-lbl">Target Harian</div><div class="pr-kpi-val" style="font-size:13.5px;">${targetText}</div></div>
              <div class="pr-kpi"><div class="pr-kpi-lbl">Achievement</div><div class="pr-kpi-val" style="color:${pcSales.color};">${s.achievement !== null ? U.formatPct(s.achievement) : "Belum ada"}</div></div>
              <div class="pr-kpi"><div class="pr-kpi-lbl">Transaksi / Qty</div><div class="pr-kpi-val">${U.formatNum(s.totalTransactions)} tx · ${U.formatNum(s.totalQty)} unit</div></div>
            </div>

            <div class="pr-donuts">
              <div class="pr-donut-box">
                <strong>Sales vs Target</strong>
                ${window.Charts.donutRingSvg(s.achievement, pcSales.color, s.achievement !== null ? U.formatPct(s.achievement, 0) : "—", pcSales.label, 88)}
              </div>
              <div class="pr-donut-box">
                <strong>ACC (${U.formatNum(r.categories.acc.qty)} unit)</strong>
                ${window.Charts.donutRingSvg(r.categories.acc.achievement, pcAcc.color, r.categories.acc.achievement !== null ? U.formatPct(r.categories.acc.achievement, 0) : U.formatNum(r.categories.acc.qty), pcAcc.key === "none" ? "unit" : pcAcc.label, 88)}
              </div>
              <div class="pr-donut-box">
                <strong>Bolttech (${U.formatNum(r.categories.bolttech.qty)} polis)</strong>
                ${window.Charts.donutRingSvg(r.categories.bolttech.achievement, pcBt.color, r.categories.bolttech.achievement !== null ? U.formatPct(r.categories.bolttech.achievement, 0) : U.formatPct(r.categories.bolttech.ar, 0), r.categories.bolttech.achievement !== null ? pcBt.label : "%AR Dev", 88)}
              </div>
              <div class="pr-donut-box">
                <strong>Operator (${U.formatNum(r.categories.operator.qty)} unit)</strong>
                ${window.Charts.donutRingSvg(r.categories.operator.achievement, pcOp.color, r.categories.operator.achievement !== null ? U.formatPct(r.categories.operator.achievement, 0) : U.formatPct(r.categories.operator.ar, 0), r.categories.operator.achievement !== null ? pcOp.label : "%AR Dev", 88)}
              </div>
            </div>

            <h3 style="margin:12px 0 6px;font-size:12.5px;color:#0f172a;">Rincian Kategori Produk (${U.escapeHtml(r.scopeLabel)})</h3>
            <table class="pr-table">
              <thead><tr><th>Kategori</th><th>Grup</th><th class="num">Qty</th><th class="num">Value</th></tr></thead>
              <tbody>
                ${r.productLines.map((p) => `<tr><td>${U.escapeHtml(p.label)}</td><td>${U.escapeHtml(p.group)}</td><td class="num">${U.formatNum(p.qty)}</td><td class="num">${U.formatIDR(p.value)}</td></tr>`).join("")}
              </tbody>
            </table>

            <h3 style="margin:12px 0 6px;font-size:12.5px;color:#0f172a;">Ranking &amp; Kontribusi ERO — ${U.formatDateID(r.date)}</h3>
            <table class="pr-table">
              <thead>
                <tr><th>Rank</th><th>ERO</th><th class="num">Tx</th><th class="num">Dev</th><th class="num">ACC</th><th class="num">BT</th><th class="num">Op</th><th class="num">Sales</th><th class="num">Share</th></tr>
              </thead>
              <tbody>
                ${r.eroRanking.map((e, i) => `
                  <tr>
                    <td>${i + 1}</td>
                    <td><strong>${U.escapeHtml(e.ero)}</strong></td>
                    <td class="num">${U.formatNum(e.transactions)}</td>
                    <td class="num">${U.formatNum(e.devQty)}</td>
                    <td class="num">${U.formatNum(e.accQty)}</td>
                    <td class="num">${U.formatNum(e.btQty)}</td>
                    <td class="num">${U.formatNum(e.opQty)}</td>
                    <td class="num">${U.formatIDR(e.value)}</td>
                    <td class="num">${U.formatPct(e.share)}</td>
                  </tr>`).join("")}
              </tbody>
            </table>`
          }

          <div class="pr-footer">
            <span>Sumber data: Google Sheets (Read-Only · Bebas PII Pelanggan)</span>
            <span>iBox Gianyar Cockpit · Dokumen Internal Toko</span>
          </div>
        </div>
      `;
    },
  };

  return {
    PerformanceColors,
    animateCounters,
    SidebarController,
    TableEnhancer,
    CalendarWidget,
    PrintReport,
  };
})();
