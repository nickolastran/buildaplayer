"use client";

import type { PlayerType } from "@/lib/engine";

const MODES: ReadonlyArray<{ value: PlayerType; label: string }> = [
  { value: "hitter", label: "Hitter" },
  { value: "pitcher", label: "Pitcher" },
];

interface ModeToggleProps {
  mode: PlayerType;
  onChange: (mode: PlayerType) => void;
}

/**
 * Hitter / Pitcher switch implemented as an accessible radiogroup: arrow keys
 * move selection, `aria-checked` reflects state, and a roving tabindex keeps
 * the control a single tab stop.
 */
export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const idx = MODES.findIndex((m) => m.value === mode);
    const delta = e.key === "ArrowRight" ? 1 : -1;
    const next = MODES[(idx + delta + MODES.length) % MODES.length]!;
    onChange(next.value);
  }

  return (
    <div
      role="radiogroup"
      aria-label="Player type"
      onKeyDown={onKeyDown}
      className="inline-flex rounded-lg border border-diamond-700 bg-diamond-900 p-1"
    >
      {MODES.map((m) => {
        const selected = m.value === mode;
        return (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(m.value)}
            className={[
              "min-w-[6rem] rounded-md px-4 py-2 text-sm font-semibold uppercase tracking-wide transition-colors",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-400",
              selected
                ? "bg-clay-500 text-diamond-950"
                : "text-slate-300 hover:bg-diamond-800",
            ].join(" ")}
          >
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
