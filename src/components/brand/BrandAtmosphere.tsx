import { useId } from 'react';
import { LogoSymbol } from './LogoSymbol';

/** Marca viva decorativa. A geometria institucional é reutilizada sem redesenho. */
export function BrandAtmosphere({ showEmblem = true }: { showEmblem?: boolean }) {
  const id = useId();
  const veilId = `mm-veil-${id}`;
  const glowId = `mm-glow-${id}`;
  return (
    <div className="mm-brand-atmosphere" aria-hidden="true">
      <svg className="mm-brand-veils" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMin slice" fill="none" focusable="false">
        <defs>
          <linearGradient id={veilId} x1="0" y1="0" x2="1200" y2="250" gradientUnits="userSpaceOnUse">
            <stop stopColor="#49354f" stopOpacity="0" />
            <stop offset=".47" stopColor="#a593b5" stopOpacity=".38" />
            <stop offset=".77" stopColor="#a593b5" stopOpacity=".18" />
            <stop offset="1" stopColor="#bca174" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={glowId}>
            <stop stopColor="#a593b5" stopOpacity=".22" />
            <stop offset="1" stopColor="#49354f" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="920" cy="80" rx="430" ry="195" fill={`url(#${glowId})`} />
        <g className="mm-veil-drift" stroke={`url(#${veilId})`} strokeWidth=".8">
          {Array.from({ length: 19 }, (_, i) => (
            <path key={i} d={`M-50 ${-65 + i * 5} C 290 ${-100 + i * 7}, 460 ${170 + i * 4}, 720 ${55 + i * 5} S 1040 ${-45 + i * 6}, 1250 ${130 + i * 5}`} opacity={1 - i * .023} />
          ))}
          <path d="M-50 -65 C290 -100 460 170 720 55 S1040 -45 1250 130 L1250 220 C1040 63 970 163 720 145 S290 26 -50 25Z" fill={`url(#${veilId})`} opacity=".16" stroke="none" />
        </g>
      </svg>
      {showEmblem && <BrandEmblem />}
    </div>
  );
}

/** Mesmo símbolo vivo, também utilizável em uma área dedicada do conteúdo. */
export function BrandEmblem({ contained = false }: { contained?: boolean }) {
  return (
    <div className={contained ? "mm-brand-emblem mm-brand-emblem-contained" : "mm-brand-emblem"} aria-hidden="true">
      <div className="mm-brand-halo" />
      <div className="mm-brand-ring"><span /></div>
      <div className="mm-brand-ring mm-brand-ring-outer"><span /></div>
      <LogoSymbol className="mm-brand-symbol" strokeWidth={1.25} />
    </div>
  );
}
