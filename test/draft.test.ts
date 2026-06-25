import { describe, expect, it } from "vitest";
import {
  assembleGrades,
  buildFromSlots,
  chosenOf,
  createSlots,
  mulberry32,
  rollCandidates,
  rollSlot,
  scaleTo99,
} from "@/lib/engine";
import type { AttributeSlot } from "@/lib/engine";
import { makePlayer } from "./fixtures";

const pool = [
  makePlayer("a", "hitter", { power: 80, contact: 40 }),
  makePlayer("b", "hitter", { power: 40, contact: 80, speed: 75 }),
  makePlayer("c", "hitter", { fielding: 80, arm: 80 }),
  makePlayer("d", "hitter", { discipline: 80 }),
  makePlayer("e", "hitter", { speed: 80 }),
  makePlayer("f", "hitter", { power: 60 }),
  makePlayer("g", "hitter", { power: 55 }),
];

/** Choose the first candidate of every slot (test helper). */
function chooseFirstAll(
  slots: Record<string, AttributeSlot>,
): Record<string, AttributeSlot> {
  const out: Record<string, AttributeSlot> = {};
  for (const k of Object.keys(slots)) {
    out[k] = { ...slots[k]!, chosenId: slots[k]!.candidates[0]!.id };
  }
  return out;
}

describe("rollCandidates", () => {
  it("returns the requested number of distinct players", () => {
    const c = rollCandidates(pool, "power", 5, mulberry32(1));
    expect(c).toHaveLength(5);
    expect(new Set(c.map((p) => p.id)).size).toBe(5);
  });

  it("does NOT sort by grade (options are shuffled)", () => {
    // Across many seeds, the first candidate should not always be the
    // highest-power player — proving the order isn't best-first.
    let firstIsMax = 0;
    const trials = 40;
    for (let s = 1; s <= trials; s++) {
      const c = rollCandidates(pool, "power", 5, mulberry32(s));
      const max = Math.max(...c.map((p) => p.grades.power!));
      if (c[0]!.grades.power === max) firstIsMax++;
    }
    expect(firstIsMax).toBeLessThan(trials); // not always sorted to the top
  });

  it("is deterministic for a seed and does not mutate the pool", () => {
    const before = pool.map((p) => p.id);
    const a = rollCandidates(pool, "power", 5, mulberry32(42)).map((p) => p.id);
    const b = rollCandidates(pool, "power", 5, mulberry32(42)).map((p) => p.id);
    expect(a).toEqual(b);
    expect(pool.map((p) => p.id)).toEqual(before);
  });
});

describe("createSlots — a different undrafted set per attribute", () => {
  const slots = createSlots(pool, "hitter", 5, 100, mulberry32);

  it("creates one undrafted slot per attribute with five candidates", () => {
    expect(Object.keys(slots).sort()).toEqual(
      ["arm", "contact", "discipline", "fielding", "power", "speed"].sort(),
    );
    for (const key of Object.keys(slots)) {
      const s = slots[key]!;
      expect(s.candidates.length).toBe(5);
      expect(s.rerolled).toBe(false);
      expect(s.chosenId).toBe(""); // undrafted until the user picks
    }
  });

  it("genuinely differs between attributes (independent draws)", () => {
    const sets = Object.values(slots).map((s) =>
      s.candidates.map((p) => p.id).join(","),
    );
    expect(new Set(sets).size).toBeGreaterThan(1);
  });
});

describe("chosenOf", () => {
  it("returns undefined for an undrafted slot", () => {
    const slot = rollSlot(pool, "power", 5, mulberry32(1));
    expect(chosenOf(slot)).toBeUndefined();
  });
  it("returns the chosen candidate once set", () => {
    const slot = rollSlot(pool, "power", 5, mulberry32(1));
    const picked = { ...slot, chosenId: slot.candidates[2]!.id };
    expect(chosenOf(picked)?.id).toBe(slot.candidates[2]!.id);
  });
});

describe("buildFromSlots", () => {
  const slots = createSlots(pool, "hitter", 5, 7, mulberry32);

  it("is empty/incomplete before any pick", () => {
    const build = buildFromSlots(slots, "hitter");
    expect(Object.keys(build.picks)).toHaveLength(0);
    expect(build.slotsLeft).toBe(6);
    expect(build.complete).toBe(false);
  });

  it("is complete with attribution + 0–99 ratings once all chosen", () => {
    const chosen = chooseFirstAll(slots);
    const build = buildFromSlots(chosen, "hitter");
    expect(build.complete).toBe(true);
    expect(build.slotsLeft).toBe(0);
    expect(build.name).toBe("Custom Hitter");
    const grades = assembleGrades(chosen, "hitter");
    for (const key of Object.keys(build.picks)) {
      expect(build.picks[key]!.rating).toBe(scaleTo99(grades[key]!));
    }
    expect(build.rating).toBe(scaleTo99(build.overall));
  });
});

describe("scaleTo99", () => {
  it("maps the scouting scale onto 0–99 (80 -> 99)", () => {
    expect(scaleTo99(80)).toBe(99);
    expect(scaleTo99(50)).toBe(62);
    expect(scaleTo99(20)).toBe(25);
  });
});
