/**
 * Konfigurasi non-rahasia frontend iBox Gianyar Premium Dashboard.
 * PENTING:
 * - JANGAN menyimpan password, token, secret key, atau Spreadsheet ID di file ini.
 * - DEFAULT_API_URL adalah endpoint Web App Google Apps Script produksi yang sudah di-deploy.
 */
window.APP_CONFIG = Object.freeze({
  STORE_NAME: "iBox Gianyar",
  STORE_CODE: "X162",
  TIMEZONE: "Asia/Makassar",
  DEFAULT_API_URL: "https://script.google.com/macros/s/AKfycbwhxntk4ZYOmUd2elcAyPH--3KG1JuhRPkCVQheD7JuUIdhJQ5lmCvm8DWsfHs4t9bf/exec",
  AUTO_REFRESH_MS: 60000, // 60 detik (live polling)
  CLIENT_CACHE_TTL_MS: 45000, // cache klien ringan agar pindah menu/tanggal instan
  REQUEST_TIMEOUT_MS: 25000,
  STORAGE_KEYS: Object.freeze({
    API_URL: "ibox_gyr_api_url",
    SESSION: "ibox_gyr_session",
    THEME: "ibox_gyr_theme",
    SIDEBAR_WIDTH: "ibox_gyr_sidebar_w",
    SIDEBAR_COLLAPSED: "ibox_gyr_sidebar_collapsed",
    TABLE_COL_WIDTHS: "ibox_gyr_table_cols_v1",
  }),
  MONTH_NAMES: Object.freeze([
    "",
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ]),
});
