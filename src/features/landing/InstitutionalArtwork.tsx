import { useId } from 'react';
import { LogoSymbol } from '@/components/brand/LogoSymbol';

/** Obras institucionais abstratas, independentes do catálogo dos 22 arcanos. */
export function InstitutionalArtwork({ kind }: { kind: 'portal' | 'memory' | 'encounter' }) {
  const id = useId();
  const gradient = id + '-sky';
  const glow = id + '-glow';
  const veil = id + '-veil';
  const frame = id + '-frame';
  const isPortal = kind === 'portal';
  return (
    <div className={'mm-institutional-art mm-institutional-' + kind} aria-hidden="true">
      <svg viewBox="0 0 480 560" preserveAspectRatio="xMidYMid slice" className="mm-art-svg" fill="none">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="480" y2="560" gradientUnits="userSpaceOnUse"><stop stopColor="#191521"/><stop offset=".53" stopColor="#49354f"/><stop offset="1" stopColor="#120e19"/></linearGradient>
          <radialGradient id={glow}><stop stopColor="#bca174" stopOpacity=".32"/><stop offset=".5" stopColor="#a593b5" stopOpacity=".19"/><stop offset="1" stopColor="#49354f" stopOpacity="0"/></radialGradient>
          <linearGradient id={veil}><stop stopColor="#a593b5" stopOpacity="0"/><stop offset=".48" stopColor="#a593b5" stopOpacity=".32"/><stop offset="1" stopColor="#49354f" stopOpacity="0"/></linearGradient>
          <clipPath id={frame}><rect x="0" y="0" width="480" height="560" rx="18"/></clipPath>
        </defs>
        <g clipPath={`url(#${frame})`}>
          <rect width="480" height="560" fill={`url(#${gradient})`}/>
          <circle cx="240" cy="245" r="240" fill={`url(#${glow})`}/>
          {Array.from({length:130},(_,i)=><circle key={i} cx={(i*137.507+31)%480} cy={(i*71.31+18)%560} r={.25+i%5*.14} fill={i%4===0?"#bca174":"#a593b5"} opacity={.18+i%6*.07}/>)}
          <g className="mm-art-veil">
            <path d="M-40 86 Q90 -20 230 91 T520 73 Q372 146 224 110 T-40 130Z" fill={`url(#${veil})`}/>
            <path d="M-40 450 Q105 370 250 467 T520 432 L520 500 Q360 550 205 485 T-40 506Z" fill={`url(#${veil})`}/>
          </g>
          {isPortal ? <>
            <g stroke="#bca174" strokeWidth="1" opacity=".65">
              <path d="M75 506V243 A165 165 0 0 1 405 243V506"/>
              <path d="M91 506V243 A149 149 0 0 1 389 243V506" opacity=".45"/>
              <circle cx="240" cy="230" r="133" strokeDasharray="1 7" opacity=".7"/>
              <path d="M240 68V98M225 83H255M43 243H75M405 243H437" opacity=".7"/>
            </g>
            <path d="M0 427 Q85 356 155 430 T310 426 T480 410V560H0Z" fill="#302539"/>
            <path d="M0 465 Q125 409 240 473 T480 451V560H0Z" fill="#221b2e"/>
            <g stroke="#a593b5" opacity=".3"><path d="M0 473Q240 436 480 473M0 490Q240 457 480 490M0 515Q240 474 480 515M0 536Q240 500 480 536"/></g>
            <path d="M240 321L186 560H294Z" fill="#bca174" opacity=".055"/>
          </> : kind === 'memory' ? <>
            <g stroke="#bca174" strokeWidth="1.3">
              {Array.from({length:5},(_,i)=>{const r=171-i*25;return <path key={i} d={`M${240-r} 490V270 A${r} ${r} 0 0 1 ${240+r} 270V490`} opacity={.65-i*.09}/>;})}
              <path d="M65 490H415M95 510H385M130 530H350" opacity=".28"/>
            </g>
            <circle cx="240" cy="270" r="50" fill={`url(#${glow})`}/>
            <path d="M240 251Q243 267 259 270Q243 273 240 289Q237 273 221 270Q237 267 240 251Z" fill="#bca174"/>
            <path d="M239 292Q205 380 170 490H310Q270 370 239 292Z" fill="#a593b5" opacity=".11"/>
          </> : <>
            <g strokeWidth="1.1">
              <circle cx="182" cy="260" r="125" stroke="#bca174" opacity=".8"/>
              <circle cx="298" cy="260" r="125" stroke="#a593b5" opacity=".8"/>
              <circle cx="182" cy="260" r="113" stroke="#bca174" opacity=".28"/>
              <circle cx="298" cy="260" r="113" stroke="#a593b5" opacity=".28"/>
              <path d="M240 149 A125 125 0 0 1 240 371 A125 125 0 0 1 240 149Z" fill="#bca174" fillOpacity=".08" stroke="#bca174" strokeOpacity=".4"/>
              <path d="M93 410C93 340 170 340 240 410S387 480 387 410 310 340 240 410 93 480 93 410Z" stroke="#bca174" strokeWidth="2" opacity=".8"/>
            </g>
            <circle cx="240" cy="260" r="75" fill={`url(#${glow})`}/>
            <path d="M240 242Q243 257 258 260Q243 263 240 278Q237 263 222 260Q237 257 240 242Z" fill="#f2ebdd"/>
          </>}
          <rect x="12" y="12" width="456" height="536" rx="16" stroke="#bca174" strokeOpacity=".32"/>
        </g>
      </svg>
      {isPortal && <div className="mm-art-portal-logo"><LogoSymbol className="mm-art-logo" strokeWidth={1.1}/></div>}
    </div>
  );
}
