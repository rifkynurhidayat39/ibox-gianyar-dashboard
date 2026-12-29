/**
 * Lapisan komunikasi API ke Google Apps Script Web App (Read-Only).
 * Fitur optimasi performa:
 * - In-memory TTL cache per action + key (menghindari request berulang saat pindah menu/tanggal)
 * - In-flight request deduplication
 * - Clear cache otomatis saat refresh manual atau perubahan target/user
 * - Kompatibel CORS GitHub Pages via POST text/plain
 */
window.Api = (() => {
  const memCache = new Map();
  const inFlight = new Map();

  function getApiUrl() {
    try {
      const saved = localStorage.getItem(window.APP_CONFIG.STORAGE_KEYS.API_URL);
      if (saved && saved.trim()) return saved.trim();
    } catch (_) {}
    return window.APP_CONFIG.DEFAULT_API_URL || "";
  }

  function setApiUrl(url) {
    const clean = String(url || "").trim();
    if (clean && !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/i.test(clean)) {
      throw new Error(
        "Format URL harus berupa Web App Google Apps Script valid (https://script.google.com/macros/s/.../exec)."
      );
    }
    localStorage.setItem(window.APP_CONFIG.STORAGE_KEYS.API_URL, clean);
    clearCache();
    return clean;
  }

  function clearCache(prefix = "") {
    if (!prefix) {
      memCache.clear();
      return;
    }
    for (const k of memCache.keys()) {
      if (k.startsWith(prefix)) memCache.delete(k);
    }
  }

  async function request(action, payload = {}, options = {}) {
    const url = getApiUrl();
    if (!url) {
      const err = new Error(
        "Endpoint API belum dikonfigurasi. Klik 'Konfigurasi Endpoint API' dan masukkan URL Web App Google Apps Script."
      );
      err.code = "NO_API_URL";
      throw err;
    }

    const useCache = Boolean(options.cacheTtlMs && !options.bypassCache);
    const cacheKey = `${action}::${window.AppState.token ? window.AppState.token.slice(0, 8) : "anon"}::${JSON.stringify(payload)}`;

    if (useCache) {
      const hit = memCache.get(cacheKey);
      if (hit && Date.now() - hit.at < options.cacheTtlMs) {
        return hit.data;
      }
      if (inFlight.has(cacheKey)) {
        return inFlight.get(cacheKey);
      }
    }

    const promise = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), window.APP_CONFIG.REQUEST_TIMEOUT_MS);

      try {
        const body = {
          action,
          token: options.skipAuth ? undefined : window.AppState.token || undefined,
          payload,
        };

        const res = await fetch(url, {
          method: "POST",
          redirect: "follow",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`Server merespons HTTP ${res.status}.`);
        }

        const data = await res.json();
        if (!data || typeof data !== "object") {
          throw new Error("Format respons API tidak valid.");
        }

        if (!data.ok) {
          const err = new Error(data.error || "Permintaan API gagal.");
          err.code = data.code || "API_ERROR";
          err.status = data.status || 400;
          if (err.status === 401 && !options.skipAuth && window.Auth) {
            clearCache();
            window.Auth.forceLogout("Sesi Anda telah berakhir. Silakan login kembali.");
          }
          throw err;
        }

        if (useCache) {
          memCache.set(cacheKey, { at: Date.now(), data: data.data });
        }
        return data.data;
      } catch (err) {
        if (err.name === "AbortError") {
          throw new Error("Koneksi ke API melebihi batas waktu. Periksa koneksi internet lalu coba lagi.");
        }
        throw err;
      } finally {
        clearTimeout(timer);
        inFlight.delete(cacheKey);
      }
    })();

    if (useCache) inFlight.set(cacheKey, promise);
    return promise;
  }

  const TTL = () => window.APP_CONFIG.CLIENT_CACHE_TTL_MS || 45000;

  return {
    getApiUrl,
    setApiUrl,
    clearCache,
    login: (username, password) => {
      clearCache();
      return request("auth.login", { username, password }, { skipAuth: true });
    },
    logout: () => {
      clearCache();
      return request("auth.logout", {});
    },
    me: () => request("auth.me", {}),
    getDashboard: (filters, forceRefresh = false) => {
      if (forceRefresh) clearCache();
      return request(
        "dashboard.get",
        { filters, forceRefresh },
        { cacheTtlMs: TTL(), bypassCache: forceRefresh }
      );
    },
    getCalendarMonth: (year, month, excludeAnomalies = true, forceRefresh = false) =>
      request(
        "calendar.month",
        { year, month, excludeAnomalies, forceRefresh },
        { cacheTtlMs: TTL(), bypassCache: forceRefresh }
      ),
    getDailyDetail: (date, excludeAnomalies = true, forceRefresh = false) =>
      request(
        "daily.detail",
        { date, excludeAnomalies, forceRefresh },
        { cacheTtlMs: TTL(), bypassCache: forceRefresh }
      ),
    getPrintReport: (date, scope, excludeAnomalies = true) =>
      request("report.print", { date, scope, excludeAnomalies }),
    adminListUsers: () => request("admin.listUsers", {}),
    adminSaveUser: (userPayload) => {
      clearCache();
      return request("admin.saveUser", userPayload);
    },
    adminDeleteUser: (username) => {
      clearCache();
      return request("admin.deleteUser", { username });
    },
    adminGetTargets: () => request("admin.getTargets", {}),
    adminSaveTargets: (targets) => {
      clearCache();
      return request("admin.saveTargets", targets);
    },
    adminGetDataQuality: () => request("admin.getDataQuality", {}),
    adminExportCsv: (filters) => request("admin.exportCsv", { filters }),
  };
})();
