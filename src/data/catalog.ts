export type ChannelId = "website" | "shopee" | "tokopedia" | "whatsapp" | "tiktok";

export type Channel = {
  id: ChannelId;
  name: string;
  /** Potongan platform atau payment gateway, sebagai bagian dari omzet. */
  fee: number;
  /** Bobot porsi pesanan. */
  weight: number;
  /** Peluang sebuah pesanan datang dari pelanggan lama. */
  repeat: number;
};

/** Urutan ini juga menjadi urutan warna dan urutan tumpukan di grafik, jadi jangan diubah. */
export const CHANNELS: Channel[] = [
  { id: "website", name: "Website", fee: 0.02, weight: 10, repeat: 0.46 },
  { id: "shopee", name: "Shopee", fee: 0.085, weight: 34, repeat: 0.29 },
  { id: "tokopedia", name: "Tokopedia", fee: 0.07, weight: 19, repeat: 0.31 },
  { id: "whatsapp", name: "WhatsApp", fee: 0, weight: 13, repeat: 0.63 },
  { id: "tiktok", name: "TikTok Shop", fee: 0.09, weight: 20, repeat: 0.17 },
];

export const CHANNEL_INDEX: Record<ChannelId, number> = { website: 0, shopee: 1, tokopedia: 2, whatsapp: 3, tiktok: 4 };

export type Category = "sambal" | "camilan" | "pelengkap" | "paket";

export type Product = {
  sku: string;
  name: string;
  size: string;
  category: Category;
  price: number;
  /** Harga pokok per unit. */
  cost: number;
  /** Bobot popularitas. */
  weight: number;
};

export const PRODUCTS: Product[] = [
  { sku: "SB-01", name: "Sambal Bawang Original", size: "150 g", category: "sambal", price: 32_000, cost: 14_500, weight: 10 },
  { sku: "SB-02", name: "Sambal Bawang Level 5", size: "150 g", category: "sambal", price: 34_000, cost: 15_000, weight: 7 },
  { sku: "SB-03", name: "Sambal Cumi Asin", size: "150 g", category: "sambal", price: 45_000, cost: 23_000, weight: 8 },
  { sku: "SB-04", name: "Sambal Roa Manado", size: "150 g", category: "sambal", price: 48_000, cost: 25_500, weight: 4 },
  { sku: "SB-05", name: "Sambal Ijo Padang", size: "150 g", category: "sambal", price: 33_000, cost: 15_500, weight: 4.5 },
  { sku: "SB-06", name: "Sambal Matah Bali", size: "150 g", category: "sambal", price: 38_000, cost: 19_000, weight: 3.5 },
  { sku: "SB-07", name: "Sambal Teri Medan", size: "150 g", category: "sambal", price: 42_000, cost: 21_000, weight: 4 },
  { sku: "SB-08", name: "Sambal Andaliman", size: "150 g", category: "sambal", price: 44_000, cost: 23_000, weight: 2 },
  { sku: "CM-01", name: "Keripik Singkong Balado", size: "200 g", category: "camilan", price: 24_000, cost: 10_500, weight: 6 },
  { sku: "CM-02", name: "Basreng Daun Jeruk", size: "150 g", category: "camilan", price: 22_000, cost: 9_500, weight: 9 },
  { sku: "CM-03", name: "Makaroni Bantat Pedas", size: "150 g", category: "camilan", price: 18_000, cost: 7_500, weight: 5.5 },
  { sku: "CM-04", name: "Keripik Tempe Sagu", size: "200 g", category: "camilan", price: 26_000, cost: 12_000, weight: 3 },
  { sku: "CM-05", name: "Kerupuk Kulit Sambal", size: "100 g", category: "camilan", price: 28_000, cost: 14_000, weight: 2.5 },
  { sku: "PL-01", name: "Bawang Goreng Brebes", size: "100 g", category: "pelengkap", price: 29_000, cost: 15_000, weight: 5 },
  { sku: "PL-02", name: "Abon Cabe Kering", size: "80 g", category: "pelengkap", price: 27_000, cost: 12_500, weight: 3 },
  { sku: "PL-03", name: "Minyak Cabe Bawang", size: "120 ml", category: "pelengkap", price: 36_000, cost: 16_500, weight: 3.5 },
  { sku: "PK-01", name: "Paket Trio Sambal", size: "3 jar", category: "paket", price: 99_000, cost: 47_000, weight: 4 },
  { sku: "PK-02", name: "Hampers Lesung", size: "6 item", category: "paket", price: 189_000, cost: 98_000, weight: 1.1 },
];

/** Indeks produk yang penjualannya naik musiman di bulan Desember. */
export const SEASONAL_PRODUCT = 17;

export type City = { name: string; weight: number };

export const CITIES: City[] = [
  { name: "Jakarta", weight: 21 },
  { name: "Surabaya", weight: 9 },
  { name: "Bandung", weight: 8.5 },
  { name: "Bekasi", weight: 7 },
  { name: "Tangerang", weight: 6.5 },
  { name: "Solo", weight: 6 },
  { name: "Yogyakarta", weight: 5.5 },
  { name: "Semarang", weight: 5 },
  { name: "Depok", weight: 4.5 },
  { name: "Medan", weight: 4 },
  { name: "Bogor", weight: 3.5 },
  { name: "Malang", weight: 3 },
  { name: "Makassar", weight: 2.5 },
  { name: "Denpasar", weight: 2.5 },
  { name: "Palembang", weight: 2 },
  { name: "Balikpapan", weight: 1.5 },
  { name: "Pekanbaru", weight: 1.5 },
  { name: "Banjarmasin", weight: 1 },
];

export const FIRST_NAMES = [
  "Rina", "Dewi", "Sari", "Putri", "Ayu", "Indah", "Wulan", "Fitri", "Nadia", "Maya",
  "Lina", "Tika", "Yuni", "Ratna", "Mega", "Citra", "Dian", "Nisa", "Rani", "Vina",
  "Budi", "Agus", "Andi", "Rizky", "Fajar", "Dimas", "Bayu", "Eko", "Hendra", "Yoga",
  "Arif", "Reza", "Ilham", "Galih", "Adit", "Bima", "Rudi", "Joko", "Iwan", "Tono",
];

export const BRAND = {
  name: "Tiga Lesung",
  tagline: { id: "Sambal dan camilan rumahan dari Solo", en: "Home-made sambal and snacks from Solo" },
};
