import { useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Heart, Headphones, Waves, PenLine, Layers, Flame, Wind } from 'lucide-react';
import { arcanaById } from '@domain/index';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { ArchetypeCardFrame } from '@/features/modules/ArchetypeGallery';
import { BreathingCircle } from '@/components/geometria';

export function EnergyTile({value,label}: {value:number;label:string}) {
  return <div className="mm-visual-energy">
    <span className="t-caption text-lavender">{label}</span>
    <span className="t-matrix-number mm-visual-energy-number text-gold">{value}</span>
    <span className="t-caption text-ivory">{arcanaById(value).name}</span>
  </div>;
}

export function MemoryPreview({values}:{values:readonly number[]}) {
  return <div className="mm-visual-surface mm-visual-memory">
    <div className="mm-visual-header"><BookOpen className="h-5 w-5 text-gold"/><div><p className="t-eyebrow text-gold">Memórias da Alma</p><p className="t-caption text-lavender">Exemplo de chave kármica</p></div></div>
    <div className="mm-visual-energy-grid">{values.map((n,i)=><EnergyTile key={i} value={n} label={'Casa '+(['J','S','D'][i]??'')}/>)}</div>
    <div className="mm-visual-memory-topics">
      {['Memória simbólica','Padrões e aprendizados','Transmutação'].map(t=><span key={t}><span className="mm-visual-topic-dot"/>{t}</span>)}
    </div>
  </div>;
}
type Chapter={chapterIndex:number;ageStart:number;ageEnd:number;values:readonly number[]};
export function CyclePreview({chapters}:{chapters:readonly Chapter[]}) {
  const [index,setIndex]=useState(0);
  const c=chapters[index];
  if(!c)return null;
  return <div className="mm-visual-surface mm-visual-cycles">
    <div className="mm-visual-header"><LogoSymbol className="h-6 w-6 text-gold"/><div><p className="t-eyebrow text-gold">Roda da Vida</p><p className="t-caption text-lavender">Exemplo de mesa do ciclo</p></div></div>
    <div className="mm-visual-cycle-nav">
      <button type="button" aria-label="Capítulo anterior" disabled={index===0} onClick={()=>setIndex(i=>Math.max(0,i-1))}><ChevronLeft className="h-4 w-4"/></button>
      <div aria-live="polite" className="text-center"><p className="t-caption text-lavender">Capítulo {c.chapterIndex}</p><p className="t-h3 text-ivory">{c.ageStart} a {c.ageEnd} anos</p></div>
      <button type="button" aria-label="Próximo capítulo" disabled={index===chapters.length-1} onClick={()=>setIndex(i=>Math.min(chapters.length-1,i+1))}><ChevronRight className="h-4 w-4"/></button>
    </div>
    <div className="mm-visual-cycle-energies">{c.values.map((n,i)=><span key={i} className="t-matrix-number">{n}</span>)}</div>
    <div className="mm-visual-cycle-progress" aria-hidden="true">{chapters.map((ch,i)=><span key={ch.chapterIndex} data-active={i===index}/>)}</div>
  </div>;
}

export function ConnectionPreview({a,b,joint}:{a:number;b:number;joint:number}) {
  return <div className="mm-visual-surface mm-visual-connection">
    <div className="mm-visual-header"><Heart className="h-5 w-5 text-gold"/><div><p className="t-eyebrow text-gold">Conexão de Almas</p><p className="t-caption text-lavender">Duas matrizes de exemplo</p></div></div>
    <div className="mm-visual-bond">
      <div className="mm-visual-bond-person"><span className="t-caption text-lavender">Pessoa A</span><span className="t-matrix-number">{a}</span></div>
      <div className="mm-visual-bond-center"><span className="mm-visual-bond-line"/><span className="t-matrix-number">{joint}</span><span className="mm-visual-bond-line"/></div>
      <div className="mm-visual-bond-person"><span className="t-caption text-lavender">Pessoa B</span><span className="t-matrix-number">{b}</span></div>
    </div>
    <div className="text-center"><p className="t-caption text-gold">Essência do vínculo</p><p className="t-h3 mt-1 text-ivory">{arcanaById(joint).name}</p></div>
    <div className="mm-visual-memory-topics"><span>Dinâmica do vínculo</span><span>Aprendizados compartilhados</span></div>
  </div>;
}

const practices=[
  {kind:'meditacao',title:'Meditações',text:'Contemple as energias das posições da sua matriz e reserve um momento de presença.',Icon:Headphones,word:'Presença'},
  {kind:'mantra',title:'Mantras',text:'Explore sons e repetições como formas de conexão simbólica com as energias.',Icon:Waves,word:'Ressonância'},
  {kind:'afirmacao',title:'Afirmações',text:'Reflita sobre novas atitudes e formas de integrar suas descobertas ao cotidiano.',Icon:PenLine,word:'Intenção'},
  {kind:'conexao_arquetipica',title:'Conexão Arquetípica',text:'Aproxime-se dos símbolos e da representação artística de cada energia.',Icon:Layers,word:'Contemplação'},
  {kind:'ritual',title:'Rituais',text:'Gestos simbólicos de intenção e passagem para acompanhar sua jornada.',Icon:Flame,word:'Integração'},
  {kind:'respiracao',title:'Respirações',text:'Pausas conscientes para cultivar presença e contemplação.',Icon:Wind,word:'Respire'},
] as const;

export function TemplePreview({energy}:{energy:number}) {
  const [active,setActive]=useState(0);
  const p=practices[active]!;
  return <div className="mm-visual-temple">
    <div className="mm-visual-temple-options" role="group" aria-label="Conheça as práticas do Templo Interior">
      {practices.map(({kind,title,Icon},i)=><button key={kind} type="button" aria-pressed={active===i} onClick={()=>setActive(i)}><Icon className="h-5 w-5 shrink-0"/><span>{title}</span><ChevronRight className="ml-auto h-4 w-4 shrink-0"/></button>)}
    </div>
    <div className="mm-visual-temple-stage" data-practice={p.kind}>
      <div className="mm-visual-temple-atmosphere" aria-hidden="true"/>
      <div className="mm-visual-temple-content">
        <p className="t-eyebrow text-gold">Templo Interior</p>
        <div className="mm-visual-temple-focus" aria-hidden="true">
          {p.kind==='conexao_arquetipica'?<div className="mm-visual-temple-card"><ArchetypeCardFrame number={energy}/></div>:p.kind==='respiracao'?<BreathingCircle size={150}/>:p.kind==='mantra'?<div className="mm-visual-wave">{Array.from({length:31},(_,i)=><span key={i} style={{height:(12+Math.abs(Math.sin(i*.75))*Math.sin((i+1)/32*Math.PI)*78)+'%',animationDelay:(i*.045)+'s'}}/>)}</div>:p.kind==='afirmacao'?<div className="mm-visual-intention"><span>“</span><p className="t-h2 text-ivory">Intenção</p><span>”</span></div>:p.kind==='ritual'?<div className="mm-visual-candle"><span/><i/></div>:<div className="mm-visual-meditation"><Headphones className="h-14 w-14 text-gold"/><div className="mm-visual-meditation-line"/><span className="t-caption text-lavender">Um momento de presença</span></div>}
        </div>
        <p className="t-h2 text-ivory" aria-live="polite">{p.title}</p>
        <p className="t-body mt-3 max-w-md text-lavender">{p.text}</p>
        <p className="t-caption mt-5 text-gold">Prévia da experiência · {p.word}</p>
      </div>
    </div>
  </div>;
}
