/**
 * Manajemen sesi autentikasi frontend.
 * CATATAN KEAMANAN:
 * - Pembatasan role di UI hanya untuk pengalaman pengguna.
 * - Validasi hak akses yang sesungguhnya dilakukan 100% di backend Apps Script.
 */
window.Auth = (() => {
  const KEY = window.APP_CONFIG.STORAGE_KEYS.SESSION;

  function loadStoredSession() {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.token || !parsed.user) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function saveSession(token, user) {
    window.AppState.token = token;
    window.AppState.user = user;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ token, user }));
    } catch (_) {}
  }

  function clearSession() {
    window.AppState.token = null;
    window.AppState.user = null;
    window.AppState.dashboard = null;
    window.AppState.lastUpdated = null;
    try {
      sessionStorage.removeItem(KEY);
    } catch (_) {}
  }

  function forceLogout(message) {
    if (window.App && typeof window.App.stopAutoRefresh === "function") {
      window.App.stopAutoRefresh();
    }
    clearSession();
    if (window.App && typeof window.App.showLoginView === "function") {
      window.App.showLoginView(message);
    }
  }

  function isAdmin() {
    return window.AppState.user && window.AppState.user.role === "ADMIN";
  }

  async function restore() {
    const stored = loadStoredSession();
    if (!stored) return false;
    window.AppState.token = stored.token;
    try {
      const user = await window.Api.me();
      saveSession(stored.token, user);
      return true;
    } catch (_) {
      clearSession();
      return false;
    }
  }

  async function login(username, password) {
    const result = await window.Api.login(username, password);
    saveSession(result.token, result.user);
    return result.user;
  }

  async function logout() {
    try {
      if (window.AppState.token) {
        await window.Api.logout();
      }
    } catch (_) {
      // Abaikan error network saat logout agar user tetap keluar bersih
    }
    forceLogout("");
  }

  return { restore, login, logout, forceLogout, isAdmin };
})();
