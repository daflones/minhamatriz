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
        <g className="mm-veil-drift" stroke={`url(#${veilId})`}>
          <path d="M-70 -40 C160 -90 300 30 490 114 S760 10 930 24 S1080 108 1280 63 C1080 164 1030 64 920 75 S650 220 470 145 S170 -30 -70 14Z" fill={`url(#${veilId})`} stroke="none" opacity=".34" />
          <path d="M-90 -15 C165 -60 285 95 495 140 S780 35 960 68 S1090 140 1280 100 C1110 184 1010 91 930 115 S690 235 480 185 S180 9 -90 35Z" fill={`url(#${veilId})`} stroke="none" opacity=".20" />
          {Array.from({ length: 7 }, (_, i) => (
            <path key={i} d={`M-70 ${-40+i*8} C160 ${-90+i*12} 300 ${30+i*5} 490 ${114+i*8} S760 ${10+i*4} 930 ${24+i*7} S1080 ${108+i*7} 1280 ${63+i*9}`} fill="none" strokeWidth=".65" opacity={.46 - i*.04} />
          ))}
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
