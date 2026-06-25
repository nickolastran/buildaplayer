import { makeGrade } from "@/lib/engine";
import type { Attributes, PlayerType, RealPlayer } from "@/lib/engine";

/** Build a fake RealPlayer with the given partial grades (rest default 50). */
export function makePlayer(
  id: string,
  type: PlayerType,
  grades: Record<string, number>,
): RealPlayer {
  const keys =
    type === "hitter"
      ? ["contact", "power", "speed", "fielding", "arm", "discipline"]
      : ["velocity", "movement", "control", "stamina", "deception", "groundball"];
  const g: Attributes = {};
  for (const k of keys) g[k] = makeGrade(grades[k] ?? 50);
  return {
    id,
    name: `Player ${id}`,
    team: "TST",
    position: type === "hitter" ? "CF" : "SP",
    type,
    grades: g,
    stats: type === "hitter" ? { avg: ".275", hr: 20 } : { era: "3.50", so: 150 },
  };
}
