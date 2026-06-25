/**
 * Display configuration for the advanced analytics surfaced under each player.
 * Maps the raw `advanced` keys (produced by scripts/build-dataset.mjs) to a
 * label, formatting, and the tool they most inform — so the UI can render a
 * consistent, real-Statcast analytics line per player.
 */
import type { PlayerType } from "./types";

export interface AnalyticStat {
  key: string;
  label: string;
  /** Optional unit suffix (e.g. "mph", "%"). */
  unit?: string;
  /** Decimal places; "rate3" keeps the leading-dot baseball style (.460). */
  format?: "int" | "one" | "two" | "rate3";
}

export const ANALYTICS: Record<PlayerType, ReadonlyArray<AnalyticStat>> = {
  hitter: [
    { key: "xwoba", label: "xwOBA", format: "rate3" },
    { key: "xslg", label: "xSLG", format: "rate3" },
    { key: "xba", label: "xBA", format: "rate3" },
    { key: "sprint", label: "Sprint", unit: "ft/s", format: "one" },
    { key: "arm", label: "Arm", unit: "mph", format: "one" },
    { key: "oaa", label: "OAA", format: "int" },
    { key: "bbRate", label: "BB%", unit: "%", format: "one" },
    { key: "kRate", label: "K%", unit: "%", format: "one" },
  ],
  pitcher: [
    { key: "velo", label: "Fastball", unit: "mph", format: "one" },
    { key: "xwoba", label: "xwOBA", format: "rate3" },
    { key: "xera", label: "xERA", format: "two" },
    { key: "k9", label: "K/9", format: "one" },
    { key: "bb9", label: "BB/9", format: "one" },
    { key: "gbao", label: "GB/AO", format: "two" },
  ],
};

/** Format an advanced value for display, or "—" when missing. */
export function formatStat(value: number | null | undefined, stat: AnalyticStat): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  let text: string;
  switch (stat.format) {
    case "int":
      text = String(Math.round(value));
      break;
    case "two":
      text = value.toFixed(2);
      break;
    case "rate3":
      // Baseball style: ".460", "1.000" — drop a single leading zero.
      text = value.toFixed(3).replace(/^0(?=\.)/, "");
      break;
    case "one":
    default:
      text = value.toFixed(1);
  }
  return stat.unit ? `${text}${stat.unit === "%" ? "" : " "}${stat.unit}` : text;
}
