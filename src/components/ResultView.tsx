"use client";

import { motion } from "framer-motion";
import {
  attributesFor,
  findComparables,
  gradeLabel,
  scaleTo99,
} from "@/lib/engine";
import type { CustomBuild, PlayerType } from "@/lib/engine";
import { BodyDiagram } from "./BodyDiagram";
import { PlayerFace } from "./PlayerFace";

interface ResultViewProps {
  mode: PlayerType;
  build: CustomBuild;
  onNewBuild: () => void;
}

/**
 * The final-result tab, shown once every tool is drafted. Headlines the OVERALL
 * rating, shows the tool graph and the per-tool donor breakdown, and lists the
 * five real 2025 players whose profile most resembles the build ("plays like"),
 * computed from the choices the user made.
 */
export function ResultView({ mode, build, onNewBuild }: ResultViewProps) {
  const metas = attributesFor(mode);
  const comps = findComparables(build.grades, mode, 5);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="grid grid-cols-1 gap-6 lg:grid-cols-2"
    >
      {/* Final card: OVR + tool graph + breakdown */}
      <section className="rounded-2xl border border-clay-500/40 bg-diamond-900/40 p-4">
        <div className="mb-3 flex items-center gap-4">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 16 }}
            className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full border-2 border-clay-500 bg-clay-500/10"
          >
            <span className="font-mono text-3xl font-extrabold leading-none tabular-nums text-clay-300">
              {build.rating}
            </span>
            <span className="text-[9px] uppercase tracking-wide text-slate-500">
              OVR / 99
            </span>
          </motion.div>
          <div>
            <h2 className="text-xl font-black uppercase tracking-wide text-slate-50">
              Your {mode}
            </h2>
            <p className="text-sm text-slate-300">
              {gradeLabel(build.overall)} ·{" "}
              <span className="font-mono">{build.overall.toFixed(1)}</span> on
              the 20–80 scale
            </p>
          </div>
        </div>

        <BodyDiagram mode={mode} build={build} currentKey="" onJump={() => {}} />

        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          {metas.map((m) => {
            const pick = build.picks[m.key];
            return (
              <li key={m.key} className="flex items-center justify-between gap-2">
                <span className="text-slate-400">{m.label}</span>
                <span className="truncate text-right">
                  <span className="font-mono font-bold text-turf-400">
                    {pick ? scaleTo99(pick.grade) : "—"}
                  </span>{" "}
                  <span className="text-slate-500">
                    {pick ? lastName(pick.playerName) : ""}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Plays-like comparisons */}
      <section className="rounded-2xl border border-diamond-700/70 bg-diamond-900/40 p-4">
        <h2 className="mb-1 text-sm font-bold uppercase tracking-[0.2em] text-slate-300">
          Plays Like
        </h2>
        <p className="mb-3 text-xs text-slate-500">
          The five most similar real {mode}s to the player you built.
        </p>
        <motion.ol
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}
          className="space-y-2"
        >
          {comps.map((c, i) => (
            <motion.li
              key={c.player.id}
              variants={{
                hidden: { opacity: 0, x: 12 },
                show: { opacity: 1, x: 0 },
              }}
              className="flex items-center gap-3 rounded-xl border border-diamond-700/70 bg-diamond-900/60 p-2.5"
            >
              <span className="w-4 text-center font-mono text-sm font-bold text-slate-500">
                {i + 1}
              </span>
              <PlayerFace playerId={c.player.id} name={c.player.name} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-100">
                  {c.player.name}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {c.player.team} · {c.player.position} · OVR{" "}
                  <span className="font-mono text-slate-300">{c.rating}</span>
                </p>
              </div>
              <div className="flex flex-col items-end">
                <span className="font-mono text-lg font-extrabold tabular-nums text-turf-400">
                  {Math.round(c.similarity * 100)}%
                </span>
                <span className="text-[9px] uppercase tracking-wide text-slate-500">
                  match
                </span>
              </div>
            </motion.li>
          ))}
        </motion.ol>

        <button
          type="button"
          onClick={onNewBuild}
          className="mt-4 w-full rounded-lg bg-clay-500 px-4 py-2.5 text-sm font-black uppercase tracking-wider text-diamond-950 transition-colors hover:bg-clay-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-400"
        >
          ↺ Build Another
        </button>
      </section>
    </motion.div>
  );
}

function lastName(name: string): string {
  const parts = name.split(" ");
  return parts.length > 1 ? parts.slice(1).join(" ") : name;
}
