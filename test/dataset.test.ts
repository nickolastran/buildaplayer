import { describe, expect, it } from "vitest";
import {
  attributeKeysFor,
  findPlayer,
  getDataset,
  isValidGrade,
  playersFor,
} from "@/lib/engine";

describe("2025 dataset integrity", () => {
  const ds = getDataset();

  it("is stamped for the 2025 season with players in both pools", () => {
    expect(ds.season).toBe(2025);
    expect(ds.hitters.length).toBeGreaterThan(50);
    expect(ds.pitchers.length).toBeGreaterThan(20);
  });

  it("every player has a complete, valid set of tool grades", () => {
    for (const type of ["hitter", "pitcher"] as const) {
      const keys = attributeKeysFor(type);
      for (const p of playersFor(type)) {
        expect(p.type).toBe(type);
        for (const key of keys) {
          expect(isValidGrade(p.grades[key])).toBe(true);
        }
      }
    }
  });

  it("contains recognizable 2025 stars with sane grades", () => {
    // Aaron Judge: elite power & discipline (id 592450).
    const judge = playersFor("hitter").find((p) => p.name === "Aaron Judge");
    expect(judge).toBeDefined();
    expect(judge!.grades.power).toBeGreaterThanOrEqual(70);
    expect(judge!.grades.discipline).toBeGreaterThanOrEqual(70);
  });

  it("findPlayer resolves by id within a type", () => {
    const first = playersFor("pitcher")[0]!;
    expect(findPlayer("pitcher", first.id)?.name).toBe(first.name);
    expect(findPlayer("hitter", first.id)).toBeUndefined();
  });
});
