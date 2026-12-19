import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { niceScale } from "../lib/format";

/** Lebar elemen yang selalu mengikuti ukuran kontainernya. */
export function useSize<T extends HTMLElement>(): [RefObject<T | null>, number, number] {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const box = element.getBoundingClientRect();
      setSize((current) => (current.width === Math.round(box.width) && current.height === Math.round(box.height) ? current : { width: Math.round(box.width), height: Math.round(box.height) }));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);
  return [ref, size.width, size.height];
}

const PAD = { top: 26, right: 18, bottom: 30 };

type Axis = {
  /** Judul tooltip untuk satu posisi, misalnya "Sab, 12 Des". */
  label: (index: number) => string;
  /** Label sumbu yang lebih pendek. */
  tick: (index: number) => string;
  formatValue: (value: number) => string;
  formatAxis: (value: number) => string;
};

type Frame = { left: number; height: number; plotWidth: number; plotHeight: number; max: number; step: number };

function frameFor(width: number, height: number, max: number, formatAxis: (value: number) => string): Frame {
  const scale = niceScale(max);
  const left = Math.max(44, formatAxis(scale.max).length * 6.4 + 14);
  return { left, height, plotWidth: Math.max(10, width - left - PAD.right), plotHeight: Math.max(10, height - PAD.top - PAD.bottom), max: scale.max, step: scale.step };
}

function tickIndexes(length: number, plotWidth: number, minGap: number): number[] {
  const stride = Math.max(1, Math.ceil(length / Math.max(2, Math.floor(plotWidth / minGap))));
  const out: number[] = [];
  for (let i = 0; i < length; i += stride) out.push(i);
  return out;
}

function Grid({ frame, width, formatAxis }: { frame: Frame; width: number; formatAxis: (value: number) => string }) {
  const lines: number[] = [];
  for (let value = 0; value <= frame.max + frame.step / 2; value += frame.step) lines.push(value);
  return (
    <g>
      {lines.map((value) => {
        const y = PAD.top + frame.plotHeight * (1 - value / frame.max);
        return (
          <g key={value}>
            <line className={value === 0 ? "axis-line" : "grid-line"} x1={frame.left} x2={width - PAD.right} y1={y} y2={y} />
            <text className="axis-text" x={frame.left - 8} y={y + 4} textAnchor="end">
              {formatAxis(value)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Menutup sorotan saat pengguna mengetuk di luar elemen. Di layar sentuh tidak ada "kursor keluar". */
export function useDismissOutside<T extends Element>(open: boolean, close: () => void): RefObject<T | null> {
  const ref = useRef<T>(null);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open) return;
    const onDown = (event: Event) => {
      if (!(event.target instanceof Node) || !ref.current?.contains(event.target)) closeRef.current();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);
  return ref;
}

function useHover(length: number, lastIndex: number) {
  const [active, setActive] = useState<number | null>(null);
  const shown = active !== null && active < length ? active : null;
  const ref = useDismissOutside<SVGSVGElement>(shown !== null, () => setActive(null));
  /** Cincin fokus hanya untuk keyboard, bukan saat grafik diketuk. */
  const [byPointer, setByPointer] = useState(false);
  const onKeyDown = (event: KeyboardEvent) => {
    setByPointer(false);
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const from = active ?? lastIndex;
      setActive(Math.min(length - 1, Math.max(0, from + (event.key === "ArrowRight" ? 1 : -1))));
    } else if (event.key === "Escape") setActive(null);
  };
  /** Jari yang diangkat juga memicu "leave"; tooltip hanya ditutup untuk mouse. */
  const onLeave = (event: PointerEvent) => {
    if (event.pointerType === "mouse") setActive(null);
  };
  const onBlur = () => {
    setActive(null);
    setByPointer(false);
  };
  const pointer = byPointer ? "" : undefined;
  return { active: shown, setActive, onKeyDown, onLeave, onBlur, ref, pointer, markPointer: () => setByPointer(true) };
}

type TooltipRow = { key: string; name: string; value: string; color?: string; muted?: boolean };

function Tooltip({ x, width, title, rows, footer }: { x: number; width: number; title: string; rows: TooltipRow[]; footer?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(0);
  useLayoutEffect(() => {
    if (ref.current) setOwn(ref.current.offsetWidth);
  });
  // Di samping garis bantu bila muat; di grafik sempit (ponsel) digeser agar tidak keluar layar.
  const GAP = 14;
  let left = x + GAP;
  if (left + own > width) left = x - GAP - own;
  if (left < 0) left = Math.max(0, Math.min(width - own, x - own / 2));
  return (
    <div className="tooltip" style={{ left }} role="status" ref={ref}>
      <p className="tooltip-title">{title}</p>
      {rows.map((row) => (
        <p className="tooltip-row" key={row.key}>
          <i className={row.muted ? "key muted" : "key"} style={row.color ? { background: row.color } : undefined} />
          <b>{row.value}</b>
          <span>{row.name}</span>
        </p>
      ))}
      {footer ? <p className="tooltip-foot">{footer}</p> : null}
    </div>
  );
}

/* ---------- Garis: periode ini melawan periode sebelumnya ---------- */

export function TrendChart({
  current,
  previous,
  length,
  axis,
  names,
  marks = [],
  ariaLabel,
}: {
  current: number[];
  previous: number[];
  length: number;
  axis: Axis;
  names: { current: string; previous: (index: number) => string };
  marks?: { index: number; text: string }[];
  ariaLabel: string;
}) {
  const [ref, width, height] = useSize<HTMLDivElement>();
  const lastIndex = Math.max(0, current.length - 1);
  const hover = useHover(length, lastIndex);
  const frame = frameFor(width, height, Math.max(1, ...current, ...previous), axis.formatAxis);
  const x = (index: number) => frame.left + (length > 1 ? index / (length - 1) : 0.5) * frame.plotWidth;
  const y = (value: number) => PAD.top + frame.plotHeight * (1 - value / frame.max);
  const path = (values: number[]) => values.map((value, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join("");
  const baseline = y(0);

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left - frame.left) / frame.plotWidth;
    hover.setActive(Math.min(length - 1, Math.max(0, Math.round(ratio * (length - 1)))));
  };

  const active = hover.active;
  const rows: TooltipRow[] = [];
  if (active !== null) {
    if (active < current.length) rows.push({ key: "current", name: names.current, value: axis.formatValue(current[active]) });
    if (active < previous.length) rows.push({ key: "previous", name: names.previous(active), value: axis.formatValue(previous[active]), muted: true });
  }

  return (
    <div className="chart" ref={ref}>
      {width > 0 ? (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={ariaLabel}
          tabIndex={0}
          ref={hover.ref}
          data-pointer={hover.pointer}
          onPointerDown={(event) => {
            hover.markPointer();
            onMove(event);
          }}
          onPointerMove={onMove}
          onPointerLeave={hover.onLeave}
          onKeyDown={hover.onKeyDown}
          onBlur={hover.onBlur}
        >
          <Grid frame={frame} width={width} formatAxis={axis.formatAxis} />
          {tickIndexes(length, frame.plotWidth, 64).map((index) => (
            <text key={index} className="axis-text" x={x(index)} y={height - 8} textAnchor={index === 0 ? "start" : index === length - 1 ? "end" : "middle"}>
              {axis.tick(index)}
            </text>
          ))}
          {previous.length > 1 ? <path className="line previous" d={path(previous)} /> : null}
          {current.length > 1 ? <path className="area" d={`${path(current)}L${x(lastIndex).toFixed(1)},${baseline}L${x(0).toFixed(1)},${baseline}Z`} /> : null}
          {current.length > 1 ? <path className="line current" d={path(current)} /> : null}
          {marks
            .filter((mark) => mark.index < current.length)
            .map((mark) => {
              const mx = x(mark.index);
              const anchor = mx < frame.left + 50 ? "start" : mx > width - PAD.right - 50 ? "end" : "middle";
              return (
                <text key={mark.index} className="mark-text" x={mx} y={Math.max(12, y(current[mark.index]) - 10)} textAnchor={anchor}>
                  {mark.text}
                </text>
              );
            })}
          {active !== null ? <line className="crosshair" x1={x(active)} x2={x(active)} y1={PAD.top} y2={baseline} /> : null}
          {active !== null && active < previous.length ? <circle className="dot previous" cx={x(active)} cy={y(previous[active])} r={4} /> : null}
          {current.length > 0 ? (
            <circle className="dot current" cx={x(active !== null && active < current.length ? active : lastIndex)} cy={y(current[active !== null && active < current.length ? active : lastIndex])} r={4.5} />
          ) : null}
        </svg>
      ) : null}
      {active !== null && rows.length > 0 ? <Tooltip x={x(active)} width={width} title={axis.label(active)} rows={rows} /> : null}
    </div>
  );
}

/* ---------- Kolom bertumpuk per channel ---------- */

export function StackedChart({
  stacks,
  series,
  axis,
  totalLabel,
  ariaLabel,
}: {
  /** Nilai per posisi, lalu per seri. */
  stacks: number[][];
  series: { index: number; name: string; color: string }[];
  axis: Axis;
  totalLabel: string;
  ariaLabel: string;
}) {
  const [ref, width, height] = useSize<HTMLDivElement>();
  const length = stacks.length;
  const hover = useHover(length, length - 1);
  const totals = stacks.map((values) => series.reduce((sum, item) => sum + values[item.index], 0));
  const frame = frameFor(width, height, Math.max(1, ...totals), axis.formatAxis);
  const slot = frame.plotWidth / Math.max(1, length);
  const bar = Math.max(2, Math.min(24, slot * 0.68));
  const gap = bar >= 5 ? 2 : 1;
  const center = (index: number) => frame.left + slot * (index + 0.5);
  const baseline = PAD.top + frame.plotHeight;
  const active = hover.active;

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    hover.setActive(Math.min(length - 1, Math.max(0, Math.floor((event.clientX - box.left - frame.left) / slot))));
  };

  return (
    <div className="chart" ref={ref}>
      {width > 0 ? (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={ariaLabel}
          tabIndex={0}
          ref={hover.ref}
          data-pointer={hover.pointer}
          onPointerDown={(event) => {
            hover.markPointer();
            onMove(event);
          }}
          onPointerMove={onMove}
          onPointerLeave={hover.onLeave}
          onKeyDown={hover.onKeyDown}
          onBlur={hover.onBlur}
        >
          <Grid frame={frame} width={width} formatAxis={axis.formatAxis} />
          {tickIndexes(length, frame.plotWidth, 64).map((index) => (
            <text key={index} className="axis-text" x={center(index)} y={height - 8} textAnchor="middle">
              {axis.tick(index)}
            </text>
          ))}
          {stacks.map((values, index) => {
            let cursor = baseline;
            const shown = series.filter((item) => values[item.index] > 0);
            return (
              <g key={index} opacity={active === null || active === index ? 1 : 0.45}>
                {shown.map((item, position) => {
                  const full = (values[item.index] / frame.max) * frame.plotHeight;
                  const top = position === shown.length - 1;
                  const height = Math.max(1, full - (top ? 0 : gap));
                  cursor -= full;
                  const radius = top ? Math.min(4, bar / 2, height) : 0;
                  const left = center(index) - bar / 2;
                  const yTop = cursor + (top ? 0 : gap);
                  const d = `M${left},${yTop + height}V${yTop + radius}Q${left},${yTop} ${left + radius},${yTop}H${left + bar - radius}Q${left + bar},${yTop} ${left + bar},${yTop + radius}V${yTop + height}Z`;
                  return <path key={item.index} d={d} style={{ fill: item.color }} />;
                })}
              </g>
            );
          })}
        </svg>
      ) : null}
      {active !== null ? (
        <Tooltip
          x={center(active)}
          width={width}
          title={axis.label(active)}
          rows={series
            .slice()
            .reverse()
            .map((item) => ({ key: item.name, name: item.name, value: axis.formatValue(stacks[active][item.index]), color: item.color }))}
          footer={`${totalLabel} ${axis.formatValue(totals[active])}`}
        />
      ) : null}
    </div>
  );
}

/* ---------- Sparkline ---------- */

export function Sparkline({ values, width = 96, height = 28, label }: { values: number[]; width?: number; height?: number; label?: string }) {
  if (values.length < 2) return <svg width={width} height={height} aria-hidden="true" />;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const px = (index: number) => 3 + (index / (values.length - 1)) * (width - 6);
  const py = (value: number) => height - 4 - ((value - min) / span) * (height - 8);
  const d = values.map((value, index) => `${index === 0 ? "M" : "L"}${px(index).toFixed(1)},${py(value).toFixed(1)}`).join("");
  const last = values.length - 1;
  return (
    <svg className="spark" width={width} height={height} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d={d} />
      <circle cx={px(last)} cy={py(values[last])} r={3} />
    </svg>
  );
}
