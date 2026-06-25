"use client";

import { attributesFor, scaleTo99 } from "@/lib/engine";
import type { CustomBuild, PlayerType } from "@/lib/engine";

interface BodyDiagramProps {
  mode: PlayerType;
  build: CustomBuild;
  currentKey: string;
  onJump: (index: number) => void;
}

/** Body-part subtitle per attribute, echoing the reference's node labels. */
const BODY_PART: Record<PlayerType, Record<string, string>> = {
  hitter: {
    contact: "Eyes",
    power: "Core",
    speed: "Legs",
    fielding: "Glove",
    arm: "Shoulder",
    discipline: "Head",
  },
  pitcher: {
    velocity: "Bicep",
    movement: "Wrist",
    control: "Shoulder",
    stamina: "Legs",
    deception: "Hand",
    groundball: "Release",
  },
};

/** Node box positions + the figure anchor each connects to (viewBox 560×430). */
const LAYOUT = [
  { side: "left", x: 6, y: 30, anchor: [220, 150] },
  { side: "left", x: 6, y: 185, anchor: [254, 185] },
  { side: "left", x: 6, y: 340, anchor: [258, 300] },
  { side: "right", x: 424, y: 30, anchor: [300, 70] },
  { side: "right", x: 424, y: 185, anchor: [322, 190] },
  { side: "right", x: 424, y: 340, anchor: [300, 305] },
] as const;

const NODE_W = 130;
const NODE_H = 46;

function ratingHex(grade: number): string {
  if (grade >= 70) return "#4ade80";
  if (grade >= 60) return "#6ee7b7";
  if (grade >= 50) return "#fcd34d";
  return "#fb923c";
}

/**
 * The "tool graph": a stylized player silhouette with one labeled node per
 * attribute, each wired to a body part. Drafted tools show their 0–99 rating
 * and a lit connector; undrafted tools read "—". The current attribute's node
 * is highlighted, and clicking any node jumps the draft to it.
 */
export function BodyDiagram({
  mode,
  build,
  currentKey,
  onJump,
}: BodyDiagramProps) {
  const metas = attributesFor(mode);
  const parts = BODY_PART[mode];

  return (
    <svg
      viewBox="0 0 560 430"
      className="h-auto w-full"
      role="img"
      aria-label="Player tool graph"
    >
      {/* faint home-plate frame, like the reference */}
      <rect
        x="80"
        y="20"
        width="400"
        height="390"
        rx="12"
        fill="rgba(15,22,38,0.5)"
        stroke="rgba(148,163,184,0.12)"
      />

      {/* stylized athlete silhouette */}
      <g fill="#243045" stroke="rgba(148,163,184,0.18)" strokeWidth="1.5" strokeLinejoin="round">
        <circle cx="282" cy="66" r="26" />
        <path d="M252,98 Q282,88 312,98 L316,212 Q282,228 248,212 Z" />
        {/* raised lead arm */}
        <path d="M256,106 L206,150 L220,164 L270,124 Z" />
        {/* trail arm */}
        <path d="M308,106 L332,212 L316,216 L292,120 Z" />
        {/* legs */}
        <path d="M250,212 L242,338 L262,338 L272,214 Z" />
        <path d="M312,212 L320,338 L300,338 L290,214 Z" />
        <ellipse cx="252" cy="344" rx="16" ry="7" />
        <ellipse cx="310" cy="344" rx="16" ry="7" />
      </g>

      {metas.map((meta, i) => {
        const cfg = LAYOUT[i]!;
        const pick = build.picks[meta.key];
        const active = meta.key === currentKey;
        const cx = cfg.side === "left" ? cfg.x + NODE_W : cfg.x;
        const cy = cfg.y + NODE_H / 2;
        const [ax, ay] = cfg.anchor;
        const lit = Boolean(pick);
        return (
          <g
            key={meta.key}
            role="button"
            tabIndex={0}
            aria-label={`${meta.label}${
              pick ? `, rating ${pick.rating}` : ", not drafted"
            }${active ? " (current)" : ""}`}
            onClick={() => onJump(i)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onJump(i);
              }
            }}
            className="cursor-pointer focus:outline-none"
          >
            {/* connector */}
            <line
              x1={cx}
              y1={cy}
              x2={ax}
              y2={ay}
              stroke={lit ? ratingHex(pick!.grade) : "rgba(148,163,184,0.25)"}
              strokeWidth={lit ? 1.5 : 1}
            />
            <circle cx={ax} cy={ay} r="3.5" fill={lit ? ratingHex(pick!.grade) : "#475569"} />

            {/* node box */}
            <rect
              x={cfg.x}
              y={cfg.y}
              width={NODE_W}
              height={NODE_H}
              rx="6"
              fill="#0f1626"
              stroke={active ? "#f97316" : lit ? "rgba(74,222,128,0.5)" : "rgba(148,163,184,0.25)"}
              strokeWidth={active ? 2 : 1}
            />
            <text x={cfg.x + 10} y={cfg.y + 19} fill="#e2e8f0" fontSize="11" fontWeight="700">
              {meta.label.toUpperCase()}
            </text>
            <text x={cfg.x + 10} y={cfg.y + 35} fill="#64748b" fontSize="9">
              {parts[meta.key] ?? meta.abbr}
            </text>
            <text
              x={cfg.x + NODE_W - 12}
              y={cfg.y + 30}
              textAnchor="end"
              fontFamily="ui-monospace, monospace"
              fontSize="20"
              fontWeight="800"
              fill={lit ? ratingHex(pick!.grade) : "#475569"}
            >
              {pick ? scaleTo99(pick.grade) : "—"}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
