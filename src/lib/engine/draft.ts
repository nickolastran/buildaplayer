/**
 * Draft logic for the per-attribute build. Each attribute (tool) gets its own
 * independent set of candidate players; the user chooses one donor per
 * attribute and may reshuffle a given attribute's candidates exactly once.
 *
 * All functions are pure and immutable; randomness is injected so a given seed
 * always reproduces the same candidates (essential for tests and SSR).
 */
import { attributeKeysFor } from "./constants";
import { computeOverall, scaleTo99 } from "./overall";
import type {
  AttributeSlot,
  Attributes,
  CustomBuild,
  PlayerType,
  RealPlayer,
  Rng,
} from "./types";

/**
 * Draw `size` distinct players from `pool` (partial Fisher–Yates) and return
 * them in that shuffled order — the options are deliberately NOT sorted by
 * grade, so the strongest pick isn't always first. `pool` is not mutated.
 * (`attrKey` is accepted for call-site symmetry but no longer used to sort.)
 */
export function rollCandidates(
  pool: readonly RealPlayer[],
  _attrKey: string,
  size: number,
  rng: Rng,
): RealPlayer[] {
  const arr = pool.slice();
  const n = arr.length;
  const k = Math.min(size, n);
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(rng() * (n - i));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr.slice(0, k);
}

/** Build a fresh, undrafted slot for one attribute. */
export function rollSlot(
  pool: readonly RealPlayer[],
  attrKey: string,
  size: number,
  rng: Rng,
  rerolled = false,
): AttributeSlot {
  const candidates = rollCandidates(pool, attrKey, size, rng);
  return { candidates, chosenId: "", rerolled };
}

/**
 * Create the full set of attribute slots for a player type. Each attribute is
 * seeded independently (base seed offset by index) so every attribute genuinely
 * gets a different set of players while staying deterministic.
 */
export function createSlots(
  pool: readonly RealPlayer[],
  type: PlayerType,
  size: number,
  seed: number,
  makeRng: (s: number) => Rng,
): Record<string, AttributeSlot> {
  const slots: Record<string, AttributeSlot> = {};
  attributeKeysFor(type).forEach((key, i) => {
    slots[key] = rollSlot(pool, key, size, makeRng(seed + i * 1013), false);
  });
  return slots;
}

/** The chosen player for a slot, or undefined while the slot is undrafted. */
export function chosenOf(slot: AttributeSlot): RealPlayer | undefined {
  if (!slot.chosenId) return undefined;
  return slot.candidates.find((p) => p.id === slot.chosenId);
}

/** Assembled tool grades from each slot's chosen donor. */
export function assembleGrades(
  slots: Record<string, AttributeSlot>,
  type: PlayerType,
): Attributes {
  const grades: Attributes = {};
  for (const key of attributeKeysFor(type)) {
    const slot = slots[key];
    const donor = slot ? chosenOf(slot) : undefined;
    if (donor) grades[key] = donor.grades[key]!;
  }
  return grades;
}

/**
 * Build a {@link CustomBuild} from the current (possibly partial) slots:
 * assembled grades, per-tool attribution (20–80 grade + 0–99 rating), the OVR
 * over the tools chosen so far, and completion metadata. The OVR only becomes
 * meaningful once `complete` is true (the UI shows "—" until then).
 */
export function buildFromSlots(
  slots: Record<string, AttributeSlot>,
  type: PlayerType,
): CustomBuild {
  const keys = attributeKeysFor(type);
  const grades = assembleGrades(slots, type);
  const picks: CustomBuild["picks"] = {};
  for (const key of keys) {
    const slot = slots[key];
    const donor = slot ? chosenOf(slot) : undefined;
    if (donor) {
      const grade = donor.grades[key]!;
      picks[key] = {
        playerId: donor.id,
        playerName: donor.name,
        grade,
        rating: scaleTo99(grade),
      };
    }
  }
  const chosenCount = Object.keys(picks).length;
  const slotsLeft = keys.length - chosenCount;
  const overall = computeOverall(grades, type);
  return {
    type,
    name: type === "hitter" ? "Custom Hitter" : "Custom Pitcher",
    picks,
    grades,
    overall,
    rating: scaleTo99(overall),
    slotsLeft,
    complete: slotsLeft === 0,
  };
}
