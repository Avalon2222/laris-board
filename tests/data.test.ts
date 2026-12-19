import { describe, expect, test } from "vitest";
import { CHANNELS, PRODUCTS } from "../src/data/catalog";
import { dayFactor, generateDataset, generateDay, isCounted, statusOf } from "../src/data/generate";
import { change, compress, periodsFor, stockReport, summarize } from "../src/lib/analytics";
import { dayParts, isTwinDate, nowWib } from "../src/lib/time";

/** Sabtu, 19 Desember 2026. */
const TODAY = Math.floor(Date.UTC(2026, 11, 19) / 86_400_000);
const data = generateDataset(TODAY);
const clock = { day: TODAY, minute: 18 * 60 + 30 };

describe("waktu", () => {
  test("memakai WIB, bukan zona waktu perangkat", () => {
    expect(nowWib(Date.UTC(2026, 11, 19, 17, 30))).toEqual({ day: TODAY + 1, minute: 30 });
    expect(nowWib(Date.UTC(2026, 11, 19, 3, 5))).toEqual({ day: TODAY, minute: 10 * 60 + 5 });
  });

  test("mengenali tanggal kembar", () => {
    expect(dayParts(TODAY)).toEqual({ year: 2026, month: 12, date: 19, dow: 6 });
    expect(isTwinDate(TODAY - 7)).toBe(true);
    expect(isTwinDate(TODAY)).toBe(false);
  });
});

describe("pembangkit pesanan", () => {
  test("hari yang sama selalu menghasilkan pesanan yang sama", () => {
    expect(generateDay(TODAY - 3, TODAY)).toEqual(generateDay(TODAY - 3, TODAY));
  });

  test("pesanan urut waktu dengan ID unik", () => {
    const orders = generateDay(TODAY - 1, TODAY);
    expect(orders.length).toBeGreaterThan(40);
    expect(new Set(orders.map((order) => order.id)).size).toBe(orders.length);
    expect(orders[0].id).toBe("TL-261218-001");
    for (let i = 1; i < orders.length; i++) expect(orders[i].minute).toBeGreaterThanOrEqual(orders[i - 1].minute);
  });

  test("total pesanan cocok dengan isi keranjangnya", () => {
    for (const order of generateDay(TODAY - 10, TODAY)) {
      const revenue = order.lines.reduce((sum, line) => sum + PRODUCTS[line.product].price * line.qty, 0);
      expect(order.revenue).toBe(revenue);
      expect(order.fee).toBe(Math.round(revenue * CHANNELS[order.channel].fee));
      expect(new Set(order.lines.map((line) => line.product)).size).toBe(order.lines.length);
    }
  });

  test("tanggal kembar jauh lebih ramai daripada hari di sekitarnya", () => {
    expect(dayFactor(TODAY - 7, TODAY)).toBeGreaterThan(dayFactor(TODAY - 14, TODAY) * 1.8);
    expect(generateDay(TODAY - 7, TODAY).length).toBeGreaterThan(generateDay(TODAY - 14, TODAY).length * 1.5);
  });

  test("status mengikuti umur pesanan", () => {
    const order = { ...generateDay(TODAY - 1, TODAY)[0], fate: 0.5 };
    expect(statusOf(order, order.day, order.minute + 30)).toBe("new");
    expect(statusOf(order, order.day, order.minute + 5 * 60)).toBe("packing");
    expect(statusOf(order, order.day + 1, order.minute)).toBe("shipped");
    expect(statusOf(order, order.day + 5, order.minute)).toBe("done");
    expect(statusOf({ ...order, fate: 0.01 }, order.day + 1, order.minute)).toBe("cancelled");
    expect(statusOf({ ...order, fate: 0.04 }, order.day + 5, order.minute)).toBe("returned");
    expect(isCounted({ ...order, fate: 0.01 })).toBe(false);
    expect(isCounted(order)).toBe(true);
  });
});

describe("periode", () => {
  test("rentang beberapa hari berakhir kemarin dan tidak tumpang tindih dengan pembandingnya", () => {
    const { current, previous } = periodsFor("30d", clock);
    expect(current.end).toBe(TODAY - 1);
    expect(current.end - current.start + 1).toBe(30);
    expect(previous.end).toBe(current.start - 1);
    expect(previous.end - previous.start + 1).toBe(30);
  });

  test("hari ini dibandingkan dengan kemarin sampai jam yang sama", () => {
    const { current, previous } = periodsFor("today", clock);
    expect(current).toMatchObject({ start: TODAY, end: TODAY, cutoff: clock.minute, granularity: "hour" });
    expect(previous).toMatchObject({ start: TODAY - 1, end: TODAY - 1, cutoff: clock.minute });
  });
});

describe("ringkasan", () => {
  const { current } = periodsFor("30d", clock);
  const all = summarize(data, current, null);

  test("total sama dengan jumlah per hari, per channel, dan per produk", () => {
    const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
    expect(all.buckets).toHaveLength(30);
    expect(sum(all.buckets.map((bucket) => bucket.revenue))).toBe(all.revenue);
    expect(sum(all.byChannel.map((channel) => channel.revenue))).toBe(all.revenue);
    expect(sum(all.byProduct.map((product) => product.revenue))).toBe(all.revenue);
    expect(sum(all.byProduct.map((product) => product.units))).toBe(all.units);
    expect(sum(all.byCity.map((city) => city.orders))).toBe(all.orders);
    expect(sum(all.heat.flat())).toBe(all.orders);
    expect(sum(all.heatDays)).toBe(30);
  });

  test("laba selalu lebih kecil dari omzet dan margin masuk akal", () => {
    expect(all.profit).toBeLessThan(all.revenue);
    expect(all.profit / all.revenue).toBeGreaterThan(0.3);
    expect(all.profit / all.revenue).toBeLessThan(0.6);
  });

  test("filter channel hanya menghitung channel yang dipilih", () => {
    const only = summarize(data, current, new Set([1]));
    expect(only.revenue).toBe(all.byChannel[1].revenue);
    expect(only.orders).toBe(all.byChannel[1].orders);
    expect(only.byChannel[0].orders).toBe(0);
  });

  test("periode hari ini berhenti di menit sekarang", () => {
    const morning = summarize(data, periodsFor("today", { day: TODAY, minute: 9 * 60 }).current, null);
    const evening = summarize(data, periodsFor("today", { day: TODAY, minute: 21 * 60 }).current, null);
    expect(morning.buckets).toHaveLength(24);
    expect(morning.orders).toBeLessThan(evening.orders);
    expect(morning.buckets.slice(10).every((bucket) => bucket.orders === 0)).toBe(true);
  });

  test("perubahan dan peringkasan deret", () => {
    expect(change(120, 100)).toBeCloseTo(0.2);
    expect(change(5, 0)).toBeNull();
    expect(compress([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([6, 15, 7]);
    expect(compress([1, 2], 12)).toEqual([1, 2]);
  });
});

describe("stok", () => {
  const report = stockReport(data, clock);

  test("setiap produk punya laporan stok yang konsisten", () => {
    expect(report).toHaveLength(PRODUCTS.length);
    for (const item of report) {
      expect(item.stock).toBeGreaterThan(0);
      expect(item.velocity).toBeGreaterThan(0);
      expect(item.reorder % 12).toBe(0);
      expect(item.cover).toBeCloseTo(item.stock / item.velocity);
      if (item.level === "critical") expect(item.cover).toBeLessThanOrEqual(item.leadTime);
      if (item.level === "ok") expect(item.cover).toBeGreaterThan(item.leadTime + 3);
    }
  });

  test("selalu ada yang perlu direstok, tapi tidak semuanya", () => {
    for (const offset of [0, 5, 11, 23, 40]) {
      const later = stockReport(generateDataset(TODAY + offset), { day: TODAY + offset, minute: 600 });
      const flagged = later.filter((item) => item.level !== "ok").length;
      expect(flagged).toBeGreaterThan(0);
      expect(flagged).toBeLessThan(PRODUCTS.length / 2 + 1);
    }
  });
});
