"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ANALYTICS, formatStat } from "@/lib/engine";
import type { PlayerType, RealPlayer } from "@/lib/engine";

interface AdvancedStatsProps {
  player: RealPlayer | undefined;
  mode: PlayerType;
}

/**
 * Advanced Statcast analytics for the focused (hovered or selected) player —
 * the real metrics behind the derived tool grades. Animates between players so
 * scrubbing the list feels live.
 */
export function AdvancedStats({ player, mode }: AdvancedStatsProps) {
  const stats = ANALYTICS[mode];

  return (
    <div
      aria-live="polite"
      className="rounded-xl border border-diamond-700/70 bg-diamond-950/50 p-3"
    >
      <p className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">
        <span>Advanced Analytics</span>
        <span className="text-clay-500/80">{player ? player.name : ""}</span>
      </p>

      <AnimatePresence mode="wait">
        <motion.dl
          key={player?.id ?? "none"}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
          className="grid grid-cols-3 gap-x-3 gap-y-2 sm:grid-cols-4"
        >
          {player
            ? stats.map((s) => (
                <div key={s.key} className="flex flex-col">
                  <dt className="text-[10px] uppercase tracking-wide text-slate-500">
                    {s.label}
                  </dt>
                  <dd className="font-mono text-sm font-semibold tabular-nums text-slate-200">
                    {formatStat(player.advanced[s.key], s)}
                  </dd>
                </div>
              ))
            : null}
        </motion.dl>
      </AnimatePresence>

      {!player ? (
        <p className="text-xs text-slate-500">
          Hover or select a player to see their 2025 analytics.
        </p>
      ) : null}
    </div>
  );
}
