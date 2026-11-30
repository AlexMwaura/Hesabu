import type { ReactNode } from "react";

export function StatTile({ label, value, note, hero }: { label: string; value: string; note?: ReactNode; hero?: boolean }) {
  return (
    <div className={hero ? "tile hero" : "tile"}>
      <div className="tile-label">{label}</div>
      <div className="tile-value num">{value}</div>
      {note ? <div className="tile-note">{note}</div> : null}
    </div>
  );
}

/** A single ratio against a whole, on a track from the same hue. */
export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} title={label}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

const ICONS = { good: "✓", warning: "!", serious: "▲", critical: "✕" } as const;

/** Status always carries an icon and a label; colour never stands alone. */
export function Status({ tone, children }: { tone: keyof typeof ICONS; children: ReactNode }) {
  return (
    <span className={`status ${tone}`}>
      <i aria-hidden="true">{ICONS[tone]}</i>
      {children}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}
