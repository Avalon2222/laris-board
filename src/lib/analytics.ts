import { CHANNELS, CITIES, PRODUCTS } from "../data/catalog";
import { isCounted, type Dataset, type Order } from "../data/generate";
import { dayParts, type Clock } from "./time";

export type RangeId = "today" | "7d" | "30d" | "90d";
export const RANGES: RangeId[] = ["today", "7d", "30d", "90d"];
const RANGE_DAYS: Record<RangeId, number> = { today: 1, "7d": 7, "30d": 30, "90d": 90 };

export type Period = {
  start: number;
  end: number;
  /** Batas menit di hari terakhir, hanya dipakai saat periode menyentuh hari yang sedang berjalan. */
  cutoff: number | null;
  granularity: "hour" | "day";
};

/**
 * Rentang beberapa hari selalu berakhir kemarin supaya hanya membandingkan hari yang sudah lengkap.
 * "Hari ini" dibandingkan dengan kemarin sampai jam yang sama.
 */
export function periodsFor(range: RangeId, clock: Clock): { current: Period; previous: Period } {
  if (range === "today") {
    return {
      current: { start: clock.day, end: clock.day, cutoff: clock.minute, granularity: "hour" },
      previous: { start: clock.day - 1, end: clock.day - 1, cutoff: clock.minute, granularity: "hour" },
    };
  }
  const length = RANGE_DAYS[range];
  const end = clock.day - 1;
  const start = end - length + 1;
  return {
    current: { start, end, cutoff: null, granularity: "day" },
    previous: { start: start - length, end: start - 1, cutoff: null, granularity: "day" },
  };
}

export type Totals = { revenue: number; orders: number; units: number; profit: number; returning: number };

export type Bucket = Totals & {
  /** Nomor hari, atau jam (0 sampai 23) untuk periode satu hari. */
  key: number;
  byChannel: number[];
};

export type Summary = Totals & {
  period: Period;
  buckets: Bucket[];
  byChannel: Totals[];
  byProduct: { revenue: number; units: number; profit: number; series: number[] }[];
  byCity: { revenue: number; orders: number }[];
  /** Jumlah pesanan per [hari dalam minggu][jam]. */
  heat: number[][];
  /** Berapa kali tiap hari dalam minggu muncul di periode, untuk menghitung rata-rata. */
  heatDays: number[];
};

function emptyTotals(): Totals {
  return { revenue: 0, orders: 0, units: 0, profit: 0, returning: 0 };
}

function add(target: Totals, order: Order): void {
  target.revenue += order.revenue;
  target.orders += 1;
  target.units += order.units;
  target.profit += order.revenue - order.cost - order.fee;
  if (order.returning) target.returning += 1;
}

export function ordersOf(data: Dataset, day: number): Order[] {
  return data.days[day - data.firstDay] ?? [];
}

/** `channels` berisi indeks channel yang aktif; null berarti semua channel. */
export function summarize(data: Dataset, period: Period, channels: Set<number> | null): Summary {
  const hourly = period.granularity === "hour";
  const bucketCount = hourly ? 24 : period.end - period.start + 1;
  const buckets: Bucket[] = Array.from({ length: bucketCount }, (_, index) => ({
    ...emptyTotals(),
    key: hourly ? index : period.start + index,
    byChannel: CHANNELS.map(() => 0),
  }));
  const summary: Summary = {
    ...emptyTotals(),
    period,
    buckets,
    byChannel: CHANNELS.map(() => emptyTotals()),
    byProduct: PRODUCTS.map(() => ({ revenue: 0, units: 0, profit: 0, series: new Array<number>(bucketCount).fill(0) })),
    byCity: CITIES.map(() => ({ revenue: 0, orders: 0 })),
    heat: Array.from({ length: 7 }, () => new Array<number>(24).fill(0)),
    heatDays: new Array<number>(7).fill(0),
  };

  for (let day = period.start; day <= period.end; day++) {
    const dow = dayParts(day).dow;
    summary.heatDays[dow] += 1;
    const limit = day === period.end && period.cutoff !== null ? period.cutoff : Infinity;
    for (const order of ordersOf(data, day)) {
      if (order.minute > limit) break;
      if (!isCounted(order) || (channels && !channels.has(order.channel))) continue;
      const hour = Math.floor(order.minute / 60);
      const index = hourly ? hour : day - period.start;
      const bucket = buckets[index];
      add(summary, order);
      add(bucket, order);
      bucket.byChannel[order.channel] += order.revenue;
      add(summary.byChannel[order.channel], order);
      const feeShare = order.revenue > 0 ? order.fee / order.revenue : 0;
      for (const line of order.lines) {
        const product = PRODUCTS[line.product];
        const lineRevenue = product.price * line.qty;
        const entry = summary.byProduct[line.product];
        entry.revenue += lineRevenue;
        entry.units += line.qty;
        entry.profit += lineRevenue - product.cost * line.qty - lineRevenue * feeShare;
        entry.series[index] += line.qty;
      }
      summary.byCity[order.city].revenue += order.revenue;
      summary.byCity[order.city].orders += 1;
      summary.heat[dow][hour] += 1;
    }
  }
  return summary;
}

/** Perubahan relatif terhadap periode pembanding; null kalau pembandingnya kosong. */
export function change(current: number, previous: number): number | null {
  return previous > 0 ? (current - previous) / previous : null;
}

export function aov(totals: Totals): number {
  return totals.orders > 0 ? totals.revenue / totals.orders : 0;
}

export function margin(totals: { revenue: number; profit: number }): number {
  return totals.revenue > 0 ? totals.profit / totals.revenue : 0;
}

/** Meringkas deret panjang menjadi paling banyak `points` titik untuk sparkline. */
export function compress(series: number[], points: number): number[] {
  if (series.length <= points) return series;
  const size = Math.ceil(series.length / points);
  const out: number[] = [];
  for (let i = 0; i < series.length; i += size) {
    let total = 0;
    for (let j = i; j < Math.min(series.length, i + size); j++) total += series[j];
    out.push(total);
  }
  return out;
}

/* ---------- Stok ---------- */

export type StockLevel = "critical" | "low" | "ok";

export type StockItem = {
  product: number;
  stock: number;
  /** Rata-rata unit terjual per hari dalam 14 hari terakhir. */
  velocity: number;
  /** Perkiraan hari sampai stok habis. */
  cover: number;
  /** Lama produksi atau pengiriman restok, dalam hari. */
  leadTime: number;
  level: StockLevel;
  /** Saran jumlah restok, dibulatkan ke kelipatan satu dus. */
  reorder: number;
};

const CARTON = 12;

function unitsSold(data: Dataset, product: number, fromDay: number, clock: Clock): number {
  let total = 0;
  for (let day = Math.max(fromDay, data.firstDay); day <= clock.day; day++) {
    for (const order of ordersOf(data, day)) {
      if (day === clock.day && order.minute > clock.minute) break;
      if (!isCounted(order)) continue;
      for (const line of order.lines) if (line.product === product) total += line.qty;
    }
  }
  return total;
}

/**
 * Stok tidak disimpan di mana pun: tiap produk punya jadwal restok tetap, dan sisa stok
 * dihitung dari jumlah restok terakhir dikurangi penjualan sejak hari itu.
 */
export function stockReport(data: Dataset, clock: Clock): StockItem[] {
  return PRODUCTS.map((_, product) => {
    const cycle = 12 + ((product * 5) % 13);
    const leadTime = 3 + (product % 4);
    const phase = (product * 7) % cycle;
    const sinceRestock = (((clock.day + phase) % cycle) + cycle) % cycle;
    const restockDay = clock.day - sinceRestock;

    const before = unitsSold(data, product, restockDay - 28, { day: restockDay - 1, minute: 1440 });
    const restockQty = Math.max(CARTON, Math.ceil(((before / 28) * cycle * 1.22) / CARTON) * CARTON);
    const sold = unitsSold(data, product, restockDay, clock);
    const velocity = unitsSold(data, product, clock.day - 14, { day: clock.day - 1, minute: 1440 }) / 14;

    const floor = 3 + ((product * 3) % 7);
    const stock = Math.max(floor, restockQty - sold);
    const cover = velocity > 0 ? stock / velocity : 99;
    const level: StockLevel = cover <= leadTime ? "critical" : cover <= leadTime + 3 ? "low" : "ok";
    const reorder = Math.max(CARTON, Math.ceil((velocity * (leadTime + 21) - stock) / CARTON) * CARTON);
    return { product, stock, velocity, cover, leadTime, level, reorder };
  });
}
