/**
 * Manajemen state global frontend (filter, kalender, SPA routing & cache).
 */
window.AppState = {
  user: null, // { username, displayName, role: 'ADMIN'|'ERO', eroName }
  token: null,
  activeView: "pencapaian",
  adminTab: "users",
  filterBarOpen: false,
  sort: {
    acc: "value",
    bolttech: "value",
    operator: "qty",
    overviewEro: "value",
  },
  filters: {
    year: "ALL",
    month: "ALL",
    dateStart: "",
    dateEnd: "",
    ero: "ALL",
    category: "ALL",
    excludeAnomalies: true,
  },
  calendar: {
    year: 2026,
    month: 12,
    selectedDate: "",
    monthData: null,
    dailyDetail: null,
    loadingMonth: false,
    loadingDetail: false,
    monthRequestVersion: 0,
    detailRequestVersion: 0,
  },
  dashboard: null,
  meta: null,
  lastUpdated: null,
  loading: false,
  refreshTimerId: null,
  adminUsers: [],
  adminTargets: {
    storeMonthlySales: null,
    storeMonthlyQty: null,
    storeDailySales: null,
    accDailyQty: null,
    bolttechDailyQty: null,
    operatorDailyQty: null,
    eroTargets: {},
    eroDailyTargets: {},
  },
  adminDataQuality: null,
};
