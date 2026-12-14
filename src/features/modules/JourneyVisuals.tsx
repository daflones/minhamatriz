import { useId, type ReactNode } from 'react';
import { Sun, Moon, Sparkles, Infinity as InfinityIcon, Layers, BookOpen, Flower2 } from 'lucide-react';

export function JourneyWaves({wide=false}:{wide?:boolean}) {
  const id=useId();
  return <svg className={wide?'mm-journey-waves mm-journey-waves-wide':'mm-journey-waves'} viewBox="0 0 480 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+'-veil'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#a593b5" stopOpacity=".33"/><stop offset="1" stopColor="#49354f" stopOpacity="0"/></linearGradient>
      <linearGradient id={id+'-line'}><stop stopColor="#a593b5" stopOpacity="0"/><stop offset=".32" stopColor="#a593b5" stopOpacity=".7"/><stop offset=".67" stopColor="#bca174"/><stop offset="1" stopColor="#bca174" stopOpacity="0"/></linearGradient>
      <radialGradient id={id+'-light'}><stop stopColor="#f2ebdd" stopOpacity=".6"/><stop offset=".3" stopColor="#bca174" stopOpacity=".21"/><stop offset="1" stopColor="#bca174" stopOpacity="0"/></radialGradient>
    </defs>
    <g className="mm-journey-wave-drift">
      <path d="M-24 77 Q52 15 120 65T255 43T400 60T504 25V120H-24Z" fill={`url(#${id}-veil)`}/>
      <path d="M-24 88Q61 68 112 43T240 74T370 44T504 54V120H-24Z" fill="#a593b5" opacity=".09"/>
      {Array.from({length:5},(_,i)=><path key={i} d={`M-24 ${77+i*4} Q52 ${15+i*5} 120 ${65+i*3}T255 ${43+i*3}T400 ${60+i*3}T504 ${25+i*4}`} fill="none" stroke={`url(#${id}-line)`} strokeWidth={i===0?.95:.5} opacity={.8-i*.13}/>)}
      <ellipse cx="279" cy="48" rx="34" ry="17" fill={`url(#${id}-light)`}/>
      <ellipse cx="119" cy="64" rx="20" ry="9" fill={`url(#${id}-light)`}/>
    </g>
    {Array.from({length:45},(_,i)=><circle key={i} cx={(i*137.508+19)%480} cy={(i*31.71+7)%100} r={.3+(i%4)*.13} fill={i%3===0?'#bca174':'#a593b5'} opacity={.2+(i%5)*.09}/>)}
  </svg>;
}

export function JourneyMark({kind}:{kind:string}) {
  const Icon=kind==='matriz'?Sun:kind==='essencia'?Moon:kind==='jornada'?Sparkles:InfinityIcon;
  return <span className="mm-journey-medallion" aria-hidden="true"><span className="mm-journey-medallion-orbit"/><Icon strokeWidth={1.15}/></span>;
}

export function JourneyCardFrame({kind,highlight=false,owned=false,children}:{kind:string;highlight?:boolean;owned?:boolean;children:ReactNode}) {
  return <article className="mm-journey-card" data-kind={kind} data-highlight={highlight} data-owned={owned}>
    <div className="mm-journey-card-art" aria-hidden="true"><JourneyWaves/></div>
    <JourneyMark kind={kind}/>
    <div className="mm-journey-card-content">{children}</div>
  </article>;
}

export function JourneyDivider(){return <div className="mm-journey-divider" aria-hidden="true"><span/><span className="mm-journey-centelha"/><span/></div>}

export function JourneyBenefits(){
  return <div className="mm-journey-benefits">
    {[
      {Icon:InfinityIcon,title:'Acesso permanente',text:'Leia no seu tempo'},
      {Icon:Layers,title:'Leituras cumulativas',text:'Cada nível contempla o anterior'},
      {Icon:BookOpen,title:'Seu ritmo',text:'Aprofunde quando desejar'},
      {Icon:Flower2,title:'Integração',text:'Da descoberta à vivência'},
    ].map(({Icon,title,text})=><div key={title}><Icon strokeWidth={1.3} aria-hidden="true"/><div><p className="t-ui text-ivory">{title}</p><p className="t-caption text-lavender">{text}</p></div></div>)}
  </div>;
}
