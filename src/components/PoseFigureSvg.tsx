import React from 'react';

export type PoseFigureType =
  | 'santa-hat'
  | 'antlers'
  | 'flower-cup'
  | 'cheek-warm'
  | 'v-sign'
  | 'big-heart'
  | 'cheek-heart'
  | 'cat-ears'
  | 'bunny-ears'
  | 'hurray'
  | 'pray-wish'
  | 'mic-sing'
  | 'chic-chin'
  | 'point-cam'
  | 'duo-heart'
  | 'energy-blast'
  | 'crown-head'
  | 'cross-x';

interface PoseFigureSvgProps {
  figure: PoseFigureType;
  variant?: 'overlay' | 'card';
  className?: string;
}

/**
 * Clean, immediately readable human pose silhouette SVG.
 * - `overlay`: glowing dashed/translucent full-frame guide rendered over the live viewfinder
 * - `card`: compact crisp icon rendered inside the bottom pose mission card
 */
export const PoseFigureSvg: React.FC<PoseFigureSvgProps> = ({
  figure,
  variant = 'overlay',
  className = '',
}) => {
  const isOverlay = variant === 'overlay';
  const strokeMain = isOverlay ? 'rgba(255,255,255,0.84)' : '#ffffff';
  const strokeAccent = isOverlay ? '#ff69b4' : '#fde047';
  const fillBody = isOverlay ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.16)';
  const sw = isOverlay ? 5.5 : 7;
  const dash = isOverlay ? '10 7' : undefined;

  // Two-person duo pose uses its own balanced dual-figure layout
  if (figure === 'duo-heart') {
    return (
      <svg viewBox="0 0 260 220" fill="none" className={className} aria-hidden="true">
        {/* Left person */}
        <circle cx="88" cy="84" r="24" fill={fillBody} stroke={strokeMain} strokeWidth={sw} strokeDasharray={dash} />
        <path
          d="M44 206 C46 152 60 124 88 124 C108 124 120 142 124 176"
          fill={fillBody}
          stroke={strokeMain}
          strokeWidth={sw}
          strokeLinecap="round"
          strokeDasharray={dash}
        />
        {/* Right person */}
        <circle cx="172" cy="84" r="24" fill={fillBody} stroke={strokeMain} strokeWidth={sw} strokeDasharray={dash} />
        <path
          d="M216 206 C214 152 200 124 172 124 C152 124 140 142 136 176"
          fill={fillBody}
          stroke={strokeMain}
          strokeWidth={sw}
          strokeLinecap="round"
          strokeDasharray={dash}
        />
        {/* Both outer arms curving up to form a shared giant heart */}
        <path
          d="M54 146 C34 86 68 28 114 44 C123 48 128 54 130 62"
          stroke={strokeAccent}
          strokeWidth={sw + 1}
          strokeLinecap="round"
        />
        <path
          d="M206 146 C226 86 192 28 146 44 C137 48 132 54 130 62"
          stroke={strokeAccent}
          strokeWidth={sw + 1}
          strokeLinecap="round"
        />
        {/* Center floating heart sparkle */}
        <path
          d="M130 92 C125 84 114 85 114 94 C114 102 130 112 130 112 C130 112 146 102 146 94 C146 85 135 84 130 92 Z"
          fill={strokeAccent}
          fillOpacity={isOverlay ? 0.5 : 0.95}
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 220" fill="none" className={className} aria-hidden="true">
      {/* Base Human Head & Shoulders/Torso */}
      <circle
        cx="120"
        cy="86"
        r="29"
        fill={fillBody}
        stroke={strokeMain}
        strokeWidth={sw}
        strokeDasharray={dash}
      />
      {/* Friendly eyes & smile cue */}
      <circle cx="110" cy="83" r="2.6" fill={strokeMain} />
      <circle cx="130" cy="83" r="2.6" fill={strokeMain} />
      <path
        d="M112 94 Q120 101 128 94"
        stroke={strokeMain}
        strokeWidth={Math.max(2.5, sw * 0.5)}
        strokeLinecap="round"
      />
      {/* Torso */}
      <path
        d="M66 210 C68 152 86 126 120 126 C154 126 172 152 174 210"
        fill={fillBody}
        stroke={strokeMain}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeDasharray={dash}
      />

      {/* === POSE-SPECIFIC ARMS & GESTURES === */}
      {figure === 'santa-hat' && (
        <>
          {/* Both arms raised into a pointed triangle (Santa hat / Christmas tree) */}
          <path d="M74 152 L54 96 L120 24 L186 96 L166 152" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="120" cy="20" r="8" fill={strokeAccent} fillOpacity={0.85} />
        </>
      )}

      {figure === 'antlers' && (
        <>
          {/* Hands spread wide beside head like Rudolph antlers */}
          <path d="M76 154 L54 102 L68 58" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M68 58 L54 36 M68 58 L70 32 M68 58 L84 42" stroke={strokeAccent} strokeWidth={sw} strokeLinecap="round" />
          <path d="M164 154 L186 102 L172 58" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M172 58 L186 36 M172 58 L170 32 M172 58 L156 42" stroke={strokeAccent} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}

      {figure === 'flower-cup' && (
        <>
          {/* Both elbows bent, palms cupping chin like a blooming flower */}
          <path d="M74 158 L62 126 L94 112" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M166 158 L178 126 L146 112" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          {/* Open flower fingers */}
          <path d="M94 112 L82 96 M94 112 L94 94 M94 112 L104 100" stroke={strokeAccent} strokeWidth={sw - 1} strokeLinecap="round" />
          <path d="M146 112 L158 96 M146 112 L146 94 M146 112 L136 100" stroke={strokeAccent} strokeWidth={sw - 1} strokeLinecap="round" />
        </>
      )}

      {figure === 'cheek-warm' && (
        <>
          {/* Both hands softly hugging cheeks */}
          <path d="M72 160 C56 130 62 100 86 92" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" />
          <path d="M168 160 C184 130 178 100 154 92" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" />
          <ellipse cx="88" cy="92" rx="8" ry="12" fill={strokeAccent} fillOpacity={0.55} />
          <ellipse cx="152" cy="92" rx="8" ry="12" fill={strokeAccent} fillOpacity={0.55} />
        </>
      )}

      {figure === 'v-sign' && (
        <>
          {/* One hand raised doing V-sign near cheek, other relaxed/V */}
          <path d="M74 158 L54 122 L72 96" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M72 96 L62 70 M72 96 L82 70" stroke={strokeAccent} strokeWidth={sw} strokeLinecap="round" />
          <path d="M166 158 L186 122 L168 96" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M168 96 L158 70 M168 96 L178 70" stroke={strokeAccent} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}

      {figure === 'big-heart' && (
        <>
          {/* Giant overhead heart with both arms */}
          <path
            d="M72 150 C34 102 52 28 104 38 C114 40 118 46 120 52 C122 46 126 40 136 38 C188 28 206 102 168 150"
            stroke={strokeAccent}
            strokeWidth={sw + 1.5}
            strokeLinecap="round"
          />
        </>
      )}

      {figure === 'cheek-heart' && (
        <>
          {/* Left hand curving into a cheek heart */}
          <path d="M72 160 L54 124 C54 102 74 92 86 96" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" />
          <path
            d="M84 94 C78 84 66 86 66 96 C66 105 84 114 84 114"
            stroke={strokeAccent}
            strokeWidth={sw}
            strokeLinecap="round"
          />
          {/* Right hand cheek heart too */}
          <path d="M168 160 L186 124 C186 102 166 92 154 96" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" />
          <path
            d="M156 94 C162 84 174 86 174 96 C174 105 156 114 156 114"
            stroke={strokeAccent}
            strokeWidth={sw}
            strokeLinecap="round"
          />
        </>
      )}

      {figure === 'cat-ears' && (
        <>
          {/* Curled cat paws placed atop head */}
          <path d="M72 154 L54 98 L88 54" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M84 58 L94 40 L106 54" stroke={strokeAccent} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M168 154 L186 98 L152 54" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M156 58 L146 40 L134 54" stroke={strokeAccent} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {figure === 'bunny-ears' && (
        <>
          {/* Tall bunny V-ears straight above head */}
          <path d="M74 154 L60 94 L94 56" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M94 56 L84 22 M94 56 L104 22" stroke={strokeAccent} strokeWidth={sw} strokeLinecap="round" />
          <path d="M166 154 L180 94 L146 56" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M146 56 L136 22 M146 56 L156 22" stroke={strokeAccent} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}

      {figure === 'hurray' && (
        <>
          {/* Both arms thrown high into the sky in celebration */}
          <path d="M74 148 L42 92 L50 38" stroke={strokeAccent} strokeWidth={sw + 1.5} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M166 148 L198 92 L190 38" stroke={strokeAccent} strokeWidth={sw + 1.5} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="50" cy="34" r="7" fill={strokeAccent} fillOpacity={0.8} />
          <circle cx="190" cy="34" r="7" fill={strokeAccent} fillOpacity={0.8} />
        </>
      )}

      {figure === 'pray-wish' && (
        <>
          {/* Both hands pressed together at chest */}
          <path d="M74 154 L88 182 L114 144" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M166 154 L152 182 L126 144" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M120 124 L120 156" stroke={strokeAccent} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}

      {figure === 'mic-sing' && (
        <>
          {/* Right hand holding mic near mouth, left arm raised rock-n-roll */}
          <path d="M166 158 L154 134 L132 112" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="128" cy="108" r="8" fill={strokeAccent} fillOpacity={0.8} />
          <path d="M74 152 L44 100 L56 54" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M56 54 L46 36 M56 54 L68 38" stroke={strokeAccent} strokeWidth={sw - 1} strokeLinecap="round" />
        </>
      )}

      {figure === 'chic-chin' && (
        <>
          {/* One hand resting stylishly under chin, other arm across waist */}
          <path d="M74 162 L90 184 L150 174" stroke={strokeMain} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M166 156 L160 128 L128 116" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M128 116 L114 114" stroke={strokeAccent} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}

      {figure === 'point-cam' && (
        <>
          {/* One arm pointing boldly toward camera, concentric target cue */}
          <path d="M74 156 L50 130 L84 116" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="92" cy="114" r="10" fill={strokeAccent} fillOpacity={0.7} />
          <circle cx="92" cy="114" r="18" stroke={strokeAccent} strokeWidth={2.5} strokeDasharray="4 4" />
          <path d="M166 156 L186 130 L166 106" stroke={strokeMain} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {figure === 'energy-blast' && (
        <>
          {/* Both arms thrust forward with glowing energy sphere */}
          <path d="M72 152 L58 124 L98 134" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M168 152 L182 124 L142 134" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="120" cy="136" r="16" fill={strokeAccent} fillOpacity={0.35} stroke={strokeAccent} strokeWidth={3.5} />
          <path d="M120 112 L120 104 M120 160 L120 168 M96 136 L88 136 M144 136 L152 136" stroke={strokeAccent} strokeWidth={3} strokeLinecap="round" />
        </>
      )}

      {figure === 'crown-head' && (
        <>
          {/* Both hands framing a sparkling crown above the head */}
          <path d="M74 152 L56 96 L88 54" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M166 152 L184 96 L152 54" stroke={strokeAccent} strokeWidth={sw + 1} strokeLinecap="round" strokeLinejoin="round" />
          <path
            d="M92 52 L98 28 L110 42 L120 22 L130 42 L142 28 L148 52 Z"
            fill={strokeAccent}
            fillOpacity={0.45}
            stroke={strokeAccent}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
        </>
      )}

      {figure === 'cross-x' && (
        <>
          {/* Both arms crossed boldly in an X across chest */}
          <path d="M72 152 L164 114" stroke={strokeAccent} strokeWidth={sw + 2} strokeLinecap="round" />
          <path d="M168 152 L76 114" stroke={strokeAccent} strokeWidth={sw + 2} strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};
