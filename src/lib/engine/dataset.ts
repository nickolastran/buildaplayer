/**
 * Loads and normalizes the bundled 2025 dataset. Grades from the JSON are
 * re-coerced through {@link makeGrade} so even a hand-edited data file can never
 * inject an out-of-bounds tool grade into the runtime.
 */
import raw from "@/data/players-2025.json";
import { attributeKeysFor } from "./constants";
import { makeGrade } from "./grade";
import type { Attributes, Dataset, PlayerType, RealPlayer } from "./types";

function normalizePlayer(p: RealPlayer, type: PlayerType): RealPlayer {
  const grades: Attributes = {};
  for (const key of attributeKeysFor(type)) {
    grades[key] = makeGrade(Number(p.grades?.[key] ?? 50));
  }
  return { ...p, type, grades, advanced: p.advanced ?? {} };
}

// JSON is typed as concrete literals that don't overlap the branded grade
// type; go through `unknown`. Every grade is re-coerced in normalizePlayer.
const rawData = raw as unknown as Dataset;

const data: Dataset = {
  season: rawData.season,
  generatedAt: rawData.generatedAt,
  source: rawData.source,
  hitters: rawData.hitters.map((p) => normalizePlayer(p, "hitter")),
  pitchers: rawData.pitchers.map((p) => normalizePlayer(p, "pitcher")),
};

export function getDataset(): Dataset {
  return data;
}

/** All real players of a given type. */
export function playersFor(type: PlayerType): RealPlayer[] {
  return type === "hitter" ? data.hitters : data.pitchers;
}

/** Look up a real player by id within a type. */
export function findPlayer(
  type: PlayerType,
  id: string,
): RealPlayer | undefined {
  return playersFor(type).find((p) => p.id === id);
}
