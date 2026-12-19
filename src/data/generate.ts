import { dayParts, isTwinDate } from "../lib/time";
import { CHANNELS, CITIES, FIRST_NAMES, PRODUCTS, SEASONAL_PRODUCT, type ChannelId } from "./catalog";

/**
 * Data di dashboard ini fiktif. Pesanan dibangkitkan dari tanggalnya sendiri (seeded),
 * jadi satu hari selalu menghasilkan pesanan yang sama, dan "hari ini" selalu ikut
 * tanggal sebenarnya tanpa perlu server atau database.
 */

export type OrderLine = { product: number; qty: number };

export type Order = {
  id: string;
  day: number;
  /** Menit sejak 00.00 WIB. */
  minute: number;
  channel: number;
  city: number;
  customer: string;
  returning: boolean;
  /** Angka acak tetap untuk menentukan nasib pesanan (selesai, batal, atau retur). */
  fate: number;
  lines: OrderLine[];
  units: number;
  revenue: number;
  cost: number;
  fee: number;
};

export type Dataset = {
  firstDay: number;
  today: number;
  /** Pesanan per hari, indeks 0 = firstDay, sudah urut menurut waktu. */
  days: Order[][];
};

/** Jumlah hari riwayat sebelum hari ini: 90 hari periode ditambah 90 hari pembanding. */
export const HISTORY_DAYS = 181;

const BASE_ORDERS = 88;
const DOW_FACTOR = [1.12, 0.92, 0.95, 0.97, 1.0, 1.06, 1.15];
const HOUR_WEIGHT = [0.6, 0.3, 0.2, 0.15, 0.2, 0.5, 1.2, 2.2, 3.2, 4.0, 4.6, 5.2, 6.4, 5.6, 4.4, 4.2, 4.6, 4.8, 5.4, 7.2, 8.4, 7.6, 5.0, 2.4];

export const CANCEL_RATE = 0.035;
export const RETURN_RATE = 0.02;

export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function pick(rand: () => number, weights: number[]): number {
  let total = 0;
  for (const w of weights) total += w;
  let r = rand() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}

/** Pengali jumlah pesanan untuk satu hari: pola mingguan, gajian, tanggal kembar, dan pertumbuhan. */
export function dayFactor(day: number, today: number): number {
  const { date, dow } = dayParts(day);
  let factor = DOW_FACTOR[dow];
  if (date >= 25 || date <= 2) factor *= 1.22;
  else if (date <= 5) factor *= 1.08;
  if (isTwinDate(day)) factor *= 2.3;
  else if (isTwinDate(day - 1)) factor *= 1.15;
  else if (isTwinDate(day + 1)) factor *= 0.9;
  return factor * Math.exp(-0.002 * Math.max(0, today - day));
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, "0");
}

export function generateDay(day: number, today: number): Order[] {
  const rand = mulberry32(day * 7919 + 17);
  const { year, month, date, dow } = dayParts(day);
  const twin = isTwinDate(day);
  const weekend = dow === 0 || dow === 6;
  const recency = 1 - Math.min(1, Math.max(0, today - day) / HISTORY_DAYS);
  const count = Math.round(BASE_ORDERS * dayFactor(day, today) * (0.88 + rand() * 0.24));

  const channelWeights = CHANNELS.map((channel) => {
    let weight = channel.weight;
    if (channel.id === "tiktok") weight *= 0.7 + 0.75 * recency;
    if (channel.id === "tokopedia") weight *= 1.12 - 0.22 * recency;
    if (twin && channel.id !== "whatsapp" && channel.id !== "website") weight *= 1.5;
    return weight;
  });
  const productWeights = PRODUCTS.map((product, index) => (index === SEASONAL_PRODUCT && month === 12 ? product.weight * 2.8 : product.weight));
  const cityWeights = CITIES.map((city) => city.weight);

  const orders: Order[] = [];
  for (let n = 0; n < count; n++) {
    const channel = pick(rand, channelWeights);
    const channelId: ChannelId = CHANNELS[channel].id;
    const hourWeights = HOUR_WEIGHT.map((weight, hour) => {
      let w = weight;
      if (weekend && hour >= 9 && hour <= 15) w *= 1.25;
      if (channelId === "tiktok" && hour >= 19 && hour <= 22) w *= 1.9;
      if (channelId === "whatsapp") w *= hour >= 8 && hour <= 17 ? 1.5 : 0.6;
      return w;
    });
    const minute = pick(rand, hourWeights) * 60 + Math.floor(rand() * 60);

    const direct = channelId === "whatsapp" || channelId === "website";
    const lineCount = 1 + pick(rand, direct ? [34, 34, 20, 12] : [56, 29, 11, 4]);
    const lines: OrderLine[] = [];
    const weights = productWeights.slice();
    for (let i = 0; i < lineCount; i++) {
      const product = pick(rand, weights);
      weights[product] = 0;
      lines.push({ product, qty: 1 + pick(rand, direct ? [58, 28, 14] : [72, 21, 7]) });
    }

    let units = 0;
    let revenue = 0;
    let cost = 0;
    for (const line of lines) {
      units += line.qty;
      revenue += PRODUCTS[line.product].price * line.qty;
      cost += PRODUCTS[line.product].cost * line.qty;
    }

    orders.push({
      id: "",
      day,
      minute,
      channel,
      city: pick(rand, cityWeights),
      customer: `${FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)]} ${String.fromCharCode(65 + Math.floor(rand() * 26))}.`,
      returning: rand() < CHANNELS[channel].repeat,
      fate: rand(),
      lines,
      units,
      revenue,
      cost,
      fee: Math.round(revenue * CHANNELS[channel].fee),
    });
  }

  orders.sort((a, b) => a.minute - b.minute);
  const prefix = `TL-${pad(year % 100, 2)}${pad(month, 2)}${pad(date, 2)}`;
  orders.forEach((order, index) => {
    order.id = `${prefix}-${pad(index + 1, 3)}`;
  });
  return orders;
}

export function generateDataset(today: number): Dataset {
  const firstDay = today - HISTORY_DAYS;
  const days: Order[][] = [];
  for (let day = firstDay; day <= today; day++) days.push(generateDay(day, today));
  return { firstDay, today, days };
}

/** Pesanan batal dan retur tidak dihitung sebagai omzet. */
export function isCounted(order: Order): boolean {
  return order.fate >= CANCEL_RATE + RETURN_RATE;
}

export type OrderStatus = "new" | "packing" | "shipped" | "done" | "cancelled" | "returned";

/** Status sebuah pesanan dilihat dari umurnya pada saat `day` dan `minute` sekarang. */
export function statusOf(order: Order, day: number, minute: number): OrderStatus {
  const ageHours = ((day - order.day) * 1440 + (minute - order.minute)) / 60;
  if (order.fate < CANCEL_RATE) return ageHours >= 1 ? "cancelled" : "new";
  if (order.fate < CANCEL_RATE + RETURN_RATE && ageHours >= 96) return "returned";
  if (ageHours < 2) return "new";
  if (ageHours < 9) return "packing";
  if (ageHours < 72) return "shipped";
  return "done";
}
