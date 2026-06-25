/**
 * Pure reducer for the per-attribute Build-A-Player draft. No side effects, no
 * randomness, no I/O — every transition is a deterministic function of
 * (state, action). Reroll/reset seeds and persistence live in the hook.
 *
 * State holds an independent draft (one slot per attribute) per player type, so
 * toggling Hitter/Pitcher never loses the other build. Slots start undrafted.
 */
import {
  CANDIDATE_COUNT,
  buildFromSlots,
  createSlots,
  mulberry32,
  playersFor,
  rollSlot,
} from "@/lib/engine";
import type { AttributeSlot, CustomBuild, PlayerType } from "@/lib/engine";

interface DraftState {
  slots: Record<string, AttributeSlot>;
}

export interface BuilderState {
  mode: PlayerType;
  drafts: Record<PlayerType, DraftState>;
}

export type BuilderAction =
  | { type: "SET_MODE"; mode: PlayerType }
  | { type: "CHOOSE"; attrKey: string; playerId: string }
  | { type: "REROLL"; attrKey: string; seed: number }
  | { type: "RESET"; seed: number }
  | { type: "HYDRATE"; state: BuilderState };

/** Fixed seed for the first build → deterministic SSR/initial render. */
const INITIAL_SEED = 20250401;

function freshDraft(type: PlayerType, seed: number): DraftState {
  return {
    slots: createSlots(playersFor(type), type, CANDIDATE_COUNT, seed, mulberry32),
  };
}

export function createInitialState(): BuilderState {
  return {
    mode: "hitter",
    drafts: {
      hitter: freshDraft("hitter", INITIAL_SEED),
      pitcher: freshDraft("pitcher", INITIAL_SEED + 7919),
    },
  };
}

/** The assembled custom build for the active mode (derived, not stored). */
export function activeBuild(state: BuilderState): CustomBuild {
  return buildFromSlots(state.drafts[state.mode].slots, state.mode);
}

function setDraft(
  state: BuilderState,
  mode: PlayerType,
  draft: DraftState,
): BuilderState {
  return { ...state, drafts: { ...state.drafts, [mode]: draft } };
}

export function builderReducer(
  state: BuilderState,
  action: BuilderAction,
): BuilderState {
  switch (action.type) {
    case "SET_MODE": {
      if (action.mode === state.mode) return state;
      return { ...state, mode: action.mode };
    }

    case "CHOOSE": {
      const draft = state.drafts[state.mode];
      const slot = draft.slots[action.attrKey];
      // Only accept ids that are among this attribute's candidates.
      if (!slot || !slot.candidates.some((p) => p.id === action.playerId)) {
        return state;
      }
      const slots = {
        ...draft.slots,
        [action.attrKey]: { ...slot, chosenId: action.playerId },
      };
      return setDraft(state, state.mode, { slots });
    }

    case "REROLL": {
      const type = state.mode;
      const draft = state.drafts[type];
      const slot = draft.slots[action.attrKey];
      // Enforce the one-time shuffle per attribute.
      if (!slot || slot.rerolled) return state;
      const next = rollSlot(
        playersFor(type),
        action.attrKey,
        CANDIDATE_COUNT,
        mulberry32(action.seed),
        true,
      );
      const slots = { ...draft.slots, [action.attrKey]: next };
      return setDraft(state, type, { slots });
    }

    case "RESET": {
      // Fresh, undrafted build for the active mode (rerolls restored).
      const type = state.mode;
      return setDraft(state, type, freshDraft(type, action.seed));
    }

    case "HYDRATE":
      return action.state;

    default:
      return assertNever(action);
  }
}

function assertNever(action: never): never {
  throw new Error(`Unhandled builder action: ${JSON.stringify(action)}`);
}
