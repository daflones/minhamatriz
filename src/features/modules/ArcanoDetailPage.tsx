import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { ARCANA, arcanaRoman } from '@domain/index';
import { ArchetypeCardFrame } from './ArchetypeGallery';
import { ArcanoLibraryActions } from './PersonalLibrary';
import { Button } from '@/components/ui/button';
import { ContentPending, EmptyState } from '@/components/ui/feedback';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

/** A coleção global terá uma obra oficial por energia. Sem variantes ou conteúdo fictício. */
export function ArcanoDetailPage(){
  const {id}=useParams<{id:string}>();
  const {pathname}=useLocation();
  const base=pathname.startsWith('/app')?'/app/arquetipos':'/arquetipos';
  const index=ARCANA.findIndex(a=>a.id===Number(id));
  const arcana=ARCANA[index];
  if(!arcana)return <EmptyState title="Arcano inexistente" action={<Button asChild><Link to={base}>Voltar à coleção</Link></Button>}/>;
  const prev=ARCANA[(index+ARCANA.length-1)%ARCANA.length]!;
  const next=ARCANA[(index+1)%ARCANA.length]!;
  return <article className="mm-arcano-detail mx-auto flex w-full max-w-5xl flex-col gap-6">
    <nav className="flex flex-wrap items-center justify-between gap-2" aria-label="Navegação da coleção">
      <Button asChild variant="ghost" size="sm"><Link to={base}><ArrowLeft/> Conexão Arquetípica</Link></Button>
      <div className="flex gap-1">
        <Button asChild variant="outline" size="icon"><Link to={base+'/'+prev.id} aria-label={'Arcano anterior: '+prev.name}><ChevronLeft/></Link></Button>
        <Button asChild variant="outline" size="icon"><Link to={base+'/'+next.id} aria-label={'Próximo arcano: '+next.name}><ChevronRight/></Link></Button>
      </div>
    </nav>
    <div className="mm-arcano-detail-grid">
      <div className="mm-arcano-display">
        <Dialog key={arcana.id}><DialogTrigger asChild><button type="button" className="mm-arcano-art-button" aria-label="Ampliar moldura da carta"><ArchetypeCardFrame number={arcana.id}/><span><Maximize2 className="h-4 w-4"/> Ampliar carta</span></button></DialogTrigger>
          <DialogContent><DialogHeader><DialogTitle>{arcana.name}</DialogTitle><DialogDescription>Moldura provisória. Obra oficial em preparação.</DialogDescription></DialogHeader><div className="mm-arcano-enlarged"><ArchetypeCardFrame number={arcana.id}/></div></DialogContent>
        </Dialog>
      </div>
      <div className="min-w-0">
        <p className="t-eyebrow text-gold">Arcano {arcanaRoman(arcana.id)} · {index+1} de {ARCANA.length}</p>
        <h1 className="t-h1 mt-3 text-ivory">{arcana.name}</h1>
        <p className="t-body mt-3 text-lavender">Conexão Arquetípica</p>
        <div className="mt-5"><ArcanoLibraryActions number={arcana.id}/></div>
        <div className="mt-6"><ContentPending title="Obra e leitura em preparação" description="A ilustração oficial e o conteúdo editorial deste arcano serão apresentados aqui após sua publicação."/></div>
      </div>
    </div>
  </article>;
}
