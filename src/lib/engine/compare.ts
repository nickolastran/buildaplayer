/**
 * Player comparisons ("plays like"). Given a built player's tool grades, find
 * the real 2025 players whose grade profile is closest — a nearest-neighbour
 * search in tool space. Pure and dataset-driven.
 */
import { SCALE, attributeKeysFor } from "./constants";
import { playersFor } from "./dataset";
import { computeOverall, scaleTo99 } from "./overall";
import type { Attributes, PlayerType, RealPlayer } from "./types";

export interface PlayerComparison {
  player: RealPlayer;
  /** Euclidean distance in 20–80 tool space (lower = closer). */
  distance: number;
  /** Similarity in [0, 1], 1 = identical profile. */
  similarity: number;
  /** The comp's own OVR (20–80) and 0–99 rating. */
  overall: number;
  rating: number;
}

/**
 * The `count` real players most similar to `grades`, nearest first. Similarity
 * is 1 minus the normalized Euclidean distance across all tools.
 */
export function findComparables(
  grades: Attributes,
  type: PlayerType,
  count = 5,
): PlayerComparison[] {
  const keys = attributeKeysFor(type);
  const maxDistance = Math.sqrt(keys.length) * (SCALE.ceiling - SCALE.floor);

  const scored = playersFor(type).map<PlayerComparison>((player) => {
    let sumSq = 0;
    for (const key of keys) {
      const diff = (grades[key] ?? 50) - (player.grades[key] ?? 50);
      sumSq += diff * diff;
    }
    const distance = Math.sqrt(sumSq);
    const overall = computeOverall(player.grades, type);
    return {
      player,
      distance,
      similarity: maxDistance === 0 ? 1 : 1 - distance / maxDistance,
      overall,
      rating: scaleTo99(overall),
    };
  });

  scored.sort((a, b) => a.distance - b.distance);
  return scored.slice(0, count);
}
