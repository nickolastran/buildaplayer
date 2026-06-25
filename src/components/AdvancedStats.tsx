"use client";

import { motion } from "framer-motion";
import { ANALYTICS, formatStat } from "@/lib/engine";
import type { PlayerType, RealPlayer } from "@/lib/engine";

interface AdvancedStatsProps {
  player: RealPlayer | undefined;
  mode: PlayerType;
}

/**
 * Advanced Statcast analytics for the focused (hovered or selected) player —
 * the real metrics behind the derived tool grades.
 *
 * The panel is a FIXED height (sized for the largest stat grid) and always
 * renders the grid scaffold, so hovering on and off players never resizes it.
 * A keyed crossfade on the values keeps scrubbing the list feeling live without
 * the layout flicker an empty/expanded toggle would cause.
 */
export function AdvancedStats({ player, mode }: AdvancedStatsProps) {
  const stats = ANALYTICS[mode];

  return (
    <div
      aria-live="polite"
      className="h-[136px] rounded-xl border border-diamond-700/70 bg-diamond-950/50 p-3"
    >
      <p className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">
        <span>Advanced Analytics</span>
        <span className="truncate pl-2 text-clay-500/80">
          {player ? player.name : "—"}
        </span>
      </p>

      <motion.dl
        key={player?.id ?? "none"}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15 }}
        className="grid grid-cols-3 gap-x-3 gap-y-2 sm:grid-cols-4"
      >
        {stats.map((s) => (
          <div key={s.key} className="flex flex-col">
            <dt className="text-[10px] uppercase tracking-wide text-slate-500">
              {s.label}
            </dt>
            <dd className="font-mono text-sm font-semibold tabular-nums text-slate-200">
              {player ? formatStat(player.advanced[s.key], s) : "—"}
            </dd>
          </div>
        ))}
      </motion.dl>
    </div>
  );
}
