/**
 * Overall (OVR) scoring and the 0–99 video-game rating scale.
 *
 * Tool grades are judged on the 20–80 scouting scale (derived from real 2025
 * stats); for display we scale that judgment onto a 0–99 rating the way a video
 * game would, with 80 (elite) -> 99.
 */
import { OVR_WEIGHTS, SCALE, attributeKeysFor } from "./constants";
import { clamp } from "./grade";
import type { Attributes, PlayerType } from "./types";

/**
 * Scale a 20–80 scouting grade onto the 0–99 video-game rating. Linear on the
 * ceiling so an 80 grade reads as 99 and a 50 (average) reads as ~62.
 */
export function scaleTo99(grade: number): number {
  const g = clamp(grade, 0, SCALE.ceiling);
  return Math.round((g / SCALE.ceiling) * 99);
}

/**
 * Weighted-average OVR of a build's tool grades on the 20–80 scale, rounded to
 * one decimal. Tools missing from `grades` are skipped (an in-progress build
 * still scores on what's been chosen); tools with no configured weight fall
 * back to equal weighting.
 */
export function computeOverall(grades: Attributes, type: PlayerType): number {
  const weights = OVR_WEIGHTS[type];
  const keys = attributeKeysFor(type);
  let sum = 0;
  let wSum = 0;
  for (const key of keys) {
    const g = grades[key];
    if (typeof g !== "number") continue;
    const w = weights[key] ?? 1 / keys.length;
    sum += g * w;
    wSum += w;
  }
  if (wSum === 0) return 0;
  return Math.round(clamp(sum / wSum, SCALE.floor, SCALE.ceiling) * 10) / 10;
}
