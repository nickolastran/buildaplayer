"use client";

import { motion } from "framer-motion";
import type { AttributeMeta, CustomBuild } from "@/lib/engine";

interface BuildProgressProps {
  metas: ReadonlyArray<AttributeMeta>;
  build: CustomBuild;
  currentKey: string;
  onJump: (index: number) => void;
}

/**
 * The "BUILD" strip: one segment per tool (filled once drafted, highlighted for
 * the current one), plus the OVERALL badge which stays "—" until every tool is
 * drafted, mirroring the reference's "N slots left" countdown.
 */
export function BuildProgress({
  metas,
  build,
  currentKey,
  onJump,
}: BuildProgressProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.3em] text-slate-500">
          Build
        </p>
        <div className="flex gap-1.5">
          {metas.map((m, i) => {
            const done = Boolean(build.picks[m.key]);
            const active = m.key === currentKey;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => onJump(i)}
                aria-label={`${m.label}${done ? " (drafted)" : ""}${
                  active ? " (current)" : ""
                }`}
                className={[
                  "h-1.5 flex-1 rounded-full transition-colors",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-clay-400",
                  done
                    ? "bg-clay-500"
                    : active
                      ? "bg-clay-500/40"
                      : "bg-diamond-700",
                ].join(" ")}
              />
            );
          })}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Overall
          </p>
          <p className="text-xs text-slate-400">
            {build.complete ? "complete" : `${build.slotsLeft} slots left`}
          </p>
        </div>
        <motion.div
          key={build.complete ? `ovr-${build.rating}` : "ovr-pending"}
          initial={{ scale: build.complete ? 0.6 : 1, opacity: 0.6 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 18 }}
          aria-label={
            build.complete
              ? `Overall rating ${build.rating} out of 99`
              : `Overall pending, ${build.slotsLeft} slots left`
          }
          className={[
            "flex h-16 w-16 items-center justify-center rounded-full border-2 font-mono text-2xl font-extrabold tabular-nums",
            build.complete
              ? "border-clay-500 bg-clay-500/10 text-clay-300"
              : "border-diamond-600 bg-diamond-900 text-slate-500",
          ].join(" ")}
        >
          {build.complete ? build.rating : "—"}
        </motion.div>
      </div>
    </div>
  );
}
