/**
 * Seedable PRNG. We inject an {@link Rng} into the shuffle so that, given a
 * seed, a roll is fully deterministic and therefore unit-testable. Production
 * code seeds from `Date.now()` / `Math.random()`; tests pass a fixed seed.
 */
import type { Rng } from "./types";

/**
 * mulberry32 — a tiny, fast, well-distributed 32-bit PRNG. Returns a function
 * producing floats in [0, 1).
 */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generate a fresh non-deterministic seed for a user-initiated roll. */
export function randomSeed(): number {
  return (Math.random() * 0xffffffff) >>> 0;
}
