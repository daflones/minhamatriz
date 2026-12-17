import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookOpen, ChevronRight, Layers, Clock } from 'lucide-react';
import { ARCANA } from '@domain/index';
import { useAuth } from '@/features/auth/auth-context';
import { Button } from '@/components/ui/button';

type LibraryData={arcanos:number[];recent:number[]};
const EMPTY='{"arcanos":[],"recent":[]}';
const EVENT='mm:library-change';
function subscribe(callback:()=>void){
  window.addEventListener(EVENT,callback);window.addEventListener('storage',callback);
  return()=>{window.removeEventListener(EVENT,callback);window.removeEventListener('storage',callback);};
}
function read(key:string|null){try{return key?localStorage.getItem(key)??EMPTY:EMPTY;}catch{return EMPTY;}}
function parse(raw:string):LibraryData{
  try{
    const v=JSON.parse(raw);
    const valid=(a:unknown)=>Array.isArray(a)?[...new Set(a.filter((n):n is number=>typeof n==='number'&&ARCANA.some(x=>x.id===n)))]:[];
    return {arcanos:valid(v.arcanos),recent:valid(v.recent).slice(0,8)};
  }catch{return {arcanos:[],recent:[]};}
}
function useLibrary(){
  const {user}=useAuth();
  const key=user?'mm:library:v1:'+user.id:null;
  const raw=useSyncExternalStore(subscribe,()=>read(key),()=>EMPTY);
  const data=useMemo(()=>parse(raw),[raw]);
  const [error,setError]=useState('');
  function update(fn:(d:LibraryData)=>LibraryData){
    if(!key)return;
    try{localStorage.setItem(key,JSON.stringify(fn(parse(read(key)))));setError('');window.dispatchEvent(new Event(EVENT));}
    catch{setError('Não foi possível guardar neste navegador.');}
  }
  return {user,key,data,error,update};
}
export function ArcanoLibraryActions({number}:{number:number}){
  const {key,data,error,update}=useLibrary();
  useEffect(()=>{
    if(!key)return;
    try{
      const old=parse(read(key));
      localStorage.setItem(key,JSON.stringify({...old,recent:[number,...old.recent.filter(n=>n!==number)].slice(0,8)}));
      window.dispatchEvent(new Event(EVENT));
    }catch{/* Reading does not depend on browser storage. */}
  },[key,number]);
  const saved=data.arcanos.includes(number);
  if(!key)return <Button asChild variant="outline"><Link to="/entrar"><Bookmark className="h-4 w-4"/> Entrar para salvar</Link></Button>;
  return <div className="flex flex-col items-start gap-2"><Button variant="outline" aria-pressed={saved} onClick={()=>update(d=>({...d,arcanos:saved?d.arcanos.filter(n=>n!==number):[...d.arcanos,number]}))}><Bookmark className={saved?'fill-gold text-gold':''}/>{saved?'Salvo na Minha Biblioteca':'Salvar na Minha Biblioteca'}</Button>{error&&<p role="alert" className="t-caption text-lavender">{error}</p>}</div>;
}
export function PersonalLibrary(){
  const {user,data,error,update}=useLibrary();
  return <section className="mm-editorial-panel rounded-2xl border p-5 sm:p-7" aria-label="Minha Biblioteca" data-tilt={4}>
    <p className="t-eyebrow text-gold">Meu acervo pessoal</p>
    <h2 className="t-h2 mt-2 text-ivory">Minha Biblioteca</h2>
    <p className="t-body mt-3 text-lavender">Guarde aquilo que encontrou significado em você.</p>
    {!user?<Button asChild className="mt-5"><Link to="/entrar">Entrar para guardar descobertas</Link></Button>:<>
      <div className="mm-library-section mt-6">
        <h3 className="t-card flex items-center gap-2 text-ivory"><Layers className="h-5 w-5 text-gold"/> Meus arcanos</h3>
        {!data.arcanos.length?<p className="t-caption mt-3 text-lavender">Nenhum arcano salvo ainda.</p>:<ul className="mt-3 grid gap-2">{data.arcanos.map(n=><li key={n} className="mm-library-item"><Link to={'/app/arquetipos/'+n}>{ARCANA.find(a=>a.id===n)?.name}<ChevronRight className="h-4 w-4"/></Link><Button variant="ghost" size="icon" aria-label={'Remover '+ARCANA.find(a=>a.id===n)?.name+' dos favoritos'} onClick={()=>update(d=>({...d,arcanos:d.arcanos.filter(x=>x!==n)}))}><Bookmark className="fill-gold text-gold"/></Button></li>)}</ul>}
        <Button asChild size="sm" variant="outline" className="mt-4"><Link to="/app/arquetipos">Explorar a coleção</Link></Button>
      </div>
      <div className="mm-library-section mt-6">
        <h3 className="t-card flex items-center gap-2 text-ivory"><Clock className="h-5 w-5 text-gold"/> Continue de onde parou</h3>
        {data.recent.length?<ul className="mt-3 grid gap-2">{data.recent.map(n=><li key={n} className="mm-library-item"><Link to={'/app/arquetipos/'+n}>{ARCANA.find(a=>a.id===n)?.name}<ChevronRight className="h-4 w-4"/></Link></li>)}</ul>:<p className="t-caption mt-3 text-lavender">Seus arcanos visitados aparecerão aqui.</p>}
        {data.recent.length>0&&<Button size="sm" variant="ghost" className="mt-2" onClick={()=>update(d=>({...d,recent:[]}))}>Limpar recentes</Button>}
      </div>
      <div className="mm-library-section mt-6"><h3 className="t-card flex items-center gap-2 text-ivory"><BookOpen className="h-5 w-5 text-gold"/> Leituras e práticas</h3><p className="t-caption mt-3 text-lavender">O acervo de leituras e práticas será ampliado junto à publicação dos conteúdos.</p></div>
      <p className="t-caption mt-5 text-lavender">Favoritos e recentes são separados por conta neste navegador. Ainda não são sincronizados entre dispositivos.</p>
      {error&&<p role="alert" className="t-caption text-ivory">{error}</p>}
    </>}
  </section>;
}
