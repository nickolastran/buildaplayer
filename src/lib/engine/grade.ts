/**
 * Construction and validation of {@link ScoutingGrade} values.
 *
 * Every grade that enters the system passes through here, guaranteeing the
 * invariant: floor <= grade <= ceiling AND grade is a multiple of step.
 */
import { SCALE } from "./constants";
import type { GradeScale, ScoutingGrade } from "./types";

/** Round `value` to the nearest multiple of `step`. */
export function quantize(value: number, step: number): number {
  if (step <= 0) return value;
  return Math.round(value / step) * step;
}

/** Clamp `value` into the inclusive [min, max] range. */
export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Coerce any number into a valid grade: clamp to [floor, ceiling], then
 * quantize to the nearest step. The result is branded. Non-finite inputs
 * collapse to the floor rather than throwing.
 */
export function makeGrade(value: number, scale: GradeScale = SCALE): ScoutingGrade {
  const safe = Number.isFinite(value) ? value : scale.floor;
  const clamped = clamp(safe, scale.floor, scale.ceiling);
  const graded = clamp(quantize(clamped, scale.step), scale.floor, scale.ceiling);
  return graded as ScoutingGrade;
}

/** True iff `value` is a finite, in-bounds, step-aligned grade. */
export function isValidGrade(
  value: unknown,
  scale: GradeScale = SCALE,
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= scale.floor &&
    value <= scale.ceiling &&
    Math.abs(value % scale.step) < Number.EPSILON
  );
}

/**
 * Map a numeric grade to its scouting-scale label. Used for `aria-valuetext`
 * and summary displays so screen readers announce "Plus-Plus (70)" etc.
 */
export function gradeLabel(grade: number): string {
  if (grade >= 80) return "Elite (80)";
  if (grade >= 70) return "Plus-Plus";
  if (grade >= 60) return "Plus";
  if (grade >= 55) return "Above Average";
  if (grade >= 45) return "Average";
  if (grade >= 40) return "Below Average";
  if (grade >= 30) return "Fringe";
  return "Well Below Average";
}
