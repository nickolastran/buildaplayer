# Build-A-Player · 2025 (Draft Mode)

A high-performance, full-stack **Baseball Archetype / Build-A-Player** app (à la
PitchingLab / Build-A-Player). Draft a custom player **one tool at a time** from
real **2025 MLB players**, whose 20–80 scouting grades are *derived from actual
Statcast performance* and scaled to a 0–99 video-game rating. Forge your Overall
(OVR) by choosing the best tool from each set of candidates.

> Tool grades are **estimates derived from public 2025 data**, not official
> scouting reports. Headshots © MLB Advanced Media. Not affiliated with MLB.

---

## How it works

- Toggle **Hitter / Pitcher**.
- For each attribute (Contact, Power, …) you get **five real players** in a
  vertical list, in shuffled order.
- **Hover/focus** a player to preview their **advanced analytics**; **click** to
  tentatively select; press **Confirm** to lock the tool in. Drafting advances
  one tool at a time.
- Each attribute has a **one-time Shuffle** to redraw its five candidates.
- The **body "tool graph"** fills in as you draft; the **OVERALL** rating reveals
  once every tool is set.

### Tools

| Hitter | Pitcher |
| --- | --- |
| Contact, Power, Speed, Fielding, Arm, Discipline | Velocity, Movement, Control, Stamina, Deception, Groundball |

---

## Where the data comes from

`scripts/build-dataset.mjs` is a reproducible pipeline that fetches **real 2025
data** and bundles it as a static JSON dataset (`src/data/players-2025.json`):

- **MLB Stats API** (`statsapi.mlb.com`) — qualified hitting & pitching stats.
- **Baseball Savant** (Statcast leaderboards, CSV) — sprint speed, arm strength,
  Outs Above Average, expected stats (xwOBA / xSLG / xBA / xERA), and pitch
  velocity.

Each underlying metric is converted to a **percentile across the qualified
pool**, then mapped linearly onto the **20–80** scouting scale (median → 50).
Players missing a Statcast metric fall back to a neutral 50 for that tool. The
exact formulae live in the pipeline; spot-checks land where you'd expect
(Judge: Power 80 / Discipline 80; Witt Jr.: Speed 80 / Fielding 80; Skenes:
Velocity 80 / Movement 80).

The same fetch also emits the **advanced analytics** shown under each player
(xwOBA, xSLG, sprint speed, arm, OAA, BB%, K% for hitters; fastball velocity,
xwOBA-against, xERA, K/9, BB/9, GB/AO for pitchers).

Regenerate the dataset (requires network access):

```bash
node scripts/build-dataset.mjs
```

---

## Architecture

Clean separation between a **pure Player Engine** (no React/DOM) and the **UI**.

```
src/
  lib/engine/          The Player Engine (pure, unit-tested)
    types.ts             Domain types; branded ScoutingGrade
    constants.ts         20–80 scale, attribute metadata, OVR weights
    grade.ts             clamp / quantize / makeGrade / isValidGrade
    dataset.ts           loads + re-validates players-2025.json
    draft.ts             roll candidate slots, assemble a build
    overall.ts           OVR (20–80) + scaleTo99 video-game rating
    analytics.ts         advanced-stat display config + formatting
    rng.ts               seedable mulberry32 (deterministic rolls)
    headshot.ts          MLB headshot URL by player id
  state/               useReducer state (pure reducer + side-effect hook)
    builderReducer.ts    deterministic transitions (seed passed in)
    usePlayerBuilder.ts  seeds, localStorage, derived build
    storage.ts           defensive localStorage (stores ids, re-resolves)
  components/          Presentational React (framer-motion)
    BuilderDashboard, ModeToggle, CandidateColumn, AdvancedStats,
    BuildProgress, BodyDiagram, PlayerFace
  data/players-2025.json   bundled, season-stamped dataset
scripts/build-dataset.mjs  the data pipeline
test/                  Vitest + React Testing Library
```

### Design notes

- **Determinism:** all randomness flows through a seedable `mulberry32` RNG. The
  reducer is pure — the hook generates a seed and passes it *into* the action,
  so a given seed reproduces a roll (and SSR matches the client).
- **Immutability:** the reducer never mutates; every transition returns fresh
  state. Independent drafts per player type mean switching modes loses nothing.
- **Defensive coding:** `ScoutingGrade` is a branded type; every grade — even
  from the bundled JSON or localStorage — is re-coerced through `makeGrade`.
  Persistence stores only player ids and re-resolves them against the dataset,
  discarding anything stale rather than crashing.
- **Accessibility:** mode toggle and candidate list are labeled radiogroups with
  roving focus and arrow-key support; the OVERALL and analytics regions have
  live/`aria-label` summaries; the shuffle button announces its remaining use.
- **No layout shift:** fixed-size faces/containers and `tabular-nums`; motion is
  limited to transform/opacity.

---

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm test` | Run the Vitest suite |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `node scripts/build-dataset.mjs` | Rebuild the 2025 dataset from live sources |

## Tech stack

Next.js (App Router) · React 19 · TypeScript (strict) · Tailwind CSS ·
framer-motion · Vitest + React Testing Library.
