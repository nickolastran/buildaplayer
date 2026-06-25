import { describe, expect, it } from "vitest";
import {
  activeBuild,
  builderReducer,
  createInitialState,
} from "@/state/builderReducer";
import { attributeKeysFor } from "@/lib/engine";

describe("builderReducer", () => {
  it("creates a valid initial state with undrafted slots in both modes", () => {
    const s = createInitialState();
    expect(s.mode).toBe("hitter");
    for (const key of attributeKeysFor("hitter")) {
      const slot = s.drafts.hitter.slots[key]!;
      expect(slot.candidates.length).toBe(5);
      expect(slot.chosenId).toBe(""); // nothing drafted yet
    }
    for (const key of attributeKeysFor("pitcher")) {
      expect(s.drafts.pitcher.slots[key]!.candidates.length).toBe(5);
    }
  });

  it("the initial build is empty and incomplete (OVERALL pending)", () => {
    const build = activeBuild(createInitialState());
    expect(Object.keys(build.picks)).toHaveLength(0);
    expect(build.complete).toBe(false);
    expect(build.slotsLeft).toBe(attributeKeysFor("hitter").length);
  });

  it("SET_MODE switches mode and preserves both drafts (no data loss)", () => {
    const s0 = createInitialState();
    const s1 = builderReducer(s0, { type: "SET_MODE", mode: "pitcher" });
    expect(s1.mode).toBe("pitcher");
    expect(s1.drafts.hitter).toBe(s0.drafts.hitter);
    expect(s1.drafts.pitcher).toBe(s0.drafts.pitcher);
  });

  it("does not mutate previous state (immutability)", () => {
    const s0 = createInitialState();
    const before = JSON.stringify(s0);
    const key = attributeKeysFor("hitter")[0]!;
    const cand = s0.drafts.hitter.slots[key]!.candidates[1]!;
    builderReducer(s0, { type: "CHOOSE", attrKey: key, playerId: cand.id });
    expect(JSON.stringify(s0)).toBe(before);
  });

  it("CHOOSE drafts an in-slot candidate and updates the build", () => {
    const s0 = createInitialState();
    const key = attributeKeysFor("hitter")[0]!;
    const cand = s0.drafts.hitter.slots[key]!.candidates[2]!;
    const s1 = builderReducer(s0, {
      type: "CHOOSE",
      attrKey: key,
      playerId: cand.id,
    });
    expect(s1.drafts.hitter.slots[key]!.chosenId).toBe(cand.id);
    expect(activeBuild(s1).picks[key]!.playerId).toBe(cand.id);
    expect(activeBuild(s1).slotsLeft).toBe(
      attributeKeysFor("hitter").length - 1,
    );
  });

  it("CHOOSE ignores a candidate not in the slot (no-op)", () => {
    const s0 = createInitialState();
    const key = attributeKeysFor("hitter")[0]!;
    const s1 = builderReducer(s0, {
      type: "CHOOSE",
      attrKey: key,
      playerId: "not-a-candidate",
    });
    expect(s1).toBe(s0);
  });

  it("REROLL replaces a slot's candidates and marks it used", () => {
    const s0 = createInitialState();
    const key = attributeKeysFor("hitter")[0]!;
    const before = s0.drafts.hitter.slots[key]!.candidates.map((p) => p.id);
    const s1 = builderReducer(s0, { type: "REROLL", attrKey: key, seed: 999 });
    expect(s1.drafts.hitter.slots[key]!.rerolled).toBe(true);
    const after = s1.drafts.hitter.slots[key]!.candidates.map((p) => p.id);
    expect(after).not.toEqual(before);
  });

  it("REROLL is allowed only once per attribute", () => {
    const s0 = createInitialState();
    const key = attributeKeysFor("hitter")[0]!;
    const s1 = builderReducer(s0, { type: "REROLL", attrKey: key, seed: 1 });
    const s2 = builderReducer(s1, { type: "REROLL", attrKey: key, seed: 2 });
    expect(s2).toBe(s1); // second reroll is a no-op
  });

  it("RESET regenerates undrafted slots for the active mode", () => {
    let s = createInitialState();
    const key = attributeKeysFor("hitter")[0]!;
    const cand = s.drafts.hitter.slots[key]!.candidates[0]!;
    s = builderReducer(s, { type: "CHOOSE", attrKey: key, playerId: cand.id });
    s = builderReducer(s, { type: "REROLL", attrKey: key, seed: 5 });
    s = builderReducer(s, { type: "RESET", seed: 123 });
    expect(s.drafts.hitter.slots[key]!.rerolled).toBe(false);
    expect(s.drafts.hitter.slots[key]!.chosenId).toBe("");
  });
});
