import { useMemo, useState, type PointerEvent } from "react";
import { BRAND, CHANNELS, CITIES, PRODUCTS } from "../data/catalog";
import { statusOf, type Order, type OrderStatus } from "../data/generate";
import { aov, change, compress, margin, type RangeId, type StockItem, type Summary } from "../lib/analytics";
import { clockTime, fullDate, number, percent, rupiah, rupiahCompact, shortDate, weekdayName, type Lang } from "../lib/format";
import { text } from "../lib/i18n";
import type { Insight } from "../lib/insights";
import type { Clock } from "../lib/time";
import { Sparkline, useDismissOutside } from "./charts";
import { Card, Delta, Icon, Segmented, type IconName } from "./ui";

export const channelColor = (index: number) => `var(--s${index + 1})`;

/* ---------- Ringkasan otomatis ---------- */

export function InsightList({ lang, insights }: { lang: Lang; insights: Insight[] }) {
  return (
    <section className="insights" aria-label={text[lang].insightsTitle}>
      <h2>{text[lang].insightsTitle}</h2>
      <ul>
        {insights.map((insight) => (
          <li key={insight.text} className={insight.tone}>
            <span className="insight-icon">
              <Icon name={insight.icon} size={17} />
            </span>
            <p>{insight.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- Angka utama ---------- */

export function KpiRow({ lang, range, current, previous, clock }: { lang: Lang; range: RangeId; current: Summary; previous: Summary; clock: Clock }) {
  const t = text[lang];
  const hourly = current.period.granularity === "hour";
  const buckets = hourly ? current.buckets.slice(0, Math.floor(clock.minute / 60) + 1) : current.buckets;
  const revenue = compress(buckets.map((bucket) => bucket.revenue), 15);
  const orders = compress(buckets.map((bucket) => bucket.orders), 15);
  const profit = compress(buckets.map((bucket) => bucket.profit), 15);
  const versus = t.versus(t.previousNoun[range]);

  const tiles = [
    { key: "revenue", label: t.kpi.revenue, value: rupiahCompact(current.revenue, lang), delta: change(current.revenue, previous.revenue), series: revenue, hint: rupiah(current.revenue, lang) },
    { key: "orders", label: t.kpi.orders, value: number(current.orders, lang), delta: change(current.orders, previous.orders), series: orders, hint: "" },
    {
      key: "aov",
      label: t.kpi.aov,
      value: rupiah(aov(current), lang),
      delta: change(aov(current), aov(previous)),
      series: revenue.map((value, index) => (orders[index] > 0 ? value / orders[index] : 0)),
      hint: "",
    },
    { key: "profit", label: t.kpi.profit, value: rupiahCompact(current.profit, lang), delta: change(current.profit, previous.profit), series: profit, hint: t.kpi.profitHint(percent(margin(current), lang)) },
  ];

  return (
    <section className="kpis" aria-label={t.title}>
      {tiles.map((tile, index) => (
        <article key={tile.key} className={index === 0 ? "kpi hero" : "kpi"}>
          <p className="kpi-label">{tile.label}</p>
          <p className="kpi-value">{tile.value}</p>
          <div className="kpi-foot">
            <div>
              <Delta value={tile.delta} lang={lang} />
              <span className="kpi-versus">{tile.delta === null ? t.noComparison : versus}</span>
            </div>
            <Sparkline values={tile.series} width={index === 0 ? 132 : 92} />
          </div>
          {tile.hint ? <p className="kpi-hint">{tile.hint}</p> : null}
        </article>
      ))}
    </section>
  );
}

/* ---------- Channel ---------- */

export function ChannelCard({ lang, current, previous, visible }: { lang: Lang; current: Summary; previous: Summary; visible: number[] }) {
  const t = text[lang];
  const rows = visible
    .map((index) => ({ index, now: current.byChannel[index], before: previous.byChannel[index] }))
    .sort((a, b) => b.now.revenue - a.now.revenue);
  const max = Math.max(1, ...rows.map((row) => row.now.revenue));
  const byMargin = rows.filter((row) => row.now.revenue > 0).sort((a, b) => margin(b.now) - margin(a.now));
  const best = byMargin[0];
  const worst = byMargin[byMargin.length - 1];

  return (
    <Card title={t.channelsTitle} sub={t.channelsSub} className="channels">
      <ul className="bars">
        {rows.map((row) => (
          <li key={row.index}>
            <div className="bar-head">
              <span className="bar-name">
                <i className="swatch" style={{ background: channelColor(row.index) }} />
                {CHANNELS[row.index].name}
              </span>
              <b>{rupiahCompact(row.now.revenue, lang)}</b>
            </div>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${(row.now.revenue / max) * 100}%`, background: channelColor(row.index) }} />
            </div>
            <div className="bar-foot">
              <span>
                {t.ofRevenue(percent(current.revenue > 0 ? row.now.revenue / current.revenue : 0, lang, 0))} · {t.ordersCount(number(row.now.orders, lang))}
              </span>
              <Delta value={change(row.now.revenue, row.before.revenue)} lang={lang} />
            </div>
          </li>
        ))}
      </ul>
      {best && worst && best !== worst ? (
        <p className="card-note">
          {t.marginNote(CHANNELS[best.index].name, percent(margin(best.now), lang, 0), CHANNELS[worst.index].name, percent(margin(worst.now), lang, 0))}
        </p>
      ) : null}
    </Card>
  );
}

/* ---------- Produk terlaris ---------- */

export function ProductsCard({ lang, current, previous }: { lang: Lang; current: Summary; previous: Summary }) {
  const t = text[lang];
  const [sort, setSort] = useState<"revenue" | "units">("revenue");
  const [expanded, setExpanded] = useState(false);
  const ranked = PRODUCTS.map((product, index) => ({ product, index, now: current.byProduct[index], before: previous.byProduct[index] })).sort((a, b) => b.now[sort] - a.now[sort]);
  const max = Math.max(1, ...ranked.map((row) => row.now[sort]));
  const rows = expanded ? ranked : ranked.slice(0, 8);

  return (
    <Card
      title={t.productsTitle}
      sub={t.productsSub}
      className="products"
      actions={
        <Segmented
          label={t.sortGroup}
          value={sort}
          onChange={setSort}
          options={[
            { value: "revenue", label: t.sortRevenue },
            { value: "units", label: t.sortUnits },
          ]}
        />
      }
    >
      <div className="table-scroll">
        <table className="data products-table">
          <thead>
            <tr>
              <th className="num">#</th>
              <th>{t.product}</th>
              <th className={sort === "revenue" ? "num hide-sm" : "num"}>{t.units}</th>
              <th className={sort === "units" ? "num hide-sm" : "num"}>{t.revenue}</th>
              <th className="num hide-sm">{t.margin}</th>
              <th className="hide-sm">{t.trend}</th>
              <th className="num">{t.changeCol}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, position) => (
              <tr key={row.product.sku}>
                <td className="num rank">{position + 1}</td>
                <td>
                  <span className="cell-main">{row.product.name}</span>
                  <span className="cell-sub">
                    {t.category[row.product.category]} · {row.product.size}
                  </span>
                  <span className="inline-track" aria-hidden="true">
                    <span style={{ width: `${(row.now[sort] / max) * 100}%` }} />
                  </span>
                </td>
                <td className={sort === "revenue" ? "num hide-sm" : "num"}>{number(row.now.units, lang)}</td>
                <td className={sort === "units" ? "num strong hide-sm" : "num strong"}>{rupiahCompact(row.now.revenue, lang)}</td>
                <td className="num hide-sm">{percent(margin(row.now), lang, 0)}</td>
                <td className="hide-sm">
                  <Sparkline values={compress(row.now.series, 12)} width={84} height={24} />
                </td>
                <td className="num">
                  <Delta value={change(row.now[sort], row.before[sort])} lang={lang} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="link-button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
        {expanded ? t.showLess : t.showAll(PRODUCTS.length)}
      </button>
    </Card>
  );
}

/* ---------- Stok ---------- */

const LEVEL_ICON: Record<StockItem["level"], IconName> = { critical: "alert", low: "alert-circle", ok: "check-circle" };

export function StockCard({ lang, stock, clock, onToast }: { lang: Lang; stock: StockItem[]; clock: Clock; onToast: (message: string) => void }) {
  const t = text[lang];
  const flagged = stock.filter((item) => item.level !== "ok").sort((a, b) => a.cover - b.cover);
  const safe = stock.length - flagged.length;
  const watch = stock
    .filter((item) => item.level === "ok")
    .sort((a, b) => a.cover - a.leadTime - (b.cover - b.leadTime))
    .slice(0, Math.max(0, 6 - flagged.length));

  const copy = async () => {
    const lines = flagged.map((item) => `- ${PRODUCTS[item.product].name} ${PRODUCTS[item.product].size}: ${number(item.reorder, lang)} ${t.pcs}`);
    const message = [t.restockMessage(BRAND.name, fullDate(clock.day, lang)), ...lines].join("\n");
    try {
      await navigator.clipboard.writeText(message);
      onToast(t.copied);
    } catch {
      onToast(t.copyFailed);
    }
  };

  return (
    <Card title={t.stockTitle} sub={t.stockSub} className="stock" actions={flagged.length > 0 ? <span className="count-badge">{flagged.length}</span> : null}>
      {flagged.length === 0 ? (
        <p className="empty">
          <Icon name="check-circle" size={18} /> {t.allSafe}
        </p>
      ) : (
        <ul className="stock-list">
          {flagged.map((item) => {
            const product = PRODUCTS[item.product];
            const days = Math.max(1, Math.round(item.cover));
            return (
              <li key={product.sku} className={item.level}>
                <div className="stock-head">
                  <span className="cell-main">{product.name}</span>
                  <span className={`status ${item.level}`}>
                    <Icon name={LEVEL_ICON[item.level]} size={13} />
                    {t.stockLevel[item.level]}
                  </span>
                </div>
                <div className="meter" role="img" aria-label={`${t.stockLeft(number(item.stock, lang))}, ${t.runsOut(number(days, lang))}`}>
                  <span style={{ width: `${Math.min(100, Math.max(4, (item.cover / 10) * 100))}%` }} />
                </div>
                <p className="stock-line">
                  <b>{t.stockLeft(number(item.stock, lang))}</b>, {t.runsOut(number(days, lang))}
                </p>
                <p className="stock-line muted">
                  {item.level === "critical" ? `${t.lateWarning}. ` : ""}
                  {t.leadTime(item.leadTime)} · {t.suggestion(number(item.reorder, lang))}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      {watch.length > 0 ? (
        <div className="watch">
          <h3>{t.watchTitle}</h3>
          <ul>
            {watch.map((item) => (
              <li key={item.product}>
                <span>{PRODUCTS[item.product].name}</span>
                <span>
                  {number(item.stock, lang)} {t.pcs} · ±{number(Math.round(item.cover), lang)} {t.days}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="card-foot">
        <span className="muted">
          <Icon name="check-circle" size={14} /> {t.stockSafe(safe)}
        </span>
        {flagged.length > 0 ? (
          <button type="button" className="button" onClick={copy}>
            <Icon name="copy" size={15} />
            {t.copyList}
          </button>
        ) : null}
      </div>
    </Card>
  );
}

/* ---------- Jam ramai ---------- */

const HEAT_STEPS = 8;
const ROW_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function HeatCard({ lang, summary, fallback }: { lang: Lang; summary: Summary; fallback: boolean }) {
  const t = text[lang];
  const [hover, setHover] = useState<{ dow: number; hour: number } | null>(null);
  const gridRef = useDismissOutside<HTMLDivElement>(hover !== null, () => setHover(null));
  /** Satu handler untuk mouse dan jari: sel dicari dari posisi pointer agar bisa digeser. */
  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-hour]");
    if (cell && event.currentTarget.contains(cell)) setHover({ dow: Number(cell.dataset.dow), hour: Number(cell.dataset.hour) });
  };
  const average = (dow: number, hour: number) => (summary.heatDays[dow] > 0 ? summary.heat[dow][hour] / summary.heatDays[dow] : 0);
  let max = 0;
  let peak = { dow: 1, hour: 0 };
  for (const dow of ROW_ORDER) {
    for (let hour = 0; hour < 24; hour++) {
      const value = average(dow, hour);
      if (value > max) {
        max = value;
        peak = { dow, hour };
      }
    }
  }
  const slot = (hour: number) => `${clockTime(hour * 60)}–${clockTime(((hour + 1) % 24) * 60)}`;
  const shown = hover ?? peak;

  return (
    <Card title={t.heatTitle} sub={fallback ? `${t.heatSub} · ${t.heatFallback}` : t.heatSub} className="heat">
      <div
        className="heat-grid"
        role="table"
        aria-label={t.heatTitle}
        ref={gridRef}
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setHover(null);
        }}
      >
        <div className="heat-row heat-hours" role="row" aria-hidden="true">
          <span />
          {Array.from({ length: 24 }, (_, hour) => (
            <span key={hour}>{hour % 3 === 0 ? String(hour).padStart(2, "0") : ""}</span>
          ))}
        </div>
        {ROW_ORDER.map((dow) => (
          <div className="heat-row" role="row" key={dow}>
            <span className="heat-day" role="rowheader">
              {weekdayName(dow, lang)}
            </span>
            {Array.from({ length: 24 }, (_, hour) => {
              const value = average(dow, hour);
              const step = max > 0 && value > 0 ? Math.min(HEAT_STEPS, Math.max(1, Math.ceil((value / max) * HEAT_STEPS))) : 0;
              const active = shown.dow === dow && shown.hour === hour;
              return (
                <span
                  key={hour}
                  role="cell"
                  className={`heat-cell h${step}${active ? " active" : ""}`}
                  aria-label={t.heatCell(weekdayName(dow, lang), slot(hour), number(value, lang, 1))}
                  data-dow={dow}
                  data-hour={hour}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="heat-foot">
        <p className="card-note" role="status">
          {max > 0
            ? hover
              ? t.heatCell(weekdayName(hover.dow, lang), slot(hover.hour), number(average(hover.dow, hover.hour), lang, 1))
              : t.heatBusiest(weekdayName(peak.dow, lang), slot(peak.hour), number(max, lang, 1))
            : ""}
        </p>
        <div className="heat-legend" aria-hidden="true">
          <span>{t.less}</span>
          {Array.from({ length: HEAT_STEPS }, (_, index) => (
            <i key={index} className={`heat-cell h${index + 1}`} />
          ))}
          <span>{t.more}</span>
        </div>
      </div>
    </Card>
  );
}

/* ---------- Pembeli ---------- */

export function BuyersCard({ lang, current, previous }: { lang: Lang; current: Summary; previous: Summary }) {
  const t = text[lang];
  const repeat = current.orders > 0 ? current.returning / current.orders : 0;
  const repeatBefore = previous.orders > 0 ? previous.returning / previous.orders : 0;
  const ranked = CITIES.map((city, index) => ({ name: city.name, ...current.byCity[index] })).sort((a, b) => b.revenue - a.revenue);
  const top = ranked.slice(0, 6);
  const rest = ranked.slice(6).reduce((sum, city) => sum + city.revenue, 0);
  const max = Math.max(1, ...top.map((city) => city.revenue));

  return (
    <Card title={t.buyersTitle} className="buyers">
      <div className="repeat">
        <div className="repeat-head">
          <p className="kpi-label">{t.repeatLabel}</p>
          <p className="repeat-value">
            {percent(repeat, lang)} <Delta value={change(repeat, repeatBefore)} lang={lang} />
          </p>
        </div>
        <div className="meter accent" role="img" aria-label={`${t.repeatLabel}: ${percent(repeat, lang)}`}>
          <span style={{ width: `${repeat * 100}%` }} />
        </div>
        <p className="stock-line muted">{t.repeatHint}</p>
      </div>
      <h3 className="sub-title">{t.topCities}</h3>
      <ul className="bars compact">
        {top.map((city) => (
          <li key={city.name}>
            <div className="bar-head">
              <span className="bar-name">{city.name}</span>
              <b>{rupiahCompact(city.revenue, lang)}</b>
            </div>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${(city.revenue / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <p className="card-note">
        {t.otherCities}: {rupiahCompact(rest, lang)} ({percent(current.revenue > 0 ? rest / current.revenue : 0, lang, 0)})
      </p>
    </Card>
  );
}

/* ---------- Pesanan terbaru ---------- */

const STATUS_ICON: Record<OrderStatus, IconName> = { new: "clock", packing: "box", shipped: "truck", done: "check-circle", cancelled: "x-circle", returned: "undo" };
const STATUSES: OrderStatus[] = ["new", "packing", "shipped", "done", "cancelled", "returned"];
const PAGE_SIZE = 8;

export function OrdersCard({ lang, orders, clock }: { lang: Lang; orders: Order[]; clock: Clock }) {
  const t = text[lang];
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (status !== "all" && statusOf(order, clock.day, clock.minute) !== status) return false;
      if (!needle) return true;
      const haystack = `${order.id} ${order.customer} ${CITIES[order.city].name} ${order.lines.map((line) => PRODUCTS[line.product].name).join(" ")}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [orders, query, status, clock.day, clock.minute]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <Card
      title={t.ordersTitle}
      sub={t.ordersSub(number(orders.length, lang))}
      className="orders"
      actions={
        <>
          <label className="search">
            <Icon name="search" size={15} />
            <span className="sr">{t.search}</span>
            <input
              type="search"
              value={query}
              placeholder={t.searchPlaceholder}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(0);
              }}
            />
          </label>
          <label className="select">
            <span className="sr">{t.statusFilter}</span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as OrderStatus | "all");
                setPage(0);
              }}
            >
              <option value="all">{t.allStatus}</option>
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {t.status[item]}
                </option>
              ))}
            </select>
          </label>
        </>
      }
    >
      <div className="table-scroll">
        <table className="data orders-table" role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader">{t.orderId}</th>
              <th role="columnheader">{t.time}</th>
              <th role="columnheader">{t.channel}</th>
              <th role="columnheader">{t.customer}</th>
              <th role="columnheader">{t.items}</th>
              <th className="num" role="columnheader">{t.amount}</th>
              <th role="columnheader">{t.statusCol}</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {rows.map((order) => {
              const state = statusOf(order, clock.day, clock.minute);
              const first = order.lines[0];
              return (
                <tr key={order.id} role="row">
                  <td className="mono c-id" role="cell">{order.id}</td>
                  <td className="nowrap c-time" role="cell">
                    {shortDate(order.day, lang)}, {clockTime(order.minute)}
                  </td>
                  <td className="nowrap c-channel" role="cell">
                    <i className="swatch" style={{ background: channelColor(order.channel) }} />
                    {CHANNELS[order.channel].name}
                  </td>
                  <td className="c-customer" role="cell">
                    <span className="cell-main">{order.customer}</span>
                    <span className="cell-sub">{CITIES[order.city].name}</span>
                  </td>
                  <td className="c-items" role="cell">
                    <span className="cell-main">
                      {PRODUCTS[first.product].name} × {first.qty}
                    </span>
                    {order.lines.length > 1 ? <span className="cell-sub">{t.moreItems(order.lines.length - 1)}</span> : null}
                  </td>
                  <td className="num strong c-amount" role="cell">{rupiah(order.revenue, lang)}</td>
                  <td className="c-status" role="cell">
                    <span className={`status ${state}`}>
                      <Icon name={STATUS_ICON[state]} size={13} />
                      {t.status[state]}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {filtered.length === 0 ? <p className="empty">{t.noOrders}</p> : null}
      <div className="card-foot">
        <span className="muted">{filtered.length > 0 ? t.pageInfo(safePage * PAGE_SIZE + 1, safePage * PAGE_SIZE + rows.length, number(filtered.length, lang)) : ""}</span>
        <div className="pager">
          <button type="button" className="button ghost" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>
            <Icon name="chevron-left" size={15} />
            {t.prev}
          </button>
          <button type="button" className="button ghost" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)}>
            {t.next}
            <Icon name="chevron-right" size={15} />
          </button>
        </div>
      </div>
    </Card>
  );
}
