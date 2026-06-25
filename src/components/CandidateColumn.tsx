"use client";

import { motion } from "framer-motion";
import type { AttributeMeta, AttributeSlot } from "@/lib/engine";
import { scaleTo99 } from "@/lib/engine";
import { PlayerFace } from "./PlayerFace";

interface CandidateColumnProps {
  meta: AttributeMeta;
  slot: AttributeSlot;
  season: number;
  /** Tentatively selected (awaiting confirm). */
  pendingId: string | null;
  /** Hovered/focused for analytics preview. */
  previewId: string | null;
  onPreview: (id: string | null) => void;
  onSelect: (id: string) => void;
}

function ratingColor(grade: number): string {
  if (grade >= 70) return "text-turf-400";
  if (grade >= 60) return "text-emerald-300";
  if (grade >= 50) return "text-amber-300";
  return "text-clay-400";
}

function statLine(p: { type: string; stats: Record<string, string | number> }): string {
  const s = p.stats;
  if (p.type === "hitter") {
    return `${s.avg ?? "—"} AVG · ${s.hr ?? 0} HR · ${s.sb ?? 0} SB`;
  }
  return `${s.era ?? "—"} ERA · ${s.whip ?? "—"} WHIP · ${s.so ?? 0} K`;
}

/**
 * Vertical list of the five candidates for the current attribute. Hovering or
 * focusing a row previews its analytics; clicking selects it as the *pending*
 * pick (not yet committed — the parent's Confirm button commits it). Animated
 * with framer-motion: the list staggers in on each attribute, rows lift on
 * hover, and the selected row's pointer animates between rows via layout.
 */
export function CandidateColumn({
  meta,
  slot,
  season,
  pendingId,
  previewId,
  onPreview,
  onSelect,
}: CandidateColumnProps) {
  return (
    <motion.div
      role="radiogroup"
      aria-label={`Choose the ${meta.label} player`}
      className="flex flex-col gap-2"
      initial="hidden"
      animate="show"
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.04 } },
      }}
    >
      {slot.candidates.map((p) => {
        const grade = p.grades[meta.key]!;
        const rating = scaleTo99(grade);
        const pending = p.id === pendingId;
        const confirmed = p.id === slot.chosenId;
        const previewing = p.id === previewId;
        return (
          <motion.button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={pending}
            tabIndex={pending ? 0 : -1}
            aria-label={`${p.name}, ${p.team} ${p.position}, ${meta.label} rating ${rating}${
              confirmed ? ", confirmed" : ""
            }`}
            onClick={() => onSelect(p.id)}
            onMouseEnter={() => onPreview(p.id)}
            onMouseLeave={() => onPreview(null)}
            onFocus={() => onPreview(p.id)}
            onBlur={() => onPreview(null)}
            variants={{
              hidden: { opacity: 0, x: -12 },
              show: { opacity: 1, x: 0 },
            }}
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.99 }}
            className={[
              "relative flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-400",
              pending
                ? "border-clay-500/80 bg-diamond-800"
                : previewing
                  ? "border-diamond-600 bg-diamond-800/60"
                  : "border-diamond-700/70 bg-diamond-900/60",
            ].join(" ")}
          >
            {/* animated selection pointer */}
            {pending ? (
              <motion.span
                layoutId="candidate-pointer"
                aria-hidden="true"
                className="absolute -left-1 top-1/2 h-8 w-1.5 -translate-y-1/2 rounded-full bg-clay-500"
                transition={{ type: "spring", stiffness: 500, damping: 32 }}
              />
            ) : null}

            <PlayerFace playerId={p.id} name={p.name} size={52} />

            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate font-semibold text-slate-100">
                {p.name}
                {confirmed ? (
                  <span className="rounded-full bg-turf-500/20 px-1.5 text-[9px] font-bold uppercase text-turf-400">
                    ✓
                  </span>
                ) : null}
              </p>
              <p className="truncate text-xs text-slate-400">
                {p.team} · {p.position} · {season}
              </p>
              <p className="truncate font-mono text-[11px] text-slate-500">
                {statLine(p)}
              </p>
            </div>

            <div className="flex flex-col items-center">
              <span
                className={`font-mono text-3xl font-extrabold leading-none tabular-nums ${ratingColor(
                  grade,
                )}`}
              >
                {rating}
              </span>
              <span className="text-[9px] uppercase tracking-wide text-slate-500">
                {meta.abbr}
              </span>
            </div>
          </motion.button>
        );
      })}
    </motion.div>
  );
}
