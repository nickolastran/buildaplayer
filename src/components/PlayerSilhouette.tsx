"use client";

import type { PlayerType } from "@/lib/engine";

/**
 * Vector silhouette illustrations of a baseball player, drawn in a 240×340
 * local coordinate space. The hitter is in a batting stance with a bat; the
 * pitcher is mid-delivery with a raised throwing arm and ball. Rendered as a
 * <g> so the parent can position/scale it within the tool-graph viewBox.
 *
 * Custom artwork (no third-party/trademarked asset) — swap the path data here
 * to drop in a different illustration.
 */
const BATTER = (
  <g>
    {/* helmet + head */}
    <path d="M96 36 a24 24 0 1 0 48 0 a24 24 0 1 0 -48 0 Z" />
    <path d="M92 40 q-18 1 -24 11 q3 7 9 8 q14 -5 25 -7 q-4 -6 -10 -12 Z" />
    {/* torso / jersey */}
    <path d="M99 74 C110 66 134 66 145 74 C152 112 151 152 142 192 C125 200 117 200 101 192 C92 152 92 112 99 74 Z" />
    {/* belt */}
    <path d="M101 176 q21 9 42 0 l-1 12 q-20 9 -40 0 Z" opacity="0.55" />
    {/* back arm raised to bat */}
    <path d="M141 84 C158 78 172 64 184 47 C190 49 194 56 193 63 C180 80 165 93 149 101 C142 98 139 91 141 84 Z" />
    {/* front arm raised to bat */}
    <path d="M105 90 C122 85 138 73 152 58 C158 61 161 68 160 75 C147 91 130 101 114 107 C107 104 102 97 105 90 Z" />
    {/* hands / batting gloves */}
    <circle cx="186" cy="54" r="10" />
    {/* bat */}
    <path d="M183 60 L223 18 C227 14 234 14 237 18 C240 21 240 28 236 32 L196 74 C192 78 185 78 182 73 C179 69 179 63 183 60 Z" />
    {/* legs */}
    <path d="M105 186 C101 218 93 256 82 304 C85 313 99 314 105 307 C116 260 121 222 124 192 Z" />
    <path d="M133 192 C141 224 151 260 169 304 C166 313 153 314 147 306 C131 262 122 224 118 188 Z" />
    {/* cleats */}
    <ellipse cx="88" cy="308" rx="17" ry="7" />
    <ellipse cx="160" cy="307" rx="17" ry="7" />
  </g>
);

const PITCHER = (
  <g>
    {/* cap + head */}
    <path d="M97 38 a23 23 0 1 0 46 0 a23 23 0 1 0 -46 0 Z" />
    <path d="M141 34 q19 -3 27 4 q-2 7 -9 9 q-10 -4 -20 -3 Z" />
    {/* torso, slight lean */}
    <path d="M100 76 C112 67 136 68 146 78 C150 116 147 154 138 192 C122 200 114 199 100 191 C93 152 93 114 100 76 Z" />
    <path d="M101 176 q20 9 40 1 l-1 12 q-20 8 -39 0 Z" opacity="0.55" />
    {/* throwing arm raised back with ball */}
    <path d="M142 86 C158 74 169 55 175 33 C181 33 187 40 186 47 C181 70 170 89 153 100 C146 98 140 93 142 86 Z" />
    <circle cx="180" cy="29" r="8.5" />
    {/* glove arm forward/down */}
    <path d="M101 94 C90 106 82 122 79 141 C83 146 91 146 96 141 C101 124 109 110 117 100 C112 96 106 94 101 94 Z" />
    <circle cx="80" cy="144" r="11" />
    {/* drive leg planted */}
    <path d="M117 188 C119 226 123 264 131 304 C129 313 117 314 111 306 C104 262 102 222 105 190 Z" />
    {/* lead leg in stride */}
    <path d="M135 190 C150 206 168 222 188 232 C192 237 190 245 183 246 C160 244 138 230 121 212 Z" />
    <ellipse cx="120" cy="308" rx="17" ry="7" />
    <ellipse cx="186" cy="242" rx="14" ry="6" transform="rotate(22 186 242)" />
  </g>
);

interface PlayerSilhouetteProps {
  mode: PlayerType;
}

export function PlayerSilhouette({ mode }: PlayerSilhouetteProps) {
  return (
    <g
      fill="#2a3650"
      stroke="rgba(148,163,184,0.22)"
      strokeWidth="1.2"
      strokeLinejoin="round"
    >
      {mode === "hitter" ? BATTER : PITCHER}
    </g>
  );
}
