"use client";

import { useState } from "react";
import { headshotUrl } from "@/lib/engine";

interface PlayerFaceProps {
  playerId: string;
  name: string;
  size?: number;
}

/**
 * A player's MLB headshot. Uses a plain <img> (not next/image) to avoid remote-
 * domain config; the MLB service already serves a generic silhouette for any id
 * without a photo, and we keep a CSS fallback on error. Fixed dimensions
 * prevent layout shift while the image loads.
 */
export function PlayerFace({ playerId, name, size = 72 }: PlayerFaceProps) {
  const [errored, setErrored] = useState(false);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-diamond-600 bg-diamond-700"
      style={{ width: size, height: size }}
    >
      {errored ? (
        <span aria-hidden="true" className="text-lg text-slate-400">
          ⚾
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={headshotUrl(playerId, size * 2)}
          alt={`Headshot of ${name}`}
          width={size}
          height={size}
          loading="lazy"
          onError={() => setErrored(true)}
          className="h-full w-full object-cover"
        />
      )}
    </span>
  );
}
