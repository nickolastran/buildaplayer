"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { attributesFor } from "@/lib/engine";
import { usePlayerBuilder } from "@/state/usePlayerBuilder";
import { ModeToggle } from "./ModeToggle";
import { CandidateColumn } from "./CandidateColumn";
import { AdvancedStats } from "./AdvancedStats";
import { BuildProgress } from "./BuildProgress";
import { BodyDiagram } from "./BodyDiagram";
import { ResultView } from "./ResultView";

type Tab = "draft" | "result";

/**
 * Composition root for the 2025 Build-A-Player "Draft Mode". Draft one tool at a
 * time from a vertical list of five real players (hover to preview analytics,
 * click to select, Confirm to lock). When every tool is set the app advances to
 * the Result tab with the finished build and its five closest player comps.
 */
export function BuilderDashboard() {
  const b = usePlayerBuilder();
  const metas = attributesFor(b.state.mode);
  const [step, setStep] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("draft");

  const meta = metas[Math.min(step, metas.length - 1)]!;
  const slot = b.state.drafts[b.state.mode].slots[meta.key]!;

  // Reset to the first tool and the draft tab when the mode changes.
  useEffect(() => {
    setStep(0);
    setTab("draft");
  }, [b.state.mode]);

  // Re-seed the pending selection from what's confirmed; clear the preview.
  useEffect(() => {
    setPendingId(slot.chosenId || null);
    setPreviewId(null);
  }, [meta.key, slot.chosenId]);

  // Auto-advance to the Result tab on the rising edge of completion.
  const wasComplete = useRef(false);
  useEffect(() => {
    if (b.build.complete && !wasComplete.current) setTab("result");
    wasComplete.current = b.build.complete;
  }, [b.build.complete]);

  const focused =
    slot.candidates.find((p) => p.id === (previewId ?? pendingId)) ?? undefined;

  const confirm = useCallback(() => {
    if (!pendingId) return;
    b.choose(meta.key, pendingId);
    const slots = b.state.drafts[b.state.mode].slots;
    const drafted = (k: string) => k === meta.key || Boolean(slots[k]?.chosenId);
    let next = step;
    for (let off = 1; off <= metas.length; off++) {
      const i = (step + off) % metas.length;
      if (!drafted(metas[i]!.key)) {
        next = i;
        break;
      }
    }
    setStep(next);
  }, [pendingId, b, meta.key, metas, step]);

  // New Build → fresh candidates, back to step 1 of the draft tab.
  const newBuild = useCallback(() => {
    b.reset();
    setStep(0);
    setPendingId(null);
    setPreviewId(null);
    wasComplete.current = false;
    setTab("draft");
  }, [b]);

  const pendingPlayer = slot.candidates.find((p) => p.id === pendingId);
  const atFirst = step === 0;
  const atLast = step === metas.length - 1;

  return (
    <main className="draft-grid mx-auto max-w-6xl px-4 py-6">
      {/* Header */}
      <header className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

      {/* Tabs */}
      <div role="tablist" aria-label="View" className="mb-5 flex gap-2 border-b border-diamond-700">
        <TabButton
          label="Draft"
          active={tab === "draft"}
          onClick={() => setTab("draft")}
        />
        <TabButton
          label={b.build.complete ? "Result" : `Result · ${b.build.slotsLeft} left`}
          active={tab === "result"}
          disabled={!b.build.complete}
          onClick={() => setTab("result")}
        />
      </div>

      {tab === "result" && b.build.complete ? (
        <ResultView mode={b.state.mode} build={b.build} onNewBuild={newBuild} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left: draft one tool at a time */}
          <section
            aria-label={`Draft the ${meta.label} tool`}
            className="rounded-2xl border border-diamond-700/70 bg-diamond-900/40 p-4"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={meta.key}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.2 }}
              >
                <div className="mb-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-clay-500">
                    Now drafting · {step + 1} of {metas.length}
                  </p>
                  <h2 className="text-xl font-extrabold uppercase tracking-wide text-slate-50">
                    {meta.label}
                  </h2>
                  <p className="text-xs text-slate-400">{meta.description}</p>
                </div>

                <CandidateColumn
                  meta={meta}
                  slot={slot}
                  season={b.season}
                  pendingId={pendingId}
                  previewId={previewId}
                  onPreview={setPreviewId}
                  onSelect={setPendingId}
                />
              </motion.div>
            </AnimatePresence>

            <div className="mt-3">
              <AdvancedStats player={focused} mode={b.state.mode} />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  disabled={atFirst}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-300 transition-colors hover:bg-diamond-800 disabled:cursor-not-allowed disabled:text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-clay-400"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(metas.length - 1, s + 1))}
                  disabled={atLast}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-300 transition-colors hover:bg-diamond-800 disabled:cursor-not-allowed disabled:text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-clay-400"
                >
                  Next →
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
                    "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-clay-400",
                    slot.rerolled
                      ? "cursor-not-allowed text-slate-600"
                      : "text-clay-400 hover:bg-diamond-800",
                  ].join(" ")}
                >
                  ⟳ Shuffle{" "}
                  <span className="rounded-full bg-diamond-800 px-1.5 text-[10px] font-bold">
                    {slot.rerolled ? 0 : 1}
                  </span>
                </button>
              </div>

              <motion.button
                type="button"
                onClick={confirm}
                disabled={!pendingId}
                whileTap={{ scale: 0.97 }}
                className={[
                  "rounded-lg px-5 py-2.5 text-sm font-black uppercase tracking-wider transition-colors",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-400",
                  pendingId
                    ? "bg-clay-500 text-diamond-950 shadow-lg shadow-clay-500/20 hover:bg-clay-400"
                    : "cursor-not-allowed bg-diamond-800 text-slate-600",
                ].join(" ")}
              >
                {pendingPlayer
                  ? slot.chosenId === pendingId
                    ? "✓ Confirmed"
                    : "✓ Confirm"
                  : "Select a player"}
              </motion.button>
            </div>
          </section>

          {/* Right: progress + tool graph */}
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-diamond-700/70 bg-diamond-900/40 p-4">
              <BuildProgress
                metas={metas}
                build={b.build}
                currentKey={meta.key}
                onJump={setStep}
              />
            </div>

            <section
              aria-label="Tool graph"
              className="rounded-2xl border border-diamond-700/70 bg-diamond-950/40 p-2 sm:p-3"
            >
              <BodyDiagram
                mode={b.state.mode}
                build={b.build}
                currentKey={meta.key}
                onJump={setStep}
              />
              <div className="mt-1 flex justify-center">
                <button
                  type="button"
                  onClick={newBuild}
                  className="rounded-md px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400 transition-colors hover:bg-diamond-800 hover:text-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-clay-400"
                >
                  ↺ New Build
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      <footer className="mt-6 text-center text-[11px] text-slate-600">
        Tool grades derived from {b.season} MLB Stats API &amp; Baseball Savant
        Statcast data, scaled to a 0–99 rating. Estimates, not official scouting
        reports. Headshots © MLB Advanced Media. Not affiliated with MLB.
      </footer>
    </main>
  );
}

function TabButton({
  label,
  active,
  disabled,
  onClick,
}: {
  label: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      disabled={disabled}
      onClick={onClick}
      className={[
        "-mb-px border-b-2 px-4 py-2 text-sm font-bold uppercase tracking-wide transition-colors",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-clay-400",
        active
          ? "border-clay-500 text-clay-400"
          : disabled
            ? "cursor-not-allowed border-transparent text-slate-600"
            : "border-transparent text-slate-400 hover:text-slate-200",
      ].join(" ")}
    >
      {label}
    </button>
  );
}
