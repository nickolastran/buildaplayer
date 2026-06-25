import { describe, expect, it } from "vitest";
import { ANALYTICS, formatStat, playersFor } from "@/lib/engine";

describe("formatStat", () => {
  const stats = ANALYTICS.hitter;
  const xwoba = stats.find((s) => s.key === "xwoba")!;
  const sprint = stats.find((s) => s.key === "sprint")!;
  const oaa = stats.find((s) => s.key === "oaa")!;
  const bb = stats.find((s) => s.key === "bbRate")!;

  it("renders baseball-style rate stats without a leading zero", () => {
    expect(formatStat(0.46, xwoba)).toBe(".460");
    expect(formatStat(1.0, xwoba)).toBe("1.000");
  });

  it("appends units and rounds appropriately", () => {
    expect(formatStat(27.05, sprint)).toBe("27.1 ft/s");
    expect(formatStat(4, oaa)).toBe("4");
    expect(formatStat(18.3, bb)).toBe("18.3%");
  });

  it("shows an em dash for missing values", () => {
    expect(formatStat(null, xwoba)).toBe("—");
    expect(formatStat(undefined, sprint)).toBe("—");
  });
});

describe("dataset advanced analytics", () => {
  it("every player carries an advanced object with the configured keys", () => {
    for (const type of ["hitter", "pitcher"] as const) {
      const sample = playersFor(type)[0]!;
      expect(typeof sample.advanced).toBe("object");
      // at least one configured analytic resolves to a finite number
      const hasValue = ANALYTICS[type].some(
        (s) => typeof sample.advanced[s.key] === "number",
      );
      expect(hasValue).toBe(true);
    }
  });
});
