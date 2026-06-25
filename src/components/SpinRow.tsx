"use client";

import type { AttributeMeta, AttributeSlot } from "@/lib/engine";
import { scaleTo99 } from "@/lib/engine";
import { PlayerFace } from "./PlayerFace";

interface SpinRowProps {
  meta: AttributeMeta;
  slot: AttributeSlot;
  season: number;
  onChoose: (playerId: string) => void;
}

/** Rating-tier text color, echoing the draft aesthetic. */
function ratingColor(grade: number): string {
  if (grade >= 70) return "text-turf-400";
  if (grade >= 60) return "text-emerald-300";
  if (grade >= 50) return "text-amber-300";
  return "text-clay-400";
}

/**
 * The "spin reel": the five candidate players for the current attribute laid
 * out horizontally. The chosen card is lit with an orange pointer above and
 * below; the rest are dimmed. Clicking a card drafts that player for the tool.
 * Implemented as a radiogroup for keyboard/AT support.
 */
export function SpinRow({ meta, slot, season, onChoose }: SpinRowProps) {
  return (
    <div
      role="radiogroup"
      aria-label={`Choose the ${meta.label} player`}
      className="grid grid-cols-5 gap-2 sm:gap-3"
    >
      {slot.candidates.map((p) => {
        const grade = p.grades[meta.key]!;
        const rating = scaleTo99(grade);
        const selected = p.id === slot.chosenId;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            aria-label={`${p.name}, ${p.team} ${p.position}, ${meta.label} rating ${rating}`}
            onClick={() => onChoose(p.id)}
            className={[
              "group relative flex flex-col items-center rounded-xl border px-1 pb-2 pt-4 transition-all",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-400",
              selected
                ? "border-clay-500/70 bg-diamond-800 shadow-[0_0_24px_-6px] shadow-clay-500/40"
                : "border-diamond-700/70 bg-diamond-900/60 opacity-70 hover:opacity-100",
            ].join(" ")}
          >
            {/* selection pointers */}
            {selected ? (
              <>
                <span
                  aria-hidden="true"
                  className="absolute -top-2 left-1/2 -translate-x-1/2 border-x-8 border-t-8 border-x-transparent border-t-clay-500"
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2 border-x-8 border-b-8 border-x-transparent border-b-clay-500"
                />
              </>
            ) : null}

            <PlayerFace playerId={p.id} name={p.name} size={64} />
            <p className="mt-1 line-clamp-1 w-full text-center text-[11px] font-semibold text-slate-200">
              {p.name}
            </p>
            <p
              className={`font-mono text-2xl font-extrabold leading-none tabular-nums ${ratingColor(
                grade,
              )}`}
            >
              {rating}
            </p>
            <p className="text-[9px] font-semibold tracking-widest text-clay-500/80">
              {season}
            </p>
            <p className="text-[9px] uppercase tracking-wide text-slate-500">
              {p.position}
            </p>
          </button>
        );
      })}
    </div>
  );
}
