import * as React from 'react';
import { BookOpen, Maximize2, Minimize2, Settings2, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

type Preferences = { reading: 'normal' | 'large'; sound: boolean; volume: number };
const KEY = 'mm:experience:v1';
const defaults: Preferences = { reading:'normal', sound:false, volume:65 };
function initial(): Preferences {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { reading: v?.reading === 'large' ? 'large' : 'normal', sound: false, volume: typeof v?.volume === 'number' && Number.isFinite(v.volume) ? Math.max(0, Math.min(100,v.volume)) : 65 };
  } catch { return defaults; }
}
export function useExperience(pathname: string) {
  const [prefs, setPrefs] = React.useState(initial);
  const [focus, setFocus] = React.useState(false);
  const [soundStatus,setSoundStatus] = React.useState('Som desativado');
  const [soundBusy,setSoundBusy] = React.useState(false);
  const volumeRef = React.useRef(prefs.volume);
  volumeRef.current = prefs.volume;
  const audio = React.useRef<AudioContext | null>(null);
  const previous = React.useRef(pathname);
  const allowed = /^\/app\/(essencia|jornada|memorias|ciclos|arquetipos|templo|diario)(\/|$)/.test(pathname);
  const immersive = allowed && focus;
  React.useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({reading:prefs.reading,volume:prefs.volume})); } catch { /* preferences are optional */ }
  }, [prefs.reading,prefs.volume]);
  React.useEffect(() => { setFocus(false); }, [pathname]);
  const play = React.useCallback((kind: string = 'navigation') => {
    const ctx = audio.current;
    if (!ctx || ctx.state !== 'running' || document.hidden) return false;
    if(volumeRef.current===0)return true;
    const patterns: Record<string, {notes:number[]; gap:number; duration:number}> = {
      welcome:{notes:[392,523.25,659.25],gap:.19,duration:1.15},
      navigation:{notes:[523.25,659.25],gap:.07,duration:.35},
      card:{notes:[440,659.25,783.99],gap:.10,duration:.65},
      saved:{notes:[523.25,783.99],gap:.09,duration:.5},
      oracle:{notes:[392,587.33,659.25],gap:.15,duration:.8},
      connection:{notes:[349.23,440,523.25],gap:.18,duration:.9},
      temple:{notes:[261.63,392,523.25],gap:.22,duration:1.3},
    };
    const p=patterns[kind]??patterns.navigation!;
    const t=ctx.currentTime;
    p.notes.forEach((frequency,i)=>{
      const start=t+i*p.gap;
      for(const [ratio,level] of [[1,1],[2.01,.13],[3.02,.035]] as const){
        const osc=ctx.createOscillator(), gain=ctx.createGain();
        osc.type='sine'; osc.frequency.value=frequency*ratio;
        const peak=.105*level*volumeRef.current/100;
        gain.gain.setValueAtTime(0,start);
        gain.gain.linearRampToValueAtTime(Math.max(.00001,peak),start+.035);
        gain.gain.exponentialRampToValueAtTime(.000001,start+p.duration);
        osc.connect(gain);gain.connect(ctx.destination);
        osc.start(start);osc.stop(start+p.duration+.02);
        osc.onended=()=>{osc.disconnect();gain.disconnect();};
      }
    });
    return true;
  },[]);
  async function enableOrTest() {
    if(soundBusy)return;
    setSoundBusy(true);setSoundStatus('Preparando áudio…');
    try {
      const AudioCtor=window.AudioContext ?? (window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
      if(!AudioCtor)throw new Error('unsupported');
      const ctx=audio.current??new AudioCtor();
      audio.current=ctx;
      // Resume directly from the trusted click; don't silently swallow autoplay failures.
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try { await Promise.race([ctx.resume(),new Promise<never>((_,reject)=>{timeout=setTimeout(()=>reject(new Error('timeout')),2500);})]); }
      finally { if(timeout!==undefined)clearTimeout(timeout); }
      if(ctx.state!=='running')throw new Error('blocked');
      setPrefs(p=>({...p,sound:true}));
      setSoundStatus(volumeRef.current===0?'Som ativado — volume em zero.':'Áudio liberado. Teste enviado aos alto-falantes.');
      play('welcome');
    }catch{setPrefs(p=>({...p,sound:false}));setSoundStatus('Não foi possível ativar o áudio. Verifique o navegador e tente novamente.');}
    finally{setSoundBusy(false);}
  }
  function disableSound(){
    setPrefs(p=>({...p,sound:false}));setSoundStatus('Som desativado');void audio.current?.suspend().catch(()=>{});
  }
  React.useEffect(()=>{
    if(previous.current!==pathname && prefs.sound && !pathname.startsWith('/app/matriz')){
      const kind=/^\/app\/arquetipos\/\d+$/.test(pathname)?'card':pathname.startsWith('/app/conexoes/')?'connection':pathname==='/app/templo'?'temple':'navigation';
      if(!play(kind))setSoundStatus('Áudio suspenso. Use Ouvir teste para reativá-lo.');
    }
    previous.current=pathname;
  },[pathname,prefs.sound,play]);
  React.useEffect(()=>{
    if(!prefs.sound)return;
    const handler=(event:Event)=>{if(!pathname.startsWith('/app/matriz'))play((event as CustomEvent<string>).detail);};
    window.addEventListener('mm:experience-sound',handler);
    return()=>window.removeEventListener('mm:experience-sound',handler);
  },[prefs.sound,pathname,play]);
  React.useEffect(() => () => { if(audio.current) void audio.current.close().catch(()=>{}); audio.current = null; },[]);
  React.useEffect(() => {
    if (!immersive) return;
    const exit = (e: KeyboardEvent) => { if(e.key==='Escape') setFocus(false); };
    window.addEventListener('keydown',exit);
    return ()=>window.removeEventListener('keydown',exit);
  },[immersive]);
  return { prefs, setPrefs, immersive, allowed, toggleFocus:()=>setFocus(v=>!v), enableOrTest, disableSound, soundStatus, soundBusy };
}
export function ExperienceControls({ experience:e }: { experience: ReturnType<typeof useExperience> }) {
  return <>
    {e.allowed && <Button type="button" variant="ghost" size="icon" aria-label={e.immersive?'Sair do modo imersivo':'Ativar modo imersivo'} title={e.immersive?'Sair do modo imersivo':'Modo imersivo'} aria-pressed={e.immersive} onClick={e.toggleFocus}>{e.immersive?<Minimize2 className="h-5 w-5"/>:<Maximize2 className="h-5 w-5"/>}</Button>}
    <Dialog><DialogTrigger asChild><Button variant="ghost" size="icon" aria-label="Preferências de experiência" title="Preferências de experiência"><Settings2 className="h-5 w-5"/></Button></DialogTrigger>
      <DialogContent><DialogHeader><DialogTitle>Seu espaço, seu ritmo</DialogTitle><DialogDescription>Personalize o conforto da leitura e o som neste navegador.</DialogDescription></DialogHeader>
        <div className="mm-experience-settings">
          <label><span className="flex items-center gap-2 t-ui text-ivory"><BookOpen className="h-4 w-4 text-gold"/> Texto das leituras</span><select value={e.prefs.reading} onChange={v=>e.setPrefs(p=>({...p,reading:v.target.value==='large'?'large':'normal'}))}><option value="normal">Original</option><option value="large">Ampliado</option></select></label>
          <div className="flex flex-wrap items-center justify-between gap-3"><span className="flex items-center gap-2 t-ui text-ivory"><Volume2 className="h-4 w-4 text-gold"/> Identidade sonora</span><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" disabled={e.soundBusy} onClick={()=>void e.enableOrTest()}>{e.prefs.sound?'Ouvir teste':'Ativar som e testar'}</Button>{e.prefs.sound&&<Button size="sm" variant="ghost" onClick={e.disableSound}>Desativar</Button>}</div></div>
          <label><span className="t-caption text-lavender">Volume · {e.prefs.volume}%</span><input type="range" min="0" max="100" step="5" aria-label="Volume da identidade sonora" value={e.prefs.volume} onChange={v=>e.setPrefs(p=>({...p,volume:Number(v.target.value)}))} className="accent-gold"/></label>
          <p role="status" className="t-caption text-gold">{e.soundStatus}</p>
          <p className="t-caption text-lavender">O som começa apenas com sua autorização e fica desativado ao recarregar. A revelação da matriz não é afetada.</p>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}
