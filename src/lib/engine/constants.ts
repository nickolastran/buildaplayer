/**
 * Engine-wide constants: scouting scale, attribute metadata, OVR weights, and
 * the default hand size. Attribute lists are data-driven so neither the engine
 * nor the UI hardcodes attribute keys anywhere else.
 */
import type {
  AttributeMeta,
  GradeScale,
  HitterAttributeKey,
  PitcherAttributeKey,
  PlayerType,
} from "./types";

/** The 20–80 scouting scale. */
export const SCALE: GradeScale = { floor: 20, ceiling: 80, step: 5 };

/** Number of candidate players offered per attribute slot. */
export const CANDIDATE_COUNT = 5;

export const HITTER_ATTRIBUTES: ReadonlyArray<AttributeMeta<HitterAttributeKey>> =
  [
    {
      key: "contact",
      label: "Contact",
      abbr: "CON",
      description: "Hit for average — expected BA & strikeout avoidance.",
    },
    {
      key: "power",
      label: "Power",
      abbr: "POW",
      description: "Drive the ball — expected SLG, ISO, home-run rate.",
    },
    {
      key: "speed",
      label: "Speed",
      abbr: "SPD",
      description: "Statcast sprint speed and base-stealing.",
    },
    {
      key: "fielding",
      label: "Fielding",
      abbr: "FLD",
      description: "Range and defense — Outs Above Average.",
    },
    {
      key: "arm",
      label: "Arm",
      abbr: "ARM",
      description: "Statcast arm strength.",
    },
    {
      key: "discipline",
      label: "Discipline",
      abbr: "DIS",
      description: "Plate discipline — walk rate.",
    },
  ];

export const PITCHER_ATTRIBUTES: ReadonlyArray<
  AttributeMeta<PitcherAttributeKey>
> = [
  {
    key: "velocity",
    label: "Velocity",
    abbr: "VEL",
    description: "Average fastball velocity (Statcast).",
  },
  {
    key: "movement",
    label: "Movement",
    abbr: "MOV",
    description: "Stuff that suppresses contact — expected wOBA & WHIP.",
  },
  {
    key: "control",
    label: "Control",
    abbr: "CTL",
    description: "Command — walk rate and strike percentage.",
  },
  {
    key: "stamina",
    label: "Stamina",
    abbr: "STA",
    description: "Innings per appearance and total workload.",
  },
  {
    key: "deception",
    label: "Deception",
    abbr: "DEC",
    description: "Swing-and-miss — strikeouts per nine.",
  },
  {
    key: "groundball",
    label: "Groundball",
    abbr: "GB",
    description: "Ground-out to air-out ratio.",
  },
];

/** Ordered attribute metadata for a given player type. */
export function attributesFor(type: PlayerType): ReadonlyArray<AttributeMeta> {
  return type === "hitter" ? HITTER_ATTRIBUTES : PITCHER_ATTRIBUTES;
}

/** The set of valid attribute keys for a player type. */
export function attributeKeysFor(type: PlayerType): string[] {
  return attributesFor(type).map((a) => a.key);
}

/**
 * Relative importance of each tool when computing the Overall (OVR) score.
 * Weights need not sum to 1; OVR normalizes by their sum.
 */
export const OVR_WEIGHTS: Record<PlayerType, Record<string, number>> = {
  hitter: {
    contact: 0.22,
    power: 0.22,
    discipline: 0.16,
    fielding: 0.15,
    speed: 0.13,
    arm: 0.12,
  },
  pitcher: {
    movement: 0.24,
    control: 0.22,
    deception: 0.18,
    velocity: 0.16,
    stamina: 0.1,
    groundball: 0.1,
  },
};
