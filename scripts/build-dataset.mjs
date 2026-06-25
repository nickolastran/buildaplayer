// @ts-nocheck
/**
 * Build the 2025 real-player dataset for the Baseball Archetype Builder.
 *
 * Sources (all public):
 *   - MLB Stats API (statsapi.mlb.com) — qualified hitting & pitching stats.
 *   - Baseball Savant leaderboards (CSV) — Statcast: sprint speed, arm strength,
 *     Outs Above Average, expected stats (xwOBA/xSLG/xBA), and pitch velocity.
 *
 * Tool grades (20–80) are DERIVED, not official. Each underlying metric is
 * converted to a percentile across the qualified player pool, then mapped
 * linearly onto the 20–80 scouting scale (median -> 50). Players missing a
 * Statcast metric fall back to a neutral 50 for that tool. The exact formulae
 * live in deriveHitterGrades / derivePitcherGrades below so the dataset is
 * fully reproducible: `node scripts/build-dataset.mjs`.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const SEASON = 2025;
const OUT = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "data",
  "players-2025.json",
);

const FLOOR = 20;
const CEILING = 80;
const STEP = 5;

// ---------------------------------------------------------------------------
// Fetch helpers
// ---------------------------------------------------------------------------

async function getJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "bap-dataset/1.0" } });
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
  return res.json();
}

/** Minimal RFC-4180-ish CSV parser (handles quoted fields with commas). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (field !== "" || row.length) {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      }
      if (c === "\r" && text[i + 1] === "\n") i++;
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  // First row = header. Strip BOM.
  const header = rows[0].map((h) => h.replace(/^﻿/, "").trim());
  return rows.slice(1).map((r) => {
    const o = {};
    header.forEach((h, idx) => (o[h] = r[idx]));
    return o;
  });
}

async function getCsv(url) {
  const res = await fetch(url, { headers: { "User-Agent": "bap-dataset/1.0" } });
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
  return parseCsv(await res.text());
}

/** Index a Savant CSV by numeric player id under the given column. */
function indexById(rows, idCol) {
  const map = new Map();
  for (const r of rows) {
    const id = Number(r[idCol]);
    if (Number.isFinite(id)) map.set(id, r);
  }
  return map;
}

const num = (v) => {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return Number.isFinite(n) ? n : undefined;
};

// ---------------------------------------------------------------------------
// Grade math: percentile -> 20–80 scale
// ---------------------------------------------------------------------------

/** Build a percentile lookup over the defined values of one metric. */
function percentileScale(values) {
  const sorted = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  return (v) => {
    if (!Number.isFinite(v) || sorted.length === 0) return 0.5;
    // fraction of the pool this value meets or beats
    let lo = 0;
    let hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid] <= v) lo = mid + 1;
      else hi = mid;
    }
    return sorted.length === 1 ? 0.5 : (lo - 1) / (sorted.length - 1);
  };
}

/** Map a percentile [0,1] to a 20–80 grade rounded to the step. */
function pctToGrade(p) {
  const raw = FLOOR + p * (CEILING - FLOOR);
  const stepped = Math.round(raw / STEP) * STEP;
  return Math.max(FLOOR, Math.min(CEILING, stepped));
}

/**
 * Compute a grade for one attribute across a record set.
 * `extract(rec) -> number|undefined`; `invert` flips so lower raw = higher grade.
 * Missing values map to a neutral 50.
 */
function gradeAttribute(records, extract, { invert = false } = {}) {
  const values = records.map(extract);
  const scale = percentileScale(values);
  return records.map((rec, i) => {
    const v = values[i];
    if (!Number.isFinite(v)) return 50;
    const p = scale(v);
    return pctToGrade(invert ? 1 - p : p);
  });
}

// ---------------------------------------------------------------------------
// Derivations
// ---------------------------------------------------------------------------

function deriveHitterGrades(hitters, savant) {
  const { sprint, arm, oaa, xbat } = savant;
  const recs = hitters.map((h) => {
    const s = h.stat;
    const id = h.player.id;
    const pa = num(s.plateAppearances) || 1;
    const ab = num(s.atBats) || 1;
    const x = xbat.get(id);
    return {
      id,
      // Power: expected SLG (Statcast) blended with ISO and HR rate.
      estSlg: x ? num(x.est_slg) : undefined,
      iso: (num(s.slg) ?? 0) - (num(s.avg) ?? 0),
      hrRate: (num(s.homeRuns) ?? 0) / pa,
      // Contact: expected BA blended with strikeout avoidance.
      estBa: x ? num(x.est_ba) : undefined,
      kRate: (num(s.strikeOuts) ?? 0) / pa,
      avg: num(s.avg),
      // Speed: Statcast sprint speed, fallback SB+3B rate.
      sprint: sprint.has(id) ? num(sprint.get(id).sprint_speed) : undefined,
      speedProxy:
        ((num(s.stolenBases) ?? 0) + (num(s.triples) ?? 0) * 1.5) / (ab / 100),
      // Fielding: Outs Above Average.
      oaa: oaa.has(id) ? num(oaa.get(id).outs_above_average) : undefined,
      // Arm: Statcast max arm strength.
      arm: arm.has(id) ? num(arm.get(id).max_arm_strength) : undefined,
      // Discipline: walk rate.
      bbRate: (num(s.baseOnBalls) ?? 0) / pa,
    };
  });

  const power = blend([
    gradeAttribute(recs, (r) => r.estSlg),
    gradeAttribute(recs, (r) => r.iso),
    gradeAttribute(recs, (r) => r.hrRate),
  ], [0.5, 0.3, 0.2]);
  const contact = blend([
    gradeAttribute(recs, (r) => r.estBa),
    gradeAttribute(recs, (r) => r.avg),
    gradeAttribute(recs, (r) => r.kRate, { invert: true }),
  ], [0.4, 0.3, 0.3]);
  const speed = blend([
    gradeAttribute(recs, (r) => r.sprint),
    gradeAttribute(recs, (r) => r.speedProxy),
  ], [0.8, 0.2]);
  const fielding = gradeAttribute(recs, (r) => r.oaa);
  const armG = gradeAttribute(recs, (r) => r.arm);
  const discipline = gradeAttribute(recs, (r) => r.bbRate);

  return recs.map((r, i) => ({
    contact: contact[i],
    power: power[i],
    speed: speed[i],
    fielding: fielding[i],
    arm: armG[i],
    discipline: discipline[i],
  }));
}

function derivePitcherGrades(pitchers, savant) {
  const { velo, xpit } = savant;
  const recs = pitchers.map((p) => {
    const s = p.stat;
    const id = p.player.id;
    const v = velo.get(id);
    const x = xpit.get(id);
    const fastball =
      v &&
      [num(v.ff_avg_speed), num(v.si_avg_speed), num(v.fc_avg_speed)].filter(
        Number.isFinite,
      );
    return {
      id,
      // Velocity: fastest of the player's fastball types.
      velo: fastball && fastball.length ? Math.max(...fastball) : undefined,
      // Movement / "stuff": suppressed expected wOBA (lower = nastier).
      estWoba: x ? num(x.est_woba) : undefined,
      whip: num(s.whip),
      // Control: walks per 9 (lower better) + strike %.
      bb9: num(s.walksPer9Inn),
      strikePct: num(s.strikePercentage),
      // Stamina: innings per appearance + total innings, starter-leaning.
      ipPerApp: (num(s.inningsPitched) ?? 0) / (num(s.gamesPitched) || 1),
      ip: num(s.inningsPitched),
      // Deception: strikeouts per 9 (swing-and-miss).
      k9: num(s.strikeoutsPer9Inn),
      // Groundball: ground-out to air-out ratio.
      gb: num(s.groundOutsToAirouts),
    };
  });

  const velocity = gradeAttribute(recs, (r) => r.velo);
  const movement = blend([
    gradeAttribute(recs, (r) => r.estWoba, { invert: true }),
    gradeAttribute(recs, (r) => r.whip, { invert: true }),
  ], [0.7, 0.3]);
  const control = blend([
    gradeAttribute(recs, (r) => r.bb9, { invert: true }),
    gradeAttribute(recs, (r) => r.strikePct),
  ], [0.7, 0.3]);
  const stamina = blend([
    gradeAttribute(recs, (r) => r.ipPerApp),
    gradeAttribute(recs, (r) => r.ip),
  ], [0.6, 0.4]);
  const deception = gradeAttribute(recs, (r) => r.k9);
  const groundball = gradeAttribute(recs, (r) => r.gb);

  return recs.map((r, i) => ({
    velocity: velocity[i],
    movement: movement[i],
    control: control[i],
    stamina: stamina[i],
    deception: deception[i],
    groundball: groundball[i],
  }));
}

/** Weighted blend of several already-graded arrays, re-rounded to the step. */
function blend(gradeArrays, weights) {
  const n = gradeArrays[0].length;
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    let wsum = 0;
    gradeArrays.forEach((arr, j) => {
      sum += arr[i] * weights[j];
      wsum += weights[j];
    });
    const raw = sum / wsum;
    out[i] = Math.max(FLOOR, Math.min(CEILING, Math.round(raw / STEP) * STEP));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  console.log("Fetching MLB Stats API (qualified 2025)…");
  const [hitJson, pitJson] = await Promise.all([
    getJson(
      `https://statsapi.mlb.com/api/v1/stats?stats=season&group=hitting&season=${SEASON}&sportId=1&playerPool=qualified&limit=500`,
    ),
    getJson(
      `https://statsapi.mlb.com/api/v1/stats?stats=season&group=pitching&season=${SEASON}&sportId=1&playerPool=qualified&limit=500`,
    ),
  ]);
  const hitters = hitJson.stats[0].splits;
  const pitchers = pitJson.stats[0].splits;
  console.log(`  hitters=${hitters.length} pitchers=${pitchers.length}`);

  console.log("Fetching Baseball Savant Statcast leaderboards…");
  const [sprintRows, armRows, oaaRows, xbatRows, xpitRows, veloRows] =
    await Promise.all([
      getCsv(
        `https://baseballsavant.mlb.com/leaderboard/sprint_speed?year=${SEASON}&position=&team=&min=10&csv=true`,
      ),
      getCsv(
        `https://baseballsavant.mlb.com/leaderboard/arm-strength?type=player&year=${SEASON}&csv=true`,
      ),
      getCsv(
        `https://baseballsavant.mlb.com/leaderboard/outs_above_average?type=Fielder&year=${SEASON}&min=q&csv=true`,
      ),
      getCsv(
        `https://baseballsavant.mlb.com/leaderboard/expected_statistics?type=batter&year=${SEASON}&position=&team=&min=q&csv=true`,
      ),
      getCsv(
        `https://baseballsavant.mlb.com/leaderboard/expected_statistics?type=pitcher&year=${SEASON}&position=&team=&min=q&csv=true`,
      ),
      getCsv(
        `https://baseballsavant.mlb.com/leaderboard/pitch-arsenals?year=${SEASON}&min=100&type=avg_speed&csv=true`,
      ),
    ]);

  const savantHit = {
    sprint: indexById(sprintRows, "player_id"),
    arm: indexById(armRows, "player_id"),
    oaa: indexById(oaaRows, "player_id"),
    xbat: indexById(xbatRows, "player_id"),
  };
  const savantPit = {
    velo: indexById(veloRows, "pitcher"),
    xpit: indexById(xpitRows, "player_id"),
  };
  console.log(
    `  sprint=${savantHit.sprint.size} arm=${savantHit.arm.size} oaa=${savantHit.oaa.size} xbat=${savantHit.xbat.size} velo=${savantPit.velo.size} xpit=${savantPit.xpit.size}`,
  );

  const hitGrades = deriveHitterGrades(hitters, savantHit);
  const pitGrades = derivePitcherGrades(pitchers, savantPit);

  const hitterOut = hitters.map((h, i) => ({
    id: String(h.player.id),
    name: h.player.fullName,
    team: h.team?.name ?? "",
    position: h.position?.abbreviation ?? "",
    type: "hitter",
    grades: hitGrades[i],
    stats: {
      avg: h.stat.avg,
      hr: h.stat.homeRuns,
      rbi: h.stat.rbi,
      sb: h.stat.stolenBases,
      ops: h.stat.ops,
    },
  }));

  const pitcherOut = pitchers.map((p, i) => ({
    id: String(p.player.id),
    name: p.player.fullName,
    team: p.team?.name ?? "",
    position: (num(p.stat.gamesStarted) ?? 0) > 0 ? "SP" : "RP",
    type: "pitcher",
    grades: pitGrades[i],
    stats: {
      era: p.stat.era,
      whip: p.stat.whip,
      so: p.stat.strikeOuts,
      ip: p.stat.inningsPitched,
      saves: p.stat.saves,
    },
  }));

  const dataset = {
    season: SEASON,
    generatedAt: new Date().toISOString(),
    source:
      "MLB Stats API + Baseball Savant (Statcast). Tool grades are derived via percentile mapping; see scripts/build-dataset.mjs.",
    hitters: hitterOut,
    pitchers: pitcherOut,
  };

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(dataset, null, 2));
  console.log(
    `Wrote ${hitterOut.length} hitters + ${pitcherOut.length} pitchers -> ${OUT}`,
  );

  // Spot-check a few marquee players so a bad join is obvious.
  for (const name of ["Aaron Judge", "Bobby Witt Jr.", "Paul Skenes"]) {
    const p =
      hitterOut.find((x) => x.name === name) ||
      pitcherOut.find((x) => x.name === name);
    if (p) console.log("  spot:", name, JSON.stringify(p.grades));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
