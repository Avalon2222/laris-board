import type { OrderStatus } from "../data/generate";
import type { RangeId, StockLevel } from "./analytics";
import type { Lang } from "./format";

export const AGENCY_URL = "https://adfa-stones.vercel.app";
export const REPO_URL = "https://github.com/Avalon2222/laris-board";

type Text = {
  conceptNote: string;
  conceptCta: string;
  title: string;
  comparedWith: string;
  live: string;
  updated: (time: string) => string;
  themeToLight: string;
  themeToDark: string;
  language: string;
  filters: string;
  rangeGroup: string;
  range: Record<RangeId, string>;
  rangeNoun: Record<RangeId, string>;
  previousNoun: Record<RangeId, string>;
  channelGroup: string;
  allChannels: string;
  exportCsv: string;
  exported: (count: number) => string;
  insightsTitle: string;
  kpi: { revenue: string; orders: string; aov: string; profit: string; profitHint: (margin: string) => string };
  versus: (previous: string) => string;
  noComparison: string;
  trendTitle: Record<"revenue" | "pace", string>;
  trendSub: Record<"day" | "hour" | "hourly", string>;
  viewTotal: string;
  viewChannel: string;
  viewGroup: string;
  showTable: string;
  showChart: string;
  thisPeriod: string;
  lastPeriod: string;
  today: string;
  yesterday: string;
  twinPromo: (label: string) => string;
  chartHelp: string;
  date: string;
  hour: string;
  total: string;
  channelsTitle: string;
  channelsSub: string;
  ofRevenue: (share: string) => string;
  ordersCount: (count: string) => string;
  marginNote: (best: string, bestMargin: string, worst: string, worstMargin: string) => string;
  productsTitle: string;
  productsSub: string;
  sortGroup: string;
  sortRevenue: string;
  sortUnits: string;
  product: string;
  units: string;
  revenue: string;
  margin: string;
  trend: string;
  changeCol: string;
  showAll: (count: number) => string;
  showLess: string;
  category: Record<"sambal" | "camilan" | "pelengkap" | "paket", string>;
  stockTitle: string;
  stockSub: string;
  stockLevel: Record<StockLevel, string>;
  stockLeft: (stock: string) => string;
  runsOut: (days: string) => string;
  leadTime: (days: number) => string;
  lateWarning: string;
  suggestion: (qty: string) => string;
  copyList: string;
  copied: string;
  copyFailed: string;
  stockSafe: (count: number) => string;
  allSafe: string;
  restockMessage: (brand: string, date: string) => string;
  pcs: string;
  days: string;
  watchTitle: string;
  heatTitle: string;
  heatSub: string;
  heatFallback: string;
  heatBusiest: (day: string, hour: string, value: string) => string;
  heatCell: (day: string, hour: string, value: string) => string;
  less: string;
  more: string;
  buyersTitle: string;
  repeatLabel: string;
  repeatHint: string;
  topCities: string;
  otherCities: string;
  ordersTitle: string;
  ordersSub: (count: string) => string;
  search: string;
  searchPlaceholder: string;
  statusFilter: string;
  allStatus: string;
  status: Record<OrderStatus, string>;
  orderId: string;
  time: string;
  channel: string;
  customer: string;
  items: string;
  moreItems: (count: number) => string;
  amount: string;
  statusCol: string;
  noOrders: string;
  pageInfo: (from: number, to: number, total: string) => string;
  prev: string;
  next: string;
  footerNote: string;
  footerCta: string;
  footerButton: string;
  sourceCode: string;
  insight: {
    revenueUp: (range: string, value: string, change: string, previous: string) => string;
    revenueDown: (range: string, value: string, change: string, previous: string) => string;
    revenueFlat: (range: string, value: string) => string;
    bestDay: (date: string, value: string) => string;
    bestDayTwin: (date: string, value: string, label: string) => string;
    bestHour: (hour: string, count: string) => string;
    channelGrowth: (name: string, change: string, share: string) => string;
    channelTop: (name: string, share: string) => string;
    stockAlert: (count: number, name: string, stock: string, days: string, lead: number) => string;
    stockFine: string;
  };
};

export const text: Record<Lang, Text> = {
  id: {
    conceptNote: "Concept project oleh ADFA STONES. Brand dan seluruh angka di halaman ini fiktif.",
    conceptCta: "Buat dashboard untuk bisnis Anda",
    title: "Ringkasan penjualan",
    comparedWith: "dibanding",
    live: "Live",
    updated: (time) => `Diperbarui ${time} WIB`,
    themeToLight: "Ganti ke tema terang",
    themeToDark: "Ganti ke tema gelap",
    language: "Bahasa",
    filters: "Filter",
    rangeGroup: "Rentang waktu",
    range: { today: "Hari ini", "7d": "7 hari", "30d": "30 hari", "90d": "90 hari" },
    rangeNoun: { today: "hari ini", "7d": "7 hari terakhir", "30d": "30 hari terakhir", "90d": "90 hari terakhir" },
    previousNoun: { today: "kemarin pada jam yang sama", "7d": "7 hari sebelumnya", "30d": "30 hari sebelumnya", "90d": "90 hari sebelumnya" },
    channelGroup: "Channel penjualan",
    allChannels: "Semua channel",
    exportCsv: "Ekspor CSV",
    exported: (count) => `${count} pesanan diekspor`,
    insightsTitle: "Yang perlu Anda tahu",
    kpi: {
      revenue: "Omzet",
      orders: "Pesanan",
      aov: "Rata-rata nilai pesanan",
      profit: "Laba kotor",
      profitHint: (margin) => `Margin ${margin} setelah HPP dan biaya platform`,
    },
    versus: (previous) => `vs ${previous}`,
    noComparison: "Belum ada pembanding",
    trendTitle: { revenue: "Tren omzet", pace: "Laju omzet hari ini" },
    trendSub: { day: "Omzet per hari", hour: "Omzet kumulatif per jam, WIB", hourly: "Omzet per jam, WIB" },
    viewTotal: "Total",
    viewChannel: "Per channel",
    viewGroup: "Tampilan grafik",
    showTable: "Lihat tabel",
    showChart: "Lihat grafik",
    thisPeriod: "Periode ini",
    lastPeriod: "Periode sebelumnya",
    today: "Hari ini",
    yesterday: "Kemarin",
    twinPromo: (label) => `Promo ${label}`,
    chartHelp: "Gunakan tombol panah kiri dan kanan untuk membaca nilai tiap titik.",
    date: "Tanggal",
    hour: "Jam",
    total: "Total",
    channelsTitle: "Omzet per channel",
    channelsSub: "Dari mana pesanan datang",
    ofRevenue: (share) => `${share} omzet`,
    ordersCount: (count) => `${count} pesanan`,
    marginNote: (best, bestMargin, worst, worstMargin) =>
      `Margin tertinggi di ${best} (${bestMargin}), terendah di ${worst} (${worstMargin}) karena potongan platform.`,
    productsTitle: "Produk terlaris",
    productsSub: "Peringkat produk pada periode ini",
    sortGroup: "Urutkan produk",
    sortRevenue: "Omzet",
    sortUnits: "Unit",
    product: "Produk",
    units: "Unit",
    revenue: "Omzet",
    margin: "Margin",
    trend: "Tren",
    changeCol: "Perubahan",
    showAll: (count) => `Tampilkan semua ${count} produk`,
    showLess: "Tampilkan lebih sedikit",
    category: { sambal: "Sambal", camilan: "Camilan", pelengkap: "Pelengkap", paket: "Paket" },
    stockTitle: "Stok menipis",
    stockSub: "Dihitung dari kecepatan jual 14 hari terakhir",
    stockLevel: { critical: "Kritis", low: "Menipis", ok: "Aman" },
    stockLeft: (stock) => `Sisa ${stock} pcs`,
    runsOut: (days) => `habis dalam ±${days} hari`,
    leadTime: (days) => `Restok butuh ${days} hari`,
    lateWarning: "Akan habis sebelum restok tiba",
    suggestion: (qty) => `Saran restok ${qty} pcs`,
    copyList: "Salin daftar restok",
    copied: "Daftar restok tersalin",
    copyFailed: "Gagal menyalin, coba lagi",
    stockSafe: (count) => `${count} produk lain stoknya aman`,
    allSafe: "Semua stok aman. Tidak ada yang perlu direstok minggu ini.",
    restockMessage: (brand, date) => `Daftar restok ${brand} (${date})`,
    pcs: "pcs",
    days: "hari",
    watchTitle: "Berikutnya yang perlu dipantau",
    heatTitle: "Jam ramai pesanan",
    heatSub: "Rata-rata pesanan per jam, WIB",
    heatFallback: "Memakai 7 hari terakhir agar polanya terlihat",
    heatBusiest: (day, hour, value) => `Paling ramai: ${day} pukul ${hour}, rata-rata ${value} pesanan per jam.`,
    heatCell: (day, hour, value) => `${day} pukul ${hour}: rata-rata ${value} pesanan`,
    less: "Sepi",
    more: "Ramai",
    buyersTitle: "Pembeli",
    repeatLabel: "Pesanan dari pelanggan lama",
    repeatHint: "Semakin tinggi, semakin murah biaya mendapatkan pesanan",
    topCities: "Kota dengan omzet tertinggi",
    otherCities: "Kota lain",
    ordersTitle: "Pesanan terbaru",
    ordersSub: (count) => `${count} pesanan pada periode ini`,
    search: "Cari pesanan",
    searchPlaceholder: "Cari ID, pelanggan, kota, atau produk",
    statusFilter: "Status pesanan",
    allStatus: "Semua status",
    status: { new: "Baru", packing: "Dikemas", shipped: "Dikirim", done: "Selesai", cancelled: "Dibatalkan", returned: "Retur" },
    orderId: "ID pesanan",
    time: "Waktu",
    channel: "Channel",
    customer: "Pelanggan",
    items: "Produk",
    moreItems: (count) => `+${count} lainnya`,
    amount: "Total",
    statusCol: "Status",
    noOrders: "Tidak ada pesanan yang cocok dengan pencarian ini.",
    pageInfo: (from, to, total) => `${from}–${to} dari ${total}`,
    prev: "Sebelumnya",
    next: "Berikutnya",
    footerNote:
      "Laris Board adalah concept project buatan ADFA STONES. Tiga Lesung bukan brand sungguhan, dan seluruh pesanan dibangkitkan otomatis dari tanggal hari ini. Di proyek nyata, angka ini ditarik langsung dari marketplace, WhatsApp, dan website Anda.",
    footerCta: "Ingin semua channel penjualan Anda terbaca dalam satu layar?",
    footerButton: "Ceritakan bisnis Anda",
    sourceCode: "Kode sumber",
    insight: {
      revenueUp: (range, value, change, previous) => `Omzet ${range} mencapai ${value}, naik ${change} dibanding ${previous}.`,
      revenueDown: (range, value, change, previous) => `Omzet ${range} sebesar ${value}, turun ${change} dibanding ${previous}.`,
      revenueFlat: (range, value) => `Omzet ${range} sebesar ${value}.`,
      bestDay: (date, value) => `Hari terbaik jatuh pada ${date} dengan omzet ${value}.`,
      bestDayTwin: (date, value, label) => `Hari terbaik jatuh pada ${date} (promo ${label}) dengan omzet ${value}.`,
      bestHour: (hour, count) => `Jam paling ramai sejauh ini pukul ${hour} dengan ${count} pesanan.`,
      channelGrowth: (name, change, share) => `${name} tumbuh paling cepat, ${change}, dan kini menyumbang ${share} omzet.`,
      channelTop: (name, share) => `${name} masih menjadi channel terbesar dengan ${share} omzet.`,
      stockAlert: (count, name, stock, days, lead) =>
        `${count} produk perlu direstok. ${name} tinggal ${stock} pcs, cukup untuk ±${days} hari, padahal restok butuh ${lead} hari.`,
      stockFine: "Semua stok aman untuk setidaknya satu minggu ke depan.",
    },
  },
  en: {
    conceptNote: "Concept project by ADFA STONES. The brand and every number on this page are fictional.",
    conceptCta: "Get a dashboard for your business",
    title: "Sales overview",
    comparedWith: "compared with",
    live: "Live",
    updated: (time) => `Updated ${time} WIB`,
    themeToLight: "Switch to light theme",
    themeToDark: "Switch to dark theme",
    language: "Language",
    filters: "Filters",
    rangeGroup: "Time range",
    range: { today: "Today", "7d": "7 days", "30d": "30 days", "90d": "90 days" },
    rangeNoun: { today: "today", "7d": "the last 7 days", "30d": "the last 30 days", "90d": "the last 90 days" },
    previousNoun: { today: "yesterday at the same hour", "7d": "the 7 days before", "30d": "the 30 days before", "90d": "the 90 days before" },
    channelGroup: "Sales channel",
    allChannels: "All channels",
    exportCsv: "Export CSV",
    exported: (count) => `${count} orders exported`,
    insightsTitle: "What you need to know",
    kpi: {
      revenue: "Revenue",
      orders: "Orders",
      aov: "Average order value",
      profit: "Gross profit",
      profitHint: (margin) => `${margin} margin after product cost and platform fees`,
    },
    versus: (previous) => `vs ${previous}`,
    noComparison: "Nothing to compare yet",
    trendTitle: { revenue: "Revenue trend", pace: "Today's revenue pace" },
    trendSub: { day: "Revenue per day", hour: "Cumulative revenue by hour, WIB", hourly: "Revenue by hour, WIB" },
    viewTotal: "Total",
    viewChannel: "By channel",
    viewGroup: "Chart view",
    showTable: "View table",
    showChart: "View chart",
    thisPeriod: "This period",
    lastPeriod: "Previous period",
    today: "Today",
    yesterday: "Yesterday",
    twinPromo: (label) => `${label} sale`,
    chartHelp: "Use the left and right arrow keys to read each point.",
    date: "Date",
    hour: "Hour",
    total: "Total",
    channelsTitle: "Revenue by channel",
    channelsSub: "Where the orders come from",
    ofRevenue: (share) => `${share} of revenue`,
    ordersCount: (count) => `${count} orders`,
    marginNote: (best, bestMargin, worst, worstMargin) =>
      `Highest margin on ${best} (${bestMargin}), lowest on ${worst} (${worstMargin}) because of platform fees.`,
    productsTitle: "Best sellers",
    productsSub: "Product ranking for this period",
    sortGroup: "Sort products",
    sortRevenue: "Revenue",
    sortUnits: "Units",
    product: "Product",
    units: "Units",
    revenue: "Revenue",
    margin: "Margin",
    trend: "Trend",
    changeCol: "Change",
    showAll: (count) => `Show all ${count} products`,
    showLess: "Show fewer",
    category: { sambal: "Sambal", camilan: "Snacks", pelengkap: "Condiments", paket: "Bundles" },
    stockTitle: "Low stock",
    stockSub: "Based on the last 14 days of sales",
    stockLevel: { critical: "Critical", low: "Low", ok: "Healthy" },
    stockLeft: (stock) => `${stock} pcs left`,
    runsOut: (days) => `runs out in ~${days} days`,
    leadTime: (days) => `Restock takes ${days} days`,
    lateWarning: "Will run out before the restock arrives",
    suggestion: (qty) => `Suggested restock ${qty} pcs`,
    copyList: "Copy restock list",
    copied: "Restock list copied",
    copyFailed: "Could not copy, please try again",
    stockSafe: (count) => `${count} other products are well stocked`,
    allSafe: "All stock is healthy. Nothing to restock this week.",
    restockMessage: (brand, date) => `${brand} restock list (${date})`,
    pcs: "pcs",
    days: "days",
    watchTitle: "Next to keep an eye on",
    heatTitle: "Busiest hours",
    heatSub: "Average orders per hour, WIB",
    heatFallback: "Using the last 7 days so the pattern shows",
    heatBusiest: (day, hour, value) => `Busiest slot: ${day} at ${hour}, ${value} orders an hour on average.`,
    heatCell: (day, hour, value) => `${day} at ${hour}: ${value} orders on average`,
    less: "Quiet",
    more: "Busy",
    buyersTitle: "Buyers",
    repeatLabel: "Orders from returning customers",
    repeatHint: "The higher this is, the cheaper each order is to win",
    topCities: "Cities with the highest revenue",
    otherCities: "Other cities",
    ordersTitle: "Recent orders",
    ordersSub: (count) => `${count} orders in this period`,
    search: "Search orders",
    searchPlaceholder: "Search ID, customer, city or product",
    statusFilter: "Order status",
    allStatus: "All statuses",
    status: { new: "New", packing: "Packing", shipped: "Shipped", done: "Completed", cancelled: "Cancelled", returned: "Returned" },
    orderId: "Order ID",
    time: "Time",
    channel: "Channel",
    customer: "Customer",
    items: "Products",
    moreItems: (count) => `+${count} more`,
    amount: "Total",
    statusCol: "Status",
    noOrders: "No orders match this search.",
    pageInfo: (from, to, total) => `${from}–${to} of ${total}`,
    prev: "Previous",
    next: "Next",
    footerNote:
      "Laris Board is a concept project by ADFA STONES. Tiga Lesung is not a real brand, and every order is generated from today's date. On a real project these numbers come straight from your marketplaces, WhatsApp and website.",
    footerCta: "Want every sales channel readable on one screen?",
    footerButton: "Tell us about your business",
    sourceCode: "Source code",
    insight: {
      revenueUp: (range, value, change, previous) => `Revenue for ${range} reached ${value}, up ${change} from ${previous}.`,
      revenueDown: (range, value, change, previous) => `Revenue for ${range} came to ${value}, down ${change} from ${previous}.`,
      revenueFlat: (range, value) => `Revenue for ${range} came to ${value}.`,
      bestDay: (date, value) => `The best day was ${date} with ${value} in revenue.`,
      bestDayTwin: (date, value, label) => `The best day was ${date} (the ${label} sale) with ${value} in revenue.`,
      bestHour: (hour, count) => `The busiest hour so far is ${hour} with ${count} orders.`,
      channelGrowth: (name, change, share) => `${name} is growing fastest, ${change}, and now brings in ${share} of revenue.`,
      channelTop: (name, share) => `${name} is still the largest channel with ${share} of revenue.`,
      stockAlert: (count, name, stock, days, lead) =>
        `${count} products need restocking. ${name} has ${stock} pcs left, enough for ~${days} days, while a restock takes ${lead} days.`,
      stockFine: "All stock is healthy for at least the coming week.",
    },
  },
};
