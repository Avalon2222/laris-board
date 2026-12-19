import { CHANNELS, PRODUCTS } from "../data/catalog";
import { change, type RangeId, type StockItem, type Summary } from "./analytics";
import { clockTime, longDate, number, percent, rupiahCompact, signedPercent, type Lang } from "./format";
import { text } from "./i18n";
import { dayParts, isTwinDate } from "./time";

export type Insight = { icon: "trend-up" | "trend-down" | "star" | "store" | "box" | "check-circle"; tone: "neutral" | "good" | "warn"; text: string };

export function twinLabel(day: number): string {
  const { month } = dayParts(day);
  return `${month}.${month}`;
}

/** Empat kalimat ringkas yang menjawab "jadi, apa artinya angka ini?". */
export function buildInsights(lang: Lang, range: RangeId, current: Summary, previous: Summary, stock: StockItem[], visible: number[]): Insight[] {
  const t = text[lang];
  const out: Insight[] = [];
  const revenue = rupiahCompact(current.revenue, lang);
  const delta = change(current.revenue, previous.revenue);

  if (delta === null || Math.abs(delta) < 0.005) {
    out.push({ icon: "trend-up", tone: "neutral", text: t.insight.revenueFlat(t.rangeNoun[range], revenue) });
  } else if (delta > 0) {
    out.push({ icon: "trend-up", tone: "good", text: t.insight.revenueUp(t.rangeNoun[range], revenue, percent(delta, lang), t.previousNoun[range]) });
  } else {
    out.push({ icon: "trend-down", tone: "warn", text: t.insight.revenueDown(t.rangeNoun[range], revenue, percent(-delta, lang), t.previousNoun[range]) });
  }

  const best = current.buckets.reduce((top, bucket) => (bucket.revenue > top.revenue ? bucket : top), current.buckets[0]);
  if (best && best.revenue > 0) {
    if (current.period.granularity === "hour") {
      const busiest = current.buckets.reduce((top, bucket) => (bucket.orders > top.orders ? bucket : top), current.buckets[0]);
      out.push({ icon: "star", tone: "neutral", text: t.insight.bestHour(`${clockTime(busiest.key * 60)}–${clockTime(busiest.key * 60 + 60)}`, number(busiest.orders, lang)) });
    } else if (isTwinDate(best.key)) {
      out.push({ icon: "star", tone: "neutral", text: t.insight.bestDayTwin(longDate(best.key, lang), rupiahCompact(best.revenue, lang), twinLabel(best.key)) });
    } else {
      out.push({ icon: "star", tone: "neutral", text: t.insight.bestDay(longDate(best.key, lang), rupiahCompact(best.revenue, lang)) });
    }
  }

  if (visible.length > 1 && current.revenue > 0) {
    const ranked = visible
      .map((index) => ({ index, share: current.byChannel[index].revenue / current.revenue, delta: change(current.byChannel[index].revenue, previous.byChannel[index].revenue) }))
      .filter((item) => item.share >= 0.08);
    const fastest = ranked.filter((item) => item.delta !== null).sort((a, b) => (b.delta ?? 0) - (a.delta ?? 0))[0];
    const largest = ranked.slice().sort((a, b) => b.share - a.share)[0];
    if (fastest && (fastest.delta ?? 0) > 0.05 && current.period.granularity === "day") {
      out.push({ icon: "store", tone: "good", text: t.insight.channelGrowth(CHANNELS[fastest.index].name, signedPercent(fastest.delta ?? 0, lang), percent(fastest.share, lang, 0)) });
    } else if (largest) {
      out.push({ icon: "store", tone: "neutral", text: t.insight.channelTop(CHANNELS[largest.index].name, percent(largest.share, lang, 0)) });
    }
  }

  const flagged = stock.filter((item) => item.level !== "ok").sort((a, b) => a.cover - b.cover);
  if (flagged.length > 0) {
    const worst = flagged[0];
    out.push({
      icon: "box",
      tone: "warn",
      text: t.insight.stockAlert(flagged.length, PRODUCTS[worst.product].name, number(worst.stock, lang), number(Math.max(1, Math.round(worst.cover)), lang), worst.leadTime),
    });
  } else {
    out.push({ icon: "check-circle", tone: "good", text: t.insight.stockFine });
  }
  return out;
}
