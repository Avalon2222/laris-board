import { describe, expect, test } from "vitest";
import { generateDataset } from "../src/data/generate";
import { RANGES, periodsFor, stockReport, summarize } from "../src/lib/analytics";
import { axisRupiah, clockTime, longDate, niceScale, percent, rupiah, rupiahCompact, shortDate, signedPercent, weekdayName } from "../src/lib/format";
import { text } from "../src/lib/i18n";
import { buildInsights } from "../src/lib/insights";

const TODAY = Math.floor(Date.UTC(2026, 11, 19) / 86_400_000);

describe("format", () => {
  test("rupiah dalam dua bahasa", () => {
    expect(rupiah(6_612_000, "id")).toBe("Rp 6.612.000");
    expect(rupiah(6_612_000, "en")).toBe("Rp 6,612,000");
    expect(rupiahCompact(258_790_000, "id")).toBe("Rp 258,8 jt");
    expect(rupiahCompact(258_790_000, "en")).toBe("Rp 258.8M");
    expect(rupiahCompact(5_680_000, "id")).toBe("Rp 5,68 jt");
    expect(rupiahCompact(756_000, "id")).toBe("Rp 756 rb");
    expect(rupiahCompact(1_250_000_000, "en")).toBe("Rp 1.25B");
    expect(rupiahCompact(900, "id")).toBe("Rp 900");
  });

  test("label sumbu tanpa nol berlebih", () => {
    expect(axisRupiah(0, "id")).toBe("0");
    expect(axisRupiah(5_000_000, "id")).toBe("5 jt");
    expect(axisRupiah(2_500_000, "id")).toBe("2,5 jt");
    expect(axisRupiah(500_000, "en")).toBe("500K");
  });

  test("persen dan perubahan bertanda", () => {
    expect(percent(0.457, "id")).toBe("45,7%");
    expect(signedPercent(0.124, "id")).toBe("+12,4%");
    expect(signedPercent(-0.031, "en")).toBe("−3.1%");
    expect(signedPercent(0, "id")).toBe("0,0%");
  });

  test("tanggal dan jam", () => {
    expect(shortDate(TODAY, "id")).toBe("19 Des");
    expect(shortDate(TODAY, "en")).toBe("Dec 19");
    expect(longDate(TODAY, "id")).toBe("Sab, 19 Des");
    expect(weekdayName(0, "id")).toBe("Min");
    expect(weekdayName(1, "en")).toBe("Mon");
    expect(clockTime(18 * 60 + 5)).toBe("18.05");
  });

  test("skala sumbu yang bulat", () => {
    expect(niceScale(19_400_000)).toEqual({ max: 20_000_000, step: 5_000_000 });
    expect(niceScale(0)).toEqual({ max: 1, step: 1 });
    expect(niceScale(7).max).toBeGreaterThanOrEqual(7);
  });
});

describe("teks", () => {
  test("Bahasa Indonesia dan Inggris punya kunci yang sama", () => {
    const keys = (value: object, prefix = ""): string[] =>
      Object.entries(value).flatMap(([key, child]) => (child && typeof child === "object" ? keys(child, `${prefix}${key}.`) : [`${prefix}${key}`]));
    expect(keys(text.en).sort()).toEqual(keys(text.id).sort());
  });

  test("ringkasan otomatis selalu berisi empat kalimat utuh", () => {
    const data = generateDataset(TODAY);
    const clock = { day: TODAY, minute: 14 * 60 };
    const stock = stockReport(data, clock);
    for (const lang of ["id", "en"] as const) {
      for (const range of RANGES) {
        const { current, previous } = periodsFor(range, clock);
        const insights = buildInsights(lang, range, summarize(data, current, null), summarize(data, previous, null), stock, [0, 1, 2, 3, 4]);
        expect(insights).toHaveLength(4);
        for (const insight of insights) {
          expect(insight.text).not.toMatch(/undefined|NaN|null/);
          expect(insight.text.endsWith(".")).toBe(true);
        }
      }
    }
  });

  test("ringkasan 30 hari menyebut promo tanggal kembar", () => {
    const data = generateDataset(TODAY);
    const clock = { day: TODAY, minute: 0 };
    const { current, previous } = periodsFor("30d", clock);
    const insights = buildInsights("id", "30d", summarize(data, current, null), summarize(data, previous, null), stockReport(data, clock), [0, 1, 2, 3, 4]);
    expect(insights[1].text).toContain("12.12");
  });
});
