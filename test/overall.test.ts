import { describe, expect, it } from "vitest";
import { computeOverall, makeGrade, scaleTo99 } from "@/lib/engine";
import type { Attributes } from "@/lib/engine";

function hitter(grades: Record<string, number>): Attributes {
  const g: Attributes = {};
  for (const k of ["contact", "power", "speed", "fielding", "arm", "discipline"])
    g[k] = makeGrade(grades[k] ?? 50);
  return g;
}

describe("computeOverall", () => {
  it("returns the flat value when every tool is equal", () => {
    expect(computeOverall(hitter({}), "hitter")).toBe(50);
  });

  it("is bounded within the 20–80 scale", () => {
    const max: Record<string, number> = {
      contact: 80,
      power: 80,
      speed: 80,
      fielding: 80,
      arm: 80,
      discipline: 80,
    };
    expect(computeOverall(hitter(max), "hitter")).toBe(80);
  });

  it("weights heavier tools more (power vs arm for hitters)", () => {
    const powerBuild = computeOverall(hitter({ power: 80 }), "hitter");
    const armBuild = computeOverall(hitter({ arm: 80 }), "hitter");
    expect(powerBuild).toBeGreaterThan(armBuild);
  });

  it("scores an in-progress build on only the tools present", () => {
    const partial: Attributes = hitter({ power: 80 });
    delete partial.arm;
    delete partial.speed;
    expect(computeOverall(partial, "hitter")).toBeGreaterThan(50);
  });
});

describe("scaleTo99 (video-game rating)", () => {
  it("maps elite (80) to 99 and average (50) to ~62", () => {
    expect(scaleTo99(80)).toBe(99);
    expect(scaleTo99(50)).toBe(62);
    expect(scaleTo99(20)).toBe(25);
  });
});
