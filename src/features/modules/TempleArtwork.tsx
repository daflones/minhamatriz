import { useId } from 'react';

/** Paisagens vetoriais institucionais. Não representam uma energia da matriz. */
export function TempleArtwork({ kind }: { kind: string }) {
  const id = useId();
  const sky = id+'-sky', light=id+'-light', veil=id+'-veil';
  return (
    <svg className="mm-temple-landscape" viewBox="0 0 640 240" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="240" gradientUnits="userSpaceOnUse"><stop stopColor="#191521"/><stop offset=".62" stopColor="#49354f"/><stop offset="1" stopColor="#221b2e"/></linearGradient>
        <radialGradient id={light}><stop stopColor="#bca174" stopOpacity=".32"/><stop offset=".38" stopColor="#a593b5" stopOpacity=".16"/><stop offset="1" stopColor="#49354f" stopOpacity="0"/></radialGradient>
        <linearGradient id={veil}><stop stopColor="#a593b5" stopOpacity="0"/><stop offset=".55" stopColor="#a593b5" stopOpacity=".30"/><stop offset="1" stopColor="#a593b5" stopOpacity="0"/></linearGradient>
      </defs>
      <rect width="640" height="240" fill={`url(#${sky})`}/>
      <ellipse cx="340" cy="105" rx="210" ry="130" fill={`url(#${light})`}/>
      {Array.from({length:67},(_,i)=><circle key={i} cx={(i*137.51+19)%640} cy={(i*71.31+13)%151} r={.2+(i%4)*.16} fill={i%4===0?'#bca174':'#a593b5'} opacity={.15+i%5*.085}/>)}
      {kind==='meditacao' ? <>
        <path d="M0 145Q60 100 133 119L219 77 316 139 384 110 471 73 554 127 640 98V240H0Z" fill="#49354f"/>
        <path d="M0 159Q85 120 164 153L270 116 353 160 454 119 542 150 640 130V240H0Z" fill="#302539"/>
        <path d="M0 170Q160 155 320 171T640 170V240H0Z" fill="#221b2e"/>
        <path d="M252 171Q320 165 388 171M218 183Q320 177 422 183M160 200Q320 194 480 200M80 224Q320 215 560 224" stroke="#a593b5" strokeOpacity=".29"/>
        <path d="M340 49Q342 62 355 64Q342 66 340 79Q338 66 325 64Q338 62 340 49Z" fill="#bca174"/>
        <path d="M340 172L321 230H359Z" fill="#bca174" opacity=".09"/>
      </> : kind==='mantra' ? <>
        <g className="mm-temple-resonance" stroke="#bca174" strokeWidth=".85">
          {[28,47,68,91,116].map((r,i)=><ellipse key={r} cx="320" cy="120" rx={r*1.75} ry={r*.72} strokeOpacity={.72-i*.12} transform="rotate(-10 320 120)"/>)}
        </g>
        <path d="M0 123Q160 45 320 123T640 123" stroke="#a593b5" opacity=".26"/>
        <circle cx="320" cy="120" r="4" fill="#bca174"/>
      </> : kind==='afirmacao' ? <>
        <path d="M0 240V150Q130 66 250 150T640 115V240Z" fill="#302539"/>
        <path d="M0 240V190Q130 125 310 190T640 152V240Z" fill="#221b2e"/>
        <path d="M320 62Q326 107 360 132Q320 163 280 132Q314 107 320 62Z" fill="#bca174" fillOpacity=".12" stroke="#bca174" strokeOpacity=".72"/>
        <path d="M320 98Q324 116 342 120Q324 124 320 142Q316 124 298 120Q316 116 320 98Z" fill="#bca174"/>
      </> : kind==='conexao_arquetipica' ? <>
        <g stroke="#bca174" strokeWidth=".9">
          <path d="M250 218V102A70 70 0 0 1 390 102V218" opacity=".7"/>
          <path d="M262 218V102A58 58 0 0 1 378 102V218" opacity=".35"/>
          <ellipse cx="320" cy="112" rx="51" ry="23" transform="rotate(45 320 112)" opacity=".6"/>
          <ellipse cx="320" cy="112" rx="51" ry="23" transform="rotate(-45 320 112)" opacity=".6"/>
        </g>
        <path d="M320 96Q323 109 336 112Q323 115 320 128Q317 115 304 112Q317 109 320 96Z" fill="#bca174"/>
      </> : <>
        <path d="M0 240V175Q160 106 320 175T640 175V240Z" fill="#302539"/>
        <path d="M0 240V210Q160 162 320 210T640 210V240Z" fill="#221b2e"/>
        <g stroke="#bca174" strokeOpacity=".55"><ellipse cx="320" cy="172" rx="91" ry="17"/><ellipse cx="320" cy="172" rx="60" ry="11"/><path d="M320 172V73"/></g>
        <path d="M320 42Q323 57 338 60Q323 63 320 78Q317 63 302 60Q317 57 320 42Z" fill="#bca174"/>
      </>}
      <g className="mm-temple-mist"><path d="M-35 88Q130 26 290 90T675 68V105Q490 145 280 110T-35 128Z" fill={`url(#${veil})`}/><path d="M-35 166Q145 120 320 164T675 144V172Q490 206 320 181T-35 195Z" fill={`url(#${veil})`} opacity=".65"/></g>
    </svg>
  );
}
