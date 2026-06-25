/**
 * localStorage persistence. To stay compact and self-validating we store only
 * player *ids* per slot (plus the chosen id and reroll flag); on load we
 * re-resolve them against the bundled dataset, discarding anything that no
 * longer exists rather than crashing.
 */
import { attributeKeysFor, findPlayer } from "@/lib/engine";
import type { AttributeSlot, PlayerType, RealPlayer } from "@/lib/engine";
import type { BuilderState } from "./builderReducer";

const STORAGE_KEY = "bap.slots.v3";

interface StoredSlot {
  candidateIds: string[];
  chosenId: string;
  rerolled: boolean;
}
interface StoredDraft {
  slots: Record<string, StoredSlot>;
}
interface StoredState {
  mode: PlayerType;
  drafts: Record<PlayerType, StoredDraft>;
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

export function saveState(state: BuilderState): void {
  if (!isBrowser()) return;
  try {
    const payload: StoredState = {
      mode: state.mode,
      drafts: {
        hitter: toStored(state, "hitter"),
        pitcher: toStored(state, "pitcher"),
      },
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage unavailable / full — non-fatal; the app works without it.
  }
}

function toStored(state: BuilderState, type: PlayerType): StoredDraft {
  const draft = state.drafts[type];
  const slots: Record<string, StoredSlot> = {};
  for (const key of attributeKeysFor(type)) {
    const s = draft.slots[key];
    if (!s) continue;
    slots[key] = {
      candidateIds: s.candidates.map((p) => p.id),
      chosenId: s.chosenId,
      rerolled: s.rerolled,
    };
  }
  return { slots };
}

/** Resolve a stored draft back to live players, or null if any id is unknown. */
function fromStored(
  stored: unknown,
  type: PlayerType,
): { slots: Record<string, AttributeSlot> } | null {
  if (typeof stored !== "object" || stored === null) return null;
  const draft = stored as Partial<StoredDraft>;
  if (typeof draft.slots !== "object" || draft.slots === null) return null;

  const slots: Record<string, AttributeSlot> = {};
  for (const key of attributeKeysFor(type)) {
    const s = draft.slots[key];
    if (!s || !Array.isArray(s.candidateIds) || s.candidateIds.length === 0) {
      return null; // incomplete -> reject whole draft, fall back to fresh
    }
    const candidates: RealPlayer[] = [];
    for (const id of s.candidateIds) {
      const p = findPlayer(type, id);
      if (!p) return null; // dataset changed -> reject
      candidates.push(p);
    }
    // Keep the chosen id only if it's still a candidate; "" means undrafted.
    const chosenId = candidates.some((p) => p.id === s.chosenId)
      ? s.chosenId
      : "";
    slots[key] = { candidates, chosenId, rerolled: Boolean(s.rerolled) };
  }
  return { slots };
}

export function loadState(): BuilderState | null {
  if (!isBrowser()) return null;
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    clear();
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) {
    clear();
    return null;
  }
  const obj = parsed as Partial<StoredState>;

  const hitter = fromStored(obj.drafts?.hitter, "hitter");
  const pitcher = fromStored(obj.drafts?.pitcher, "pitcher");
  if (!hitter || !pitcher) {
    clear();
    return null;
  }

  return {
    mode: obj.mode === "pitcher" ? "pitcher" : "hitter",
    drafts: { hitter, pitcher },
  };
}

function clear(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
