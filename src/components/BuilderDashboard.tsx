"use client";

import { useCallback, useEffect, useState } from "react";
import { attributesFor } from "@/lib/engine";
import { usePlayerBuilder } from "@/state/usePlayerBuilder";
import { ModeToggle } from "./ModeToggle";
import { SpinRow } from "./SpinRow";
import { BuildProgress } from "./BuildProgress";
import { BodyDiagram } from "./BodyDiagram";

/**
 * Composition root for the 2025 Build-A-Player "Draft Mode". One attribute is
 * drafted at a time from a spin row of five real players; the body tool-graph
 * fills in and the OVERALL reveals once every tool is drafted.
 */
export function BuilderDashboard() {
  const b = usePlayerBuilder();
  const metas = attributesFor(b.state.mode);
  const [step, setStep] = useState(0);

  // Reset to the first tool whenever the mode changes.
  useEffect(() => {
    setStep(0);
  }, [b.state.mode]);

  const meta = metas[Math.min(step, metas.length - 1)]!;
  const slot = b.state.drafts[b.state.mode].slots[meta.key]!;
  const atFirst = step === 0;
  const atLast = step === metas.length - 1;

  // Pick → advance to the next still-undrafted tool (or just the next one).
  const choose = useCallback(
    (playerId: string) => {
      b.choose(meta.key, playerId);
      const slots = b.state.drafts[b.state.mode].slots;
      const nextUndrafted = metas.findIndex(
        (m, i) => i > step && !slots[m.key]?.chosenId,
      );
      setStep(nextUndrafted === -1 ? Math.min(step + 1, metas.length - 1) : nextUndrafted);
    },
    [b, meta.key, metas, step],
  );

  const reshuffleLeft = slot.rerolled ? 0 : 1;

  return (
    <main className="draft-grid mx-auto max-w-5xl px-4 py-6">
      {/* Header */}
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-black uppercase italic tracking-tight text-slate-50">
            Build-A-<span className="text-clay-500">Player</span>
          </h1>
          <span className="rounded border border-sky-400/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-sky-300">
            Draft Mode
          </span>
        </div>
        <ModeToggle mode={b.state.mode} onChange={b.setMode} />
      </header>

      {/* Spin reel for the current attribute */}
      <section
        aria-label={`Draft the ${meta.label} tool`}
        className="rounded-2xl border border-diamond-700/70 bg-diamond-900/40 p-4"
      >
        <div className="mb-3 flex items-end justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-clay-500">
              Now drafting · {step + 1} of {metas.length}
            </p>
            <h2 className="text-xl font-extrabold uppercase tracking-wide text-slate-50">
              {meta.label}
            </h2>
            <p className="text-xs text-slate-400">{meta.description}</p>
          </div>
        </div>

        <SpinRow
          meta={meta}
          slot={slot}
          season={b.season}
          onChoose={choose}
        />

        {/* Controls: Prev · Shuffle (once) · Next */}
        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={atFirst}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-300 transition-colors hover:bg-diamond-800 disabled:cursor-not-allowed disabled:text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-clay-400"
          >
            ← Prev
          </button>

          <button
            type="button"
            onClick={() => b.reroll(meta.key)}
            disabled={slot.rerolled}
            aria-label={
              slot.rerolled
                ? `Shuffle used for ${meta.label}`
                : `Shuffle the five ${meta.label} options (one time)`
            }
            className={[
              "flex items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-black uppercase tracking-wider transition-colors",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-400",
              slot.rerolled
                ? "cursor-not-allowed bg-diamond-800 text-slate-600"
                : "bg-clay-500 text-diamond-950 shadow-lg shadow-clay-500/20 hover:bg-clay-400",
            ].join(" ")}
          >
            ⟳ Shuffle
            <span
              className={[
                "rounded-full px-2 py-0.5 text-[10px] font-bold",
                slot.rerolled
                  ? "bg-diamond-700 text-slate-500"
                  : "bg-diamond-950/30 text-diamond-950",
              ].join(" ")}
            >
              {reshuffleLeft}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStep((s) => Math.min(metas.length - 1, s + 1))}
            disabled={atLast}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-300 transition-colors hover:bg-diamond-800 disabled:cursor-not-allowed disabled:text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-clay-400"
          >
            Next →
          </button>
        </div>
      </section>

      {/* Build progress + overall */}
      <section className="my-5">
        <BuildProgress
          metas={metas}
          build={b.build}
          currentKey={meta.key}
          onJump={setStep}
        />
      </section>

      {/* Tool graph (the figure) */}
      <section
        aria-label="Tool graph"
        className="rounded-2xl border border-diamond-700/70 bg-diamond-950/40 p-2 sm:p-4"
      >
        <BodyDiagram
          mode={b.state.mode}
          build={b.build}
          currentKey={meta.key}
          onJump={setStep}
        />
        <div className="mt-2 flex justify-center">
          <button
            type="button"
            onClick={b.reset}
            className="rounded-md px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400 transition-colors hover:bg-diamond-800 hover:text-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-clay-400"
          >
            ↺ New Build
          </button>
        </div>
      </section>

      <footer className="mt-6 text-center text-[11px] text-slate-600">
        Tool grades derived from {b.season} MLB Stats API &amp; Baseball Savant
        Statcast data, scaled to a 0–99 rating. Estimates, not official scouting
        reports. Headshots © MLB Advanced Media. Not affiliated with MLB.
      </footer>
    </main>
  );
}
