import type { ReactNode } from "react";
import { signedPercent, type Lang } from "../lib/format";

const ICONS = {
  "trend-up": "M3 17l6-6 4 4 8-8M15 7h6v6",
  "trend-down": "M3 7l6 6 4-4 8 8M15 17h6v-6",
  star: "M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z",
  box: "M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8",
  store: "M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9a2.7 2.7 0 005.3 0 2.7 2.7 0 005.4 0A2.7 2.7 0 0020 9M10 20v-6h4v6",
  alert: "M12 4l9 16H3zM12 10v4M12 17.2v.3",
  "alert-circle": "M12 21a9 9 0 100-18 9 9 0 000 18zM12 8v5M12 16.2v.3",
  check: "M5 12.5l4.5 4.5L19 7.5",
  "check-circle": "M12 21a9 9 0 100-18 9 9 0 000 18zM8 12.3l2.8 2.8L16 9.6",
  x: "M6 6l12 12M18 6L6 18",
  "x-circle": "M12 21a9 9 0 100-18 9 9 0 000 18zM9 9l6 6M15 9l-6 6",
  download: "M12 4v11M7 11l5 5 5-5M5 20h14",
  copy: "M9 9h10v11H9zM5 15V4h10",
  table: "M4 5h16v14H4zM4 10h16M4 15h16M10 5v14",
  chart: "M4 19V5M4 19h16M8 15l3.5-4 3 2.5L19 8",
  sun: "M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8",
  moon: "M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
  arrow: "M5 12h14M13 6l6 6-6 6",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  truck: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7.5 19a1.8 1.8 0 100-3.6 1.8 1.8 0 000 3.6zM17.5 19a1.8 1.8 0 100-3.6 1.8 1.8 0 000 3.6z",
  undo: "M4 9h10a5 5 0 010 10H8M4 9l4-4M4 9l4 4",
  "chevron-left": "M14.5 6l-6 6 6 6",
  "chevron-right": "M9.5 6l6 6-6 6",
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** Tiga lesung dilihat dari atas. */
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="var(--brand)" />
      <circle cx="20" cy="12.5" r="5.2" fill="none" stroke="#fff" strokeWidth="2.6" />
      <circle cx="12.6" cy="25.5" r="5.2" fill="none" stroke="#fff" strokeWidth="2.6" />
      <circle cx="27.4" cy="25.5" r="5.2" fill="#fff" stroke="#fff" strokeWidth="2.6" />
    </svg>
  );
}

/** Perubahan terhadap periode pembanding. Arah ditunjukkan oleh panah dan tanda, bukan hanya warna. */
export function Delta({ value, lang, invert = false }: { value: number | null; lang: Lang; invert?: boolean }) {
  if (value === null) return <span className="delta flat">–</span>;
  const flat = Math.abs(value) < 0.0005;
  const good = invert ? value < 0 : value > 0;
  return (
    <span className={`delta ${flat ? "flat" : good ? "up" : "down"}`}>
      {flat ? null : <Icon name={value > 0 ? "trend-up" : "trend-down"} size={13} />}
      {signedPercent(value, lang)}
    </span>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Card({
  title,
  sub,
  actions,
  className = "",
  children,
}: {
  title: string;
  sub?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`card ${className}`}>
      <header className="card-head">
        <div>
          <h2>{title}</h2>
          {sub ? <p>{sub}</p> : null}
        </div>
        {actions ? <div className="card-actions">{actions}</div> : null}
      </header>
      {children}
    </section>
  );
}
