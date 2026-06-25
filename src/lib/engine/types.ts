/**
 * Core domain types for the 2025 Build-A-Player.
 *
 * The mechanic: shuffle a "hand" of real 2025 MLB players, then assemble a
 * custom player by choosing, for each tool, which rolled player donates their
 * grade. An Overall (OVR) score is computed from the assembled tools.
 *
 * The engine is free of any React / DOM dependency so it can be unit-tested in
 * isolation.
 */

/** Discriminator between the two player kinds. */
export type PlayerType = "hitter" | "pitcher";

/**
 * A scouting grade on the classic 20–80 scale. Branded so a raw `number` can
 * never be assigned where a validated grade is required — values are produced
 * only via {@link makeGrade} in `grade.ts`, which clamps and quantizes.
 */
export type ScoutingGrade = number & { readonly __brand: "ScoutingGrade" };

/** Bounds + increment of the scouting scale. */
export interface GradeScale {
  readonly floor: number;
  readonly ceiling: number;
  readonly step: number;
}

/** Attribute keys for a position player ("five tools" + plate discipline). */
export type HitterAttributeKey =
  | "contact"
  | "power"
  | "speed"
  | "fielding"
  | "arm"
  | "discipline";

/** Attribute keys for a pitcher. */
export type PitcherAttributeKey =
  | "velocity"
  | "movement"
  | "control"
  | "stamina"
  | "deception"
  | "groundball";

export type AttributeKey = HitterAttributeKey | PitcherAttributeKey;

/** Tool grades for an arbitrary player type, keyed by attribute. */
export type Attributes = Record<string, ScoutingGrade>;

/** Static metadata describing a single attribute (label, abbreviation, help). */
export interface AttributeMeta<K extends string = AttributeKey> {
  key: K;
  label: string;
  abbr: string;
  description: string;
}

/** A real 2025 MLB player with derived 20–80 tool grades. */
export interface RealPlayer {
  id: string;
  name: string;
  team: string;
  /** Display position (e.g. "RF", "SP"). */
  position: string;
  type: PlayerType;
  /** Derived tool grades, keyed by the type's attribute keys. */
  grades: Attributes;
  /** A few human-readable season stats for display (avg, hr, era, …). */
  stats: Record<string, string | number>;
  /** Advanced Statcast analytics behind the grades (xwOBA, sprint, velo, …). */
  advanced: Record<string, number | null>;
}

/** The bundled, season-stamped dataset of real players. */
export interface Dataset {
  season: number;
  generatedAt: string;
  source: string;
  hitters: RealPlayer[];
  pitchers: RealPlayer[];
}

/**
 * One attribute's draft slot: an independent set of candidate players, the
 * chosen donor, and whether this slot's single reroll has been spent.
 */
export interface AttributeSlot {
  /** Candidate players for this attribute, in shuffled (random) order. */
  candidates: RealPlayer[];
  /** Id of the chosen donor, or "" while the slot is undrafted. */
  chosenId: string;
  /** True once the slot's one-time shuffle has been used. */
  rerolled: boolean;
}

/** A finished custom build: the chosen tools and the resulting OVR. */
export interface CustomBuild {
  type: PlayerType;
  name: string;
  /** tool -> { from player } */
  picks: Record<
    string,
    {
      playerId: string;
      playerName: string;
      /** Underlying 20–80 scouting grade. */
      grade: number;
      /** Grade scaled to the 0–99 video-game rating. */
      rating: number;
    }
  >;
  grades: Attributes;
  /** Overall on the 20–80 scale (over the tools chosen so far). */
  overall: number;
  /** Overall scaled to the 0–99 video-game rating. */
  rating: number;
  /** How many tools still need a pick. */
  slotsLeft: number;
  /** True once every tool has been drafted. */
  complete: boolean;
}

/** A pseudo-random source returning a float in [0, 1). Injected for testing. */
export type Rng = () => number;

/** Lightweight Result type so engine fns can fail without throwing. */
export type Result<T, E = string> =
  | { ok: true; value: T }
  | { ok: false; errors: E[] };
