import { useId, useRef, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { LogoSymbol } from '@/components/brand/LogoSymbol';
import { LogoWordmark } from '@/components/brand/LogoWordmark';

/** Card institucional, sem qualquer dado da conta ou da matriz. */
export function InstitutionalShare() {
  const artwork = useRef<SVGSVGElement>(null);
  const gradient = useId();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  async function download() {
    if(!artwork.current || busy) return;
    setBusy(true);setError('');
    let source='';
    try {
      const copy=artwork.current.cloneNode(true) as SVGSVGElement;
      copy.setAttribute('xmlns','http://www.w3.org/2000/svg');
      copy.setAttribute('width','1080');copy.setAttribute('height','1920');
      source=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'}));
      const img=new Image();
      await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('Imagem indisponível'));img.src=source;});
      const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
      const ctx=canvas.getContext('2d');if(!ctx) throw new Error('Canvas indisponível');
      ctx.drawImage(img,0,0,1080,1920);
      const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob) throw new Error('Não foi possível criar a imagem');
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='minha-matriz-existe-mais-em-mim.png';document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch {setError('Não foi possível exportar o card neste navegador. Tente novamente.');}
    finally {if(source)URL.revokeObjectURL(source);setBusy(false);}
  }
  return <Dialog><DialogTrigger asChild><Button variant="outline"><Share2 className="h-4 w-4"/> Compartilhar uma descoberta</Button></DialogTrigger>
    <DialogContent><DialogHeader><DialogTitle>Um encontro comigo</DialogTitle><DialogDescription>Um card institucional para seus Stories. Nenhuma informação pessoal será incluída.</DialogDescription></DialogHeader>
      <svg ref={artwork} viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg" className="mm-share-art" role="img" aria-label="Card Existe mais em mim">
        <defs><radialGradient id={gradient}><stop stopColor="#49354f"/><stop offset="1" stopColor="#191521"/></radialGradient></defs>
        <rect width="1080" height="1920" fill="#191521"/><rect width="1080" height="1920" fill={`url(#${gradient})`}/>
        <rect x="52" y="52" width="976" height="1816" rx="42" fill="none" stroke="#bca174" strokeOpacity=".7" strokeWidth="2"/>
        {Array.from({length:220},(_,i)=><circle key={i} cx={65+(i*137.51)%950} cy={70+(i*79.73)%1770} r={.45+i%5*.45} fill={i%4===0?'#bca174':'#a593b5'} opacity={.15+i%6*.08}/>)}
        <svg x="400" y="345" width="280" height="280" viewBox="0 0 100 100" color="#bca174"><LogoSymbol strokeWidth={1.25}/></svg>
        <text x="540" y="768" textAnchor="middle" fill="#bca174" fontFamily="sans-serif" letterSpacing="8" fontSize="26">UM ENCONTRO COMIGO</text>
        <text x="540" y="950" textAnchor="middle" fill="#f2ebdd" fontFamily="Georgia,serif" fontSize="111">Existe mais</text>
        <text x="540" y="1080" textAnchor="middle" fill="#bca174" fontFamily="Georgia,serif" fontStyle="italic" fontSize="128">em mim.</text>
        <path d="M410 1210H670" stroke="#bca174" strokeOpacity=".5" strokeWidth="2"/>
        <svg x="300" y="1445" width="480" height="66" viewBox="0 0 852 117" color="#f2ebdd"><LogoWordmark/></svg>
        <text x="540" y="1570" textAnchor="middle" fill="#bca174" fontFamily="sans-serif" letterSpacing="6" fontSize="22">O UNIVERSO EM VOCÊ</text>
      </svg>
      <Button className="mt-4 w-full" onClick={()=>void download()} disabled={busy}><Download/>{busy?'Preparando imagem…':'Salvar PNG · Stories'}</Button>
      {error&&<p role="alert" className="t-caption mt-2 text-ivory">{error}</p>}
    </DialogContent>
  </Dialog>;
}
