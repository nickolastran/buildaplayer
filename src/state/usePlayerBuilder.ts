"use client";

/**
 * The builder hook: wraps the pure reducer and owns everything impure —
 * generating reroll/reset seeds and persisting to localStorage. Components
 * consume this and never touch randomness or storage directly.
 */
import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import { getDataset, randomSeed } from "@/lib/engine";
import type { CustomBuild, PlayerType } from "@/lib/engine";
import {
  activeBuild as selectActiveBuild,
  builderReducer,
  createInitialState,
  type BuilderState,
} from "./builderReducer";
import { loadState, saveState } from "./storage";

export interface PlayerBuilder {
  state: BuilderState;
  build: CustomBuild;
  season: number;
  hydrated: boolean;
  setMode: (mode: PlayerType) => void;
  choose: (attrKey: string, playerId: string) => void;
  reroll: (attrKey: string) => void;
  reset: () => void;
}

export function usePlayerBuilder(): PlayerBuilder {
  const [state, dispatch] = useReducer(
    builderReducer,
    undefined,
    createInitialState,
  );
  const hydratedRef = useRef(false);

  useEffect(() => {
    const stored = loadState();
    if (stored) dispatch({ type: "HYDRATE", state: stored });
    hydratedRef.current = true;
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    const id = window.setTimeout(() => saveState(state), 250);
    return () => window.clearTimeout(id);
  }, [state]);

  const setMode = useCallback(
    (mode: PlayerType) => dispatch({ type: "SET_MODE", mode }),
    [],
  );
  const choose = useCallback(
    (attrKey: string, playerId: string) =>
      dispatch({ type: "CHOOSE", attrKey, playerId }),
    [],
  );
  // Seed generation is the impure bit; the reducer stays deterministic.
  const reroll = useCallback(
    (attrKey: string) =>
      dispatch({ type: "REROLL", attrKey, seed: randomSeed() }),
    [],
  );
  const reset = useCallback(
    () => dispatch({ type: "RESET", seed: randomSeed() }),
    [],
  );

  const build = useMemo(() => selectActiveBuild(state), [state]);

  return {
    state,
    build,
    season: getDataset().season,
    hydrated: hydratedRef.current,
    setMode,
    choose,
    reroll,
    reset,
  };
}
