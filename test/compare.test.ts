import { describe, expect, it } from "vitest";
import { findComparables, makeGrade, playersFor } from "@/lib/engine";
import type { Attributes } from "@/lib/engine";

function hitterGrades(values: Record<string, number>): Attributes {
  const g: Attributes = {};
  for (const k of ["contact", "power", "speed", "fielding", "arm", "discipline"])
    g[k] = makeGrade(values[k] ?? 50);
  return g;
}

describe("findComparables", () => {
  it("returns the requested number of comps, nearest first", () => {
    const comps = findComparables(hitterGrades({ power: 80 }), "hitter", 5);
    expect(comps).toHaveLength(5);
    for (let i = 1; i < comps.length; i++) {
      expect(comps[i - 1]!.distance).toBeLessThanOrEqual(comps[i]!.distance);
    }
  });

  it("reports similarity in [0,1] and a 0–99 rating per comp", () => {
    const comps = findComparables(hitterGrades({}), "hitter", 5);
    for (const c of comps) {
      expect(c.similarity).toBeGreaterThanOrEqual(0);
      expect(c.similarity).toBeLessThanOrEqual(1);
      expect(c.rating).toBeGreaterThan(0);
      expect(c.rating).toBeLessThanOrEqual(99);
    }
  });

  it("ranks an exact real player's own grades as the top match (100%)", () => {
    const real = playersFor("hitter")[0]!;
    const comps = findComparables(real.grades, "hitter", 5);
    expect(comps[0]!.player.id).toBe(real.id);
    expect(comps[0]!.similarity).toBeCloseTo(1, 5);
  });

  it("only returns players of the requested type", () => {
    const comps = findComparables(hitterGrades({}), "hitter", 5);
    expect(comps.every((c) => c.player.type === "hitter")).toBe(true);
  });
});
