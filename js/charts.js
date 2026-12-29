/**
 * Charts.js — Visualisasi Utama Donut Chart (Apple Liquid Glass theme-aware).
 * - Animasi pengisian melingkar yang halus
 * - Dynamic Performance Colors otomatis berdasarkan achievement %
 * - Tooltip interaktif desktop & sentuh smartphone
 * - Inline SVG donut ring khusus cetak laporan A4 tajam (vector!)
 */
window.Charts = (() => {
  const registry = new Map();

  function cssVar(name, fallback) {
    try {
      const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fallback;
    } catch (_) {
      return fallback;
    }
  }

  function themeColors() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      isDark,
      track: cssVar("--chart-track", isDark ? "rgba(255,255,255,0.1)" : "#edf2f1"),
      grid: cssVar("--chart-grid", isDark ? "rgba(255,255,255,0.08)" : "#e8efed"),
      tick: cssVar("--chart-tick", isDark ? "#9db0ad" : "#5b6b6d"),
      tooltipBg: isDark ? "#1e2a29" : "#ffffff",
      tooltipText: isDark ? "#eef4f3" : "#101b1d",
      tooltipBorder: isDark ? "#3a4f4d" : "#dce5e3",
      surface: isDark ? "#1e2a29" : "#ffffff",
      palette: ["#89d6cd", "#c8e87f", "#f4b5be", "#101b1d", "#f7e384", "#6ec4ba", "#d98d98", "#64748b"],
    };
  }

  function destroyAll() {
    registry.forEach((chart) => {
      try { chart.destroy(); } catch (_) {}
    });
    registry.clear();
  }

  function destroy(id) {
    const existing = registry.get(id);
    if (existing) {
      try { existing.destroy(); } catch (_) {}
      registry.delete(id);
    }
  }

  function baseTooltip(tc, labelCb) {
    return {
      backgroundColor: tc.tooltipBg,
      titleColor: tc.tick,
      bodyColor: tc.tooltipText,
      borderColor: tc.tooltipBorder,
      borderWidth: 1,
      padding: 10,
      cornerRadius: 10,
      displayColors: true,
      boxWidth: 8,
      boxHeight: 8,
      usePointStyle: true,
      titleFont: { size: 11, weight: "500" },
      bodyFont: { size: 12.5, weight: "700" },
      callbacks: { label: labelCb },
    };
  }

  function render(id, buildConfig) {
    if (typeof window.Chart === "undefined") return;
    const canvas = document.getElementById(id);
    if (!canvas) return;
    destroy(id);
    const chart = new window.Chart(canvas.getContext("2d"), buildConfig(canvas.getContext("2d"), themeColors()));
    registry.set(id, chart);
  }

  /**
   * Donut gauge tunggal untuk pencapaian target atau porsi metrik.
   * @param {string} canvasId
   * @param {object} opts { ratio (0..1+ | null), color, label, actualText, remainingText }
   */
  function donutGauge(canvasId, opts) {
    const hasTarget = opts.ratio !== null && opts.ratio !== undefined && Number.isFinite(opts.ratio);
    const pct = hasTarget ? Math.max(0, opts.ratio) : 0;
    const filled = hasTarget ? Math.min(1, pct) : 0.001;
    const rem = Math.max(0, 1 - filled);

    render(canvasId, (_ctx, tc) => ({
      type: "doughnut",
      data: {
        labels: hasTarget ? [opts.label || "Tercapai", "Sisa Target"] : [opts.label || "Data Aktual"],
        datasets: [
          {
            data: hasTarget ? [filled, rem] : [1],
            backgroundColor: hasTarget ? [opts.color || "#4c93ff", tc.track] : [opts.color || "#64748b"],
            borderWidth: 0,
            hoverOffset: 3,
            borderRadius: hasTarget ? 8 : 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        cutout: "76%",
        animation: {
          animateRotate: true,
          duration: 680,
          easing: "easeOutQuart",
        },
        plugins: {
          legend: { display: false },
          tooltip: baseTooltip(tc, (ctx) => {
            if (!hasTarget) return ` ${opts.actualText || "Target belum tersedia"}`;
            if (ctx.dataIndex === 0) return ` ${opts.actualText || window.Utils.formatPct(pct)}`;
            return ` ${opts.remainingText || "Sisa: " + window.Utils.formatPct(rem)}`;
          }),
        },
      },
    }));
  }

  /**
   * Donut chart multi-segmen untuk distribusi kategori / ERO / operator.
   */
  function donutBreakdown(canvasId, items, isCurrency = true, legendPos = "bottom") {
    const clean = (items || []).filter((i) => Number(i.value) > 0);
    if (!clean.length) return;
    render(canvasId, (_ctx, tc) => ({
      type: "doughnut",
      data: {
        labels: clean.map((i) => i.label),
        datasets: [
          {
            data: clean.map((i) => i.value),
            backgroundColor: clean.map((i, idx) => i.color || tc.palette[idx % tc.palette.length]),
            borderWidth: 2,
            borderColor: tc.surface,
            hoverOffset: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "66%",
        animation: {
          animateRotate: true,
          duration: 680,
          easing: "easeOutQuart",
        },
        plugins: {
          legend: {
            position: legendPos,
            labels: {
              color: tc.tick,
              boxWidth: 9,
              usePointStyle: true,
              padding: 10,
              font: { size: 11.2, weight: "600" },
            },
          },
          tooltip: baseTooltip(tc, (c) => {
            const total = clean.reduce((s, x) => s + Number(x.value || 0), 0);
            const share = total > 0 ? window.Utils.formatPct(c.parsed / total) : "0%";
            const valStr = isCurrency ? window.Utils.formatIDR(c.parsed) : window.Utils.formatNum(c.parsed);
            return ` ${c.label}: ${valStr} (${share})`;
          }),
        },
      },
    }));
  }

  /**
   * Ring SVG tajam khusus halaman cetak A4 / PDF (tidak blur saat print!).
   */
  function donutRingSvg(ratio, color, centerText, subText, size = 96) {
    const r = 38;
    const circ = 2 * Math.PI * r;
    const hasRatio = ratio !== null && ratio !== undefined && Number.isFinite(ratio);
    const clamped = hasRatio ? Math.max(0, Math.min(1, ratio)) : 0;
    const dash = clamped * circ;
    const stroke = color || "#64748b";
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${window.Utils.escapeHtml(centerText)}">
        <circle cx="50" cy="50" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="10" />
        ${hasRatio ? `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${stroke}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 50 50)" />` : ""}
        <text x="50" y="49" text-anchor="middle" font-size="16" font-weight="800" fill="#0f172a">${window.Utils.escapeHtml(centerText)}</text>
        <text x="50" y="64" text-anchor="middle" font-size="9" font-weight="600" fill="#64748b">${window.Utils.escapeHtml(subText || "")}</text>
      </svg>`;
  }

  return {
    destroyAll,
    destroy,
    donutGauge,
    donutBreakdown,
    donutRingSvg,
  };
})();
