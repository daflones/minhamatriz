import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Star, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const MODULES = [
  ['/app','Meu Universo','Início'], ['/app/matriz','Minha Matriz','Mapa e posições'],
  ['/app/essencia','Minha Essência','Leituras'], ['/app/jornada','Minha Jornada','Leituras'],
  ['/app/memorias','Memórias da Alma','Bagagem simbólica'], ['/app/ciclos','Roda da Vida','Ciclos'],
  ['/app/conexoes','Conexões','Vínculos'], ['/app/arquetipos','Conexão Arquetípica','Coleção das 22 energias'],
  ['/app/templo','Templo Interior','Meditações, mantras e práticas'], ['/app/diario','Meu Diário','Escrita pessoal'],
  ['/app/oraculo','Seu Oráculo','Perguntas e reflexões'], ['/app/perfil','Perfil','Conta e privacidade'],
] as const;
const KEY='mm:favorite-modules:v1';
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function readFavorites(): string[] {
  try {const value=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(value)?value.filter(x=>MODULES.some(m=>m[0]===x)):[];} catch {return [];}
}
export function ModuleSearch() {
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState('');
  const [favorites,setFavorites]=useState(readFavorites);
  const [onlyFavorites,setOnlyFavorites]=useState(false);
  const filtered=MODULES.filter(m=>(!onlyFavorites||favorites.includes(m[0]))&&normalize(m.join(' ')).includes(normalize(query.trim())));
  function toggle(path:string) {
    const next=favorites.includes(path)?favorites.filter(x=>x!==path):[...favorites,path];
    setFavorites(next);
    try{localStorage.setItem(KEY,JSON.stringify(next));}catch{/* optional */}
  }
  return <Dialog open={open} onOpenChange={v=>{setOpen(v);if(!v){setQuery('');setOnlyFavorites(false);}}}>
    <DialogTrigger asChild><Button variant="ghost" size="icon" aria-label="Buscar ambientes" title="Buscar ambientes"><Search className="h-5 w-5"/></Button></DialogTrigger>
    <DialogContent>
      <DialogHeader><DialogTitle>Explore seu universo</DialogTitle><DialogDescription>Encontre os ambientes da plataforma ou guarde atalhos neste navegador.</DialogDescription></DialogHeader>
      <input autoFocus aria-label="Buscar ambientes" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por nome..." className="mm-module-search-input mt-4 w-full rounded-xl border border-line bg-obsidian-sunken px-4 py-3 text-ivory"/>
      <div className="my-3 flex flex-wrap gap-2"><Button size="sm" variant={onlyFavorites?'ghost':'secondary'} onClick={()=>setOnlyFavorites(false)}>Todos</Button><Button size="sm" variant={onlyFavorites?'secondary':'ghost'} onClick={()=>setOnlyFavorites(true)}><Star className="h-4 w-4"/> Favoritos</Button></div>
      <ul className="mm-module-search-results">{filtered.map(([path,title,desc])=><li key={path}><Link to={path} onClick={()=>setOpen(false)}><div><p className="t-ui text-ivory">{title}</p><p className="t-caption text-lavender">{desc}</p></div><ArrowRight className="h-4 w-4 text-lavender"/></Link><Button variant="ghost" size="icon" aria-label={(favorites.includes(path)?'Remover dos favoritos: ':'Favoritar: ')+title} aria-pressed={favorites.includes(path)} onClick={()=>toggle(path)}><Star className={'h-4 w-4 '+(favorites.includes(path)?'fill-gold text-gold':'text-lavender')}/></Button></li>)}</ul>
      {!filtered.length&&<p className="t-body py-5 text-center text-lavender">Nenhum ambiente encontrado.</p>}
    </DialogContent>
  </Dialog>;
}
