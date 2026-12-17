import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays, ChevronLeft, ChevronRight, Download, PenLine, Search, ShieldCheck, Star, Trash2 } from 'lucide-react';
import { useAuth } from '@/features/auth/auth-context';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { CentelhaLoading } from '@/components/ui/feedback';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type Entry = { id: string; body: string; mood: number | null; created_at: string; updated_at: string };
const FIELDS = 'id,body,mood,created_at,updated_at';
const PAGE = 50;
const MOODS = ['Muito difícil','Difícil','Neutro','Bom','Muito bom'];
const dayKey = (date: Date) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');

export function JournalPage() {
  const { user, loading, configured } = useAuth();
  if (loading) return <CentelhaLoading message="Preparando seu diário…"/>;
  if (!user || !configured || !supabase) return <div className="mm-editorial-panel mx-auto max-w-xl rounded-2xl border p-8 text-center">
    <ShieldCheck className="mx-auto mb-4 h-8 w-8 text-gold" />
    <h1 className="t-h1 text-ivory">Seu espaço pessoal</h1>
    <p className="t-body mt-4 text-lavender">{configured?'Entre na sua conta para acessar e guardar suas páginas.':'O diário da conta está indisponível neste ambiente.'}</p>
    {configured && <Button asChild className="mt-5"><Link to="/entrar">Entrar na minha conta</Link></Button>}
  </div>;
  // A troca de conta desmonta toda a interface, inclusive rascunhos e resultados.
  return <AccountJournal key={user.id} userId={user.id} />;
}

function AccountJournal({userId}: {userId:string}) {
  const [entries,setEntries]=useState<Entry[]>([]);
  const [text,setText]=useState('');
  const [mood,setMood]=useState<number|null>(null);
  const [editing,setEditing]=useState<string|null>(null);
  const [query,setQuery]=useState('');
  const [date,setDate]=useState('');
  const [month,setMonth]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1));
  const [showCalendar,setShowCalendar]=useState(false);
  const [favoritesOnly,setFavoritesOnly]=useState(false);
  const favoriteKey='mm:journal-favorites:v1:'+userId;
  const [favorites,setFavorites]=useState<string[]>(()=>{
    try {const v=JSON.parse(localStorage.getItem(favoriteKey)||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'):[];}catch{return [];}
  });
  const [pendingDelete,setPendingDelete]=useState<Entry|null>(null);
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [limit,setLimit]=useState(PAGE);
  const [hasMore,setHasMore]=useState(false);
  const [revision,setRevision]=useState(0);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [legacyPresent]=useState(()=>{try{return localStorage.getItem('mm:diario')!==null;}catch{return false;}});
  useEffect(()=>{
    let live=true;
    setLoading(true);setError('');
    void (async()=>{
      try {
        const loaded:Entry[]=[];
        for(let offset=0;offset<=limit;offset+=PAGE){
          const take=Math.min(PAGE,limit+1-offset);
          const {data,error:failure}=await supabase!.from('journal_entries').select(FIELDS).eq('user_id',userId)
            .order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+take-1);
          if(!live)return;
          if(failure)throw failure;
          loaded.push(...((data??[]) as Entry[]));
          if((data?.length??0)<take)break;
        }
        if(!live)return;
        setHasMore(loaded.length>limit);setEntries(loaded.slice(0,limit));
      }catch{if(live)setError('Não foi possível carregar suas páginas. Tente novamente.');}
      finally{if(live)setLoading(false);}
    })();
    return()=>{live=false;};
  },[userId,limit,revision]);
  function reset(){setText('');setMood(null);setEditing(null);}
  function toggleFavorite(id:string){
    const next=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];
    setFavorites(next);
    try{localStorage.setItem(favoriteKey,JSON.stringify(next));}catch{setNotice('Favorito disponível nesta sessão.');}
  }
  async function save(event:FormEvent){
    event.preventDefault();if(busy||loading||!text.trim())return;
    setBusy(true);setError('');setNotice('');
    try{
      const fields={body:text.trim(),mood};
      const request=editing
        ? supabase!.from('journal_entries').update({...fields,updated_at:new Date().toISOString()}).eq('id',editing).eq('user_id',userId)
        : supabase!.from('journal_entries').insert({...fields,user_id:userId});
      const {data,error:failure}=await request.select(FIELDS).single();
      if(failure||!data)throw failure??new Error('save');
      reset();setNotice(editing?'Página atualizada.':'Sua página foi guardada.');setRevision(v=>v+1);
      window.dispatchEvent(new CustomEvent('mm:experience-sound',{detail:'saved'}));
    }catch{setError('Não foi possível guardar a página. Seu texto continua no editor.');}
    finally{setBusy(false);}
  }
  async function remove(){
    if(!pendingDelete||busy)return;
    setBusy(true);setError('');setNotice('');
    try{
      const id=pendingDelete.id;
      const {data,error:failure}=await supabase!.from('journal_entries').delete().eq('id',id).eq('user_id',userId).select('id').single();
      if(failure||!data)throw failure??new Error('delete');
      if(editing===id)reset();
      const next=favorites.filter(x=>x!==id);setFavorites(next);
      try{localStorage.setItem(favoriteKey,JSON.stringify(next));}catch{/* optional */}
      setPendingDelete(null);setNotice('Página excluída.');setRevision(v=>v+1);
    }catch{setError('Não foi possível excluir a página.');}
    finally{setBusy(false);}
  }
  const filtered=entries.filter(e=>(!query.trim()||normalize(e.body).includes(normalize(query.trim())))&&(!date||dayKey(new Date(e.created_at))===date)&&(!favoritesOnly||favorites.includes(e.id)));
  function exportPages(){
    const payload=filtered.map(e=>new Date(e.created_at).toLocaleString('pt-BR')+(e.mood?' · '+MOODS[e.mood-1]:'')+'\n\n'+e.body).join('\n\n────────────\n\n');
    const url=URL.createObjectURL(new Blob([payload],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='meu-diario-minha-matriz.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const calendarDays=Array.from({length:new Date(month.getFullYear(),month.getMonth()+1,0).getDate()},(_,i)=>new Date(month.getFullYear(),month.getMonth(),i+1));
  return <div className="mm-journal mx-auto flex w-full max-w-4xl flex-col gap-6">
    <header><p className="t-eyebrow text-gold">Diário da Jornada</p><h1 className="t-h1 mt-2 text-ivory">As páginas da sua história.</h1><p className="t-body mt-3 text-lavender">Um espaço para escrever no seu ritmo. Suas páginas ficam vinculadas à sua conta.</p></header>
    {legacyPresent&&<p className="t-caption rounded-xl border border-line p-3 text-lavender">Há um registro local da versão anterior neste navegador. Ele não foi importado nem apagado, pois sua titularidade não pode ser confirmada automaticamente.</p>}
    <form onSubmit={save} className="mm-journal-paper flex flex-col gap-4 rounded-2xl border p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="t-eyebrow flex items-center gap-2 text-gold"><PenLine className="h-4 w-4"/>{editing?'Editar página':'Nova página'}</p><time className="t-caption text-lavender">{new Date(editing?entries.find(e=>e.id===editing)?.created_at??Date.now():Date.now()).toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'})}</time></div>
      <label htmlFor="journal-body" className="sr-only">Texto da página</label>
      <textarea id="journal-body" value={text} onChange={e=>setText(e.target.value)} rows={8} placeholder="O que está vivo em você hoje?" className="mm-journal-input w-full rounded-xl p-4 text-ivory placeholder:text-lavender/60" disabled={busy}/>
      <fieldset><legend className="t-caption mb-2 text-lavender">Como você se sente hoje? (opcional)</legend><div className="mm-journal-moods">{MOODS.map((m,i)=><button key={m} type="button" disabled={busy} aria-pressed={mood===i+1} onClick={()=>setMood(mood===i+1?null:i+1)}>{m}</button>)}</div></fieldset>
      <div className="flex flex-wrap justify-end gap-2">{editing&&<Button type="button" variant="outline" onClick={reset} disabled={busy}>Cancelar edição</Button>}<Button type="submit" disabled={busy||loading||!text.trim()}>{busy?'Guardando…':editing?'Salvar alterações':'Guardar página'}</Button></div>
    </form>
    {notice&&<p role="status" className="t-caption text-gold">{notice}</p>}
    {error&&<div role="alert" className="mm-editorial-panel rounded-lg border p-3 text-ivory">{error} <Button variant="link" onClick={()=>setRevision(v=>v+1)}>Atualizar páginas</Button></div>}
    <section className="mm-editorial-panel rounded-2xl border p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="t-h3 flex items-center gap-2 text-ivory"><BookOpen className="h-5 w-5 text-gold"/> Minhas páginas</h2><Button size="sm" variant="outline" onClick={exportPages} disabled={!filtered.length||loading}><Download/> Exportar páginas exibidas</Button></div>
      <div className="mm-journal-filter mt-4"><label className="mm-journal-search"><Search className="h-4 w-4 text-gold"/><input aria-label="Pesquisar páginas carregadas" placeholder="Buscar nas páginas…" value={query} onChange={e=>setQuery(e.target.value)}/></label><Button variant={showCalendar?'secondary':'outline'} aria-expanded={showCalendar} onClick={()=>setShowCalendar(v=>!v)}><CalendarDays/> Calendário</Button><Button variant={favoritesOnly?'secondary':'outline'} aria-pressed={favoritesOnly} onClick={()=>setFavoritesOnly(v=>!v)}><Star/> Favoritas</Button></div>
      {showCalendar&&<div className="mm-journal-calendar">
        <div className="flex items-center justify-between gap-3"><Button variant="ghost" size="icon" aria-label="Mês anterior" onClick={()=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()-1,1))}><ChevronLeft/></Button><p className="t-card capitalize text-ivory">{month.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</p><Button variant="ghost" size="icon" aria-label="Próximo mês" onClick={()=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()+1,1))}><ChevronRight/></Button></div>
        <div className="mm-journal-calendar-grid">{['D','S','T','Q','Q','S','S'].map((d,i)=><span key={'week'+i} className="text-lavender">{d}</span>)}{Array.from({length:month.getDay()},(_,i)=><span key={'blank'+i}/>)}{calendarDays.map(d=>{const key=dayKey(d);const marked=entries.some(e=>dayKey(new Date(e.created_at))===key);return <button key={key} type="button" aria-pressed={date===key} aria-label={d.toLocaleDateString('pt-BR')+(marked?' — com páginas carregadas':'')} data-marked={marked} onClick={()=>setDate(date===key?'':key)}>{d.getDate()}</button>})}</div>
        <p className="t-caption mt-2 text-lavender">Os pontos marcam datas das páginas carregadas.</p>
      </div>}
      {date&&<Button variant="link" size="sm" onClick={()=>setDate('')}>Limpar filtro de data ({date})</Button>}
      {loading?<CentelhaLoading compact message="Reunindo suas páginas…"/>:<p className="t-caption my-4 text-lavender">{filtered.length+' de '+entries.length+' páginas carregadas'}</p>}
      <ul className="space-y-3">{filtered.map(e=><li key={e.id} className="mm-journal-entry rounded-xl border border-line p-4" data-tilt={4}><div className="flex flex-wrap items-center justify-between gap-2"><div><time className="t-caption text-lavender">{new Date(e.created_at).toLocaleString('pt-BR')}</time>{e.mood&&<p className="t-caption mt-1 text-gold">{MOODS[e.mood-1]}</p>}</div><div className="flex gap-1"><Button size="icon" variant="ghost" aria-label="Favoritar página" aria-pressed={favorites.includes(e.id)} onClick={()=>toggleFavorite(e.id)}><Star className={favorites.includes(e.id)?'fill-gold text-gold':'text-lavender'}/></Button><Button size="icon" variant="ghost" aria-label="Editar página" disabled={busy||!!editing||!!text.trim()} onClick={()=>{setEditing(e.id);setText(e.body);setMood(e.mood);document.getElementById('journal-body')?.focus();}}><PenLine/></Button><Button size="icon" variant="ghost" aria-label="Excluir página" disabled={busy} onClick={()=>setPendingDelete(e)}><Trash2/></Button></div></div><p className="t-body mt-3 whitespace-pre-wrap break-words text-ivory">{e.body}</p></li>)}</ul>
      {!loading&&!filtered.length&&<p className="t-body py-6 text-center text-lavender">{entries.length?'Nenhuma página corresponde aos filtros.':'A primeira página espera por você.'}</p>}
      {hasMore&&<Button className="mt-4 w-full" variant="outline" disabled={loading} onClick={()=>setLimit(v=>v+PAGE)}>Carregar mais páginas</Button>}
    </section>
    <Dialog open={!!pendingDelete} onOpenChange={v=>{if(!v&&!busy)setPendingDelete(null);}}><DialogContent><DialogHeader><DialogTitle>Excluir esta página?</DialogTitle><DialogDescription>Esta ação remove a anotação da sua conta e não pode ser desfeita pelo diário.</DialogDescription></DialogHeader><div className="mt-4 flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={busy} onClick={()=>setPendingDelete(null)}>Cancelar</Button><Button variant="destructive" disabled={busy} onClick={()=>void remove()}>{busy?'Excluindo…':'Excluir página'}</Button></div>{error&&<p role="alert" className="t-caption text-ivory">{error}</p>}</DialogContent></Dialog>
  </div>;
}
