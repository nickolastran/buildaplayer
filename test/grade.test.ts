import { describe, expect, it } from "vitest";
import { clamp, gradeLabel, isValidGrade, makeGrade, quantize } from "@/lib/engine";

describe("quantize", () => {
  it("rounds to the nearest step", () => {
    expect(quantize(52, 5)).toBe(50);
    expect(quantize(53, 5)).toBe(55);
    expect(quantize(57.5, 5)).toBe(60);
  });
});

describe("clamp", () => {
  it("bounds values inclusively", () => {
    expect(clamp(10, 20, 80)).toBe(20);
    expect(clamp(90, 20, 80)).toBe(80);
    expect(clamp(50, 20, 80)).toBe(50);
  });
});

describe("makeGrade (default 20–80 scale)", () => {
  it("clamps and quantizes any number into a valid grade", () => {
    expect(makeGrade(1000)).toBe(80);
    expect(makeGrade(-50)).toBe(20);
    expect(makeGrade(53)).toBe(55);
  });
  it("collapses non-finite input to the floor", () => {
    expect(makeGrade(NaN)).toBe(20);
    expect(makeGrade(Infinity)).toBe(20);
  });
  it("never produces an out-of-bounds or off-step value", () => {
    for (let v = -100; v <= 200; v += 0.7) {
      expect(isValidGrade(makeGrade(v))).toBe(true);
    }
  });
});

describe("isValidGrade", () => {
  it("accepts in-bounds, step-aligned numbers", () => {
    expect(isValidGrade(20)).toBe(true);
    expect(isValidGrade(55)).toBe(true);
    expect(isValidGrade(80)).toBe(true);
  });
  it("rejects out-of-bounds, off-step, and non-numbers", () => {
    expect(isValidGrade(19)).toBe(false);
    expect(isValidGrade(85)).toBe(false);
    expect(isValidGrade(52)).toBe(false);
    expect(isValidGrade("50")).toBe(false);
    expect(isValidGrade(NaN)).toBe(false);
  });
});

describe("gradeLabel", () => {
  it("maps grades to scouting labels", () => {
    expect(gradeLabel(80)).toContain("Elite");
    expect(gradeLabel(50)).toContain("Average");
    expect(gradeLabel(20)).toContain("Below Average");
  });
});
