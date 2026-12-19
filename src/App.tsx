import { useEffect, useMemo, useState } from "react";
import { BuyersCard, ChannelCard, HeatCard, InsightList, KpiRow, OrdersCard, ProductsCard, StockCard, channelColor } from "./components/cards";
import { StackedChart, TrendChart } from "./components/charts";
import { Card, Icon, Logo, Segmented } from "./components/ui";
import { BRAND, CHANNELS, CITIES, PRODUCTS, type ChannelId } from "./data/catalog";
import { generateDataset, statusOf, type Order } from "./data/generate";
import { RANGES, ordersOf, periodsFor, stockReport, summarize, type Period, type RangeId } from "./lib/analytics";
import { axisRupiah, clockTime, fullDate, longDate, rupiah, shortDate, type Lang } from "./lib/format";
import { AGENCY_URL, REPO_URL, text } from "./lib/i18n";
import { buildInsights, twinLabel } from "./lib/insights";
import { dayParts, isTwinDate, nowWib, type Clock } from "./lib/time";

type Theme = "light" | "dark";
type View = "total" | "channel";

function initialState() {
  const params = new URLSearchParams(window.location.search);
  const stored = (key: string) => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const langParam = params.get("lang") ?? stored("laris-lang");
  const themeParam = params.get("theme") ?? stored("laris-theme");
  const rangeParam = params.get("range") as RangeId | null;
  const ids = (params.get("channel") ?? "").split(",").filter((id) => CHANNELS.some((channel) => channel.id === id)) as ChannelId[];
  return {
    lang: (langParam === "en" || langParam === "id" ? langParam : window.navigator.languages.some((code) => code.toLowerCase().startsWith("id")) ? "id" : "en") as Lang,
    theme: (themeParam === "dark" || themeParam === "light" ? themeParam : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") as Theme,
    range: rangeParam && RANGES.includes(rangeParam) ? rangeParam : ("30d" as RangeId),
    channels: ids.length > 0 ? ids : CHANNELS.map((channel) => channel.id),
  };
}

function useClock(): Clock {
  const [clock, setClock] = useState(nowWib);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = nowWib();
      setClock((current) => (current.day === next.day && current.minute === next.minute ? current : next));
    }, 15_000);
    return () => window.clearInterval(timer);
  }, []);
  return clock;
}

function remember(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* Penyimpanan lokal bisa dimatikan pengguna; pilihan tetap berlaku untuk sesi ini. */
  }
}

function periodOrders(orders: (day: number) => Order[], period: Period, active: Set<number>): Order[] {
  const out: Order[] = [];
  for (let day = period.end; day >= period.start; day--) {
    const list = orders(day);
    for (let i = list.length - 1; i >= 0; i--) {
      const order = list[i];
      if (day === period.end && period.cutoff !== null && order.minute > period.cutoff) continue;
      if (active.has(order.channel)) out.push(order);
    }
  }
  return out;
}

function downloadCsv(orders: Order[], clock: Clock, lang: Lang): void {
  const t = text[lang];
  const quote = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const header = [t.orderId, t.date, t.hour, t.channel, t.customer, lang === "id" ? "Kota" : "City", t.items, t.units, t.amount, t.statusCol];
  const rows = orders.map((order) => {
    const { year, month, date } = dayParts(order.day);
    return [
      order.id,
      `${year}-${String(month).padStart(2, "0")}-${String(date).padStart(2, "0")}`,
      clockTime(order.minute).replace(".", ":"),
      CHANNELS[order.channel].name,
      order.customer,
      CITIES[order.city].name,
      order.lines.map((line) => `${PRODUCTS[line.product].name} x${line.qty}`).join("; "),
      order.units,
      order.revenue,
      t.status[statusOf(order, clock.day, clock.minute)],
    ]
      .map(quote)
      .join(",");
  });
  const blob = new Blob(["\ufeff" + [header.map(quote).join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `tiga-lesung-pesanan-${orders.length}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function App() {
  const initial = useMemo(initialState, []);
  const [lang, setLang] = useState<Lang>(initial.lang);
  const [theme, setTheme] = useState<Theme>(initial.theme);
  const [range, setRange] = useState<RangeId>(initial.range);
  const [channels, setChannels] = useState<ChannelId[]>(initial.channels);
  const [view, setView] = useState<View>("total");
  const [table, setTable] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const clock = useClock();
  const t = text[lang];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    remember("laris-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === "id" ? `Laris Board · Dashboard penjualan ${BRAND.name}` : `Laris Board · ${BRAND.name} sales dashboard`;
    remember("laris-lang", lang);
  }, [lang]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (lang !== initial.lang || new URLSearchParams(window.location.search).has("lang")) params.set("lang", lang);
    if (range !== "30d") params.set("range", range);
    if (channels.length < CHANNELS.length) params.set("channel", channels.join(","));
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }, [lang, range, channels, initial.lang]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const data = useMemo(() => generateDataset(clock.day), [clock.day]);
  const visible = useMemo(() => CHANNELS.map((channel, index) => (channels.includes(channel.id) ? index : -1)).filter((index) => index >= 0), [channels]);
  const live = range === "today";
  const minuteKey = live ? clock.minute : -1;

  const model = useMemo(() => {
    const active = new Set(visible);
    const now: Clock = { day: clock.day, minute: live ? clock.minute : 0 };
    const periods = periodsFor(range, now);
    const current = summarize(data, periods.current, active);
    const previous = summarize(data, periods.previous, active);
    const previousFull = live ? summarize(data, { ...periods.previous, cutoff: null }, active) : previous;
    const heat = live ? summarize(data, periodsFor("7d", now).current, active) : current;
    const orders = periodOrders((day) => ordersOf(data, day), periods.current, active);
    return { periods, current, previous, previousFull, heat, orders };
  }, [data, range, visible, minuteKey]);

  const stock = useMemo(() => stockReport(data, clock), [data, clock]);
  const insights = useMemo(() => buildInsights(lang, range, model.current, model.previous, stock, visible), [lang, range, model, stock, visible]);

  /** Dari "semua channel", klik pertama memilih satu channel saja; klik berikutnya menambah atau mengurangi. */
  const toggleChannel = (id: ChannelId) => {
    const all = CHANNELS.map((channel) => channel.id);
    if (channels.length === all.length) return setChannels([id]);
    const next = all.filter((item) => (item === id ? !channels.includes(item) : channels.includes(item)));
    setChannels(next.length === 0 ? all : next);
  };

  /* ----- Grafik tren ----- */
  const { current, previous, previousFull, periods } = model;
  const hour = Math.floor(clock.minute / 60);
  const cumulative = (values: number[]) => {
    let total = 0;
    return values.map((value) => (total += value));
  };
  const trendCurrent = live ? cumulative(current.buckets.slice(0, hour + 1).map((bucket) => bucket.revenue)) : current.buckets.map((bucket) => bucket.revenue);
  const trendPrevious = live ? cumulative(previousFull.buckets.map((bucket) => bucket.revenue)) : previous.buckets.map((bucket) => bucket.revenue);
  const length = current.buckets.length;
  const hourSlot = (index: number) => `${clockTime(index * 60)}–${clockTime(((index + 1) % 24) * 60)}`;
  const axis = {
    label: (index: number) => (live ? hourSlot(index) : longDate(periods.current.start + index, lang)),
    tick: (index: number) => (live ? clockTime(index * 60) : shortDate(periods.current.start + index, lang)),
    formatValue: (value: number) => rupiah(value, lang),
    formatAxis: (value: number) => axisRupiah(value, lang),
  };
  const names = {
    current: live ? t.today : t.thisPeriod,
    previous: (index: number) => (live ? t.yesterday : `${t.lastPeriod} (${shortDate(periods.previous.start + index, lang)})`),
  };
  const marks = live ? [] : current.buckets.flatMap((bucket, index) => (isTwinDate(bucket.key) ? [{ index, text: t.twinPromo(twinLabel(bucket.key)) }] : []));
  const series = visible.map((index) => ({ index, name: CHANNELS[index].name, color: channelColor(index) }));
  const trendTitle = live ? t.trendTitle.pace : t.trendTitle.revenue;
  const periodLabel = live
    ? `${fullDate(clock.day, lang)} · ${t.comparedWith} ${t.previousNoun.today}`
    : `${shortDate(periods.current.start, lang)} – ${shortDate(periods.current.end, lang)} ${dayParts(periods.current.end).year} · ${t.comparedWith} ${shortDate(periods.previous.start, lang)} – ${shortDate(periods.previous.end, lang)}`;

  return (
    <>
      <div className="concept">
        <p>
          {t.conceptNote}{" "}
          <a href={`${AGENCY_URL}${lang === "id" ? "/id" : ""}/contact`} target="_blank" rel="noopener">
            {t.conceptCta}
            <Icon name="arrow" size={13} />
          </a>
        </p>
      </div>

      <header className="top">
        <div className="wrap top-inner">
          <div className="brand">
            <Logo />
            <div>
              <strong>{BRAND.name}</strong>
              <span>{BRAND.tagline[lang]}</span>
            </div>
          </div>
          <div className="top-actions">
            <span className="live" title={t.updated(clockTime(clock.minute))}>
              <i aria-hidden="true" />
              {t.live} · {clockTime(clock.minute)} WIB
            </span>
            <Segmented
              label={t.language}
              value={lang}
              onChange={setLang}
              options={[
                { value: "id", label: "ID" },
                { value: "en", label: "EN" },
              ]}
            />
            <button type="button" className="icon-button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={theme === "dark" ? t.themeToLight : t.themeToDark}>
              <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
            </button>
          </div>
        </div>
      </header>

      <main className="wrap">
        <div className="title-row">
          <div>
            <h1>{t.title}</h1>
            <p>{periodLabel}</p>
          </div>
          <button type="button" className="button" onClick={() => (downloadCsv(model.orders, clock, lang), setToast(t.exported(model.orders.length)))}>
            <Icon name="download" size={15} />
            {t.exportCsv}
          </button>
        </div>

        <div className="filters" role="group" aria-label={t.filters}>
          <Segmented label={t.rangeGroup} value={range} onChange={setRange} options={RANGES.map((value) => ({ value, label: t.range[value] }))} />
          <div className="chips" role="group" aria-label={t.channelGroup}>
            <button type="button" className="chip" aria-pressed={channels.length === CHANNELS.length} onClick={() => setChannels(CHANNELS.map((channel) => channel.id))}>
              {t.allChannels}
            </button>
            {CHANNELS.map((channel, index) => (
              <button key={channel.id} type="button" className="chip" aria-pressed={channels.length < CHANNELS.length && channels.includes(channel.id)} onClick={() => toggleChannel(channel.id)}>
                <i className="swatch" style={{ background: channelColor(index) }} />
                {channel.name}
              </button>
            ))}
          </div>
        </div>

        <InsightList lang={lang} insights={insights} />
        <KpiRow lang={lang} range={range} current={current} previous={previous} clock={clock} />

        <div className="grid two-one">
          <Card
            title={trendTitle}
            sub={live ? (view === "channel" ? t.trendSub.hourly : t.trendSub.hour) : t.trendSub.day}
            className="trend"
            actions={
              <>
                <Segmented
                  label={t.viewGroup}
                  value={view}
                  onChange={setView}
                  options={[
                    { value: "total", label: t.viewTotal },
                    { value: "channel", label: t.viewChannel },
                  ]}
                />
                <button type="button" className="button ghost" onClick={() => setTable(!table)} aria-pressed={table}>
                  <Icon name={table ? "chart" : "table"} size={15} />
                  {table ? t.showChart : t.showTable}
                </button>
              </>
            }
          >
            <ul className="legend">
              {view === "total" ? (
                <>
                  <li>
                    <i className="key" />
                    {names.current}
                  </li>
                  <li>
                    <i className="key muted" />
                    {live ? t.yesterday : t.lastPeriod}
                  </li>
                </>
              ) : (
                series.map((item) => (
                  <li key={item.name}>
                    <i className="swatch" style={{ background: item.color }} />
                    {item.name}
                  </li>
                ))
              )}
            </ul>
            {table ? (
              <div className="table-scroll tall">
                <table className="data">
                  <thead>
                    <tr>
                      <th>{live ? t.hour : t.date}</th>
                      {view === "total" ? (
                        <>
                          <th className="num">{names.current}</th>
                          <th className="num">{live ? t.yesterday : t.lastPeriod}</th>
                        </>
                      ) : (
                        <>
                          {series.map((item) => (
                            <th className="num" key={item.name}>
                              {item.name}
                            </th>
                          ))}
                          <th className="num">{t.total}</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {current.buckets.map((bucket, index) => (
                      <tr key={bucket.key}>
                        <td className="nowrap">{axis.label(index)}</td>
                        {view === "total" ? (
                          <>
                            <td className="num strong">{index < trendCurrent.length ? rupiah(trendCurrent[index], lang) : "–"}</td>
                            <td className="num">{index < trendPrevious.length ? rupiah(trendPrevious[index], lang) : "–"}</td>
                          </>
                        ) : (
                          <>
                            {series.map((item) => (
                              <td className="num" key={item.name}>
                                {rupiah(bucket.byChannel[item.index], lang)}
                              </td>
                            ))}
                            <td className="num strong">{rupiah(bucket.revenue, lang)}</td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : view === "total" ? (
              <TrendChart current={trendCurrent} previous={trendPrevious} length={length} axis={axis} names={names} marks={marks} ariaLabel={`${trendTitle}. ${t.chartHelp}`} />
            ) : (
              <StackedChart stacks={current.buckets.map((bucket) => bucket.byChannel)} series={series} axis={axis} totalLabel={t.total} ariaLabel={`${trendTitle}, ${t.viewChannel}. ${t.chartHelp}`} />
            )}
          </Card>
          <ChannelCard lang={lang} current={current} previous={previous} visible={visible} />
        </div>

        <div className="grid three-two">
          <ProductsCard lang={lang} current={current} previous={previous} />
          <StockCard lang={lang} stock={stock} clock={clock} onToast={setToast} />
        </div>

        <div className="grid three-two">
          <HeatCard lang={lang} summary={model.heat} fallback={live} />
          <BuyersCard lang={lang} current={current} previous={previous} />
        </div>

        <OrdersCard lang={lang} orders={model.orders} clock={clock} />
      </main>

      <footer className="footer">
        <div className="wrap footer-inner">
          <div>
            <p className="footer-cta">{t.footerCta}</p>
            <p className="footer-note">{t.footerNote}</p>
          </div>
          <div className="footer-links">
            <a className="button primary" href={`${AGENCY_URL}${lang === "id" ? "/id" : ""}/contact`} target="_blank" rel="noopener">
              {t.footerButton}
              <Icon name="arrow" size={15} />
            </a>
            <a href={REPO_URL} target="_blank" rel="noopener">
              {t.sourceCode}
            </a>
          </div>
        </div>
      </footer>

      <div className="toast" role="status" aria-live="polite">
        {toast ? (
          <span>
            <Icon name="check" size={15} />
            {toast}
          </span>
        ) : null}
      </div>
    </>
  );
}
