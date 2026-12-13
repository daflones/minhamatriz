import * as React from 'react';
import { BookOpen, Maximize2, Minimize2, Settings2, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

type Preferences = { atmosphere: 'full' | 'quiet'; reading: 'normal' | 'large'; sound: boolean };
const KEY = 'mm:experience:v1';
const defaults: Preferences = { atmosphere:'full', reading:'normal', sound:false };
function initial(): Preferences {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { atmosphere: v?.atmosphere === 'quiet' ? 'quiet' : 'full', reading: v?.reading === 'large' ? 'large' : 'normal', sound: false };
  } catch { return defaults; }
}
export function useExperience(pathname: string) {
  const [prefs, setPrefs] = React.useState(initial);
  const [focus, setFocus] = React.useState(false);
  const audio = React.useRef<AudioContext | null>(null);
  const previous = React.useRef(pathname);
  const allowed = /^\/app\/(essencia|jornada|memorias|ciclos|arquetipos|templo|diario)(\/|$)/.test(pathname);
  const immersive = allowed && focus;
  React.useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({atmosphere:prefs.atmosphere, reading:prefs.reading})); } catch { /* preferences are optional */ }
  }, [prefs.atmosphere,prefs.reading]);
  React.useEffect(() => { setFocus(false); }, [pathname]);
  const play = React.useCallback(() => {
    const ctx = audio.current;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    [392, 523.25].forEach((frequency,i) => {
      const oscillator = ctx.createOscillator(), gain = ctx.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      const start = t + i * .045;
      gain.gain.setValueAtTime(0,start); gain.gain.linearRampToValueAtTime(.018,start+.045);
      gain.gain.exponentialRampToValueAtTime(.0001,start+.48);
      oscillator.connect(gain); gain.connect(ctx.destination);
      oscillator.start(start); oscillator.stop(start+.5);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    });
  }, []);
  async function toggleSound() {
    if (prefs.sound) { setPrefs(p=>({...p,sound:false})); void audio.current?.suspend().catch(()=>{}); return; }
    try {
      const ctx = audio.current ?? new AudioContext();
      audio.current = ctx; await ctx.resume();
      if (ctx.state !== 'running') return;
      setPrefs(p=>({...p,sound:true})); play();
    } catch { setPrefs(p=>({...p,sound:false})); }
  }
  React.useEffect(() => {
    if (previous.current !== pathname && prefs.sound && !pathname.startsWith('/app/matriz')) play();
    previous.current = pathname;
  },[pathname,prefs.sound,play]);
  React.useEffect(() => () => { if(audio.current) void audio.current.close().catch(()=>{}); audio.current = null; },[]);
  React.useEffect(() => {
    if (!immersive) return;
    const exit = (e: KeyboardEvent) => { if(e.key==='Escape') setFocus(false); };
    window.addEventListener('keydown',exit);
    return ()=>window.removeEventListener('keydown',exit);
  },[immersive]);
  return { prefs, setPrefs, immersive, allowed, toggleFocus:()=>setFocus(v=>!v), toggleSound };
}
export function ExperienceControls({ experience:e }: { experience: ReturnType<typeof useExperience> }) {
  return <>
    {e.allowed && <Button type="button" variant="ghost" size="icon" aria-label={e.immersive?'Sair do modo imersivo':'Ativar modo imersivo'} title={e.immersive?'Sair do modo imersivo':'Modo imersivo'} aria-pressed={e.immersive} onClick={e.toggleFocus}>{e.immersive?<Minimize2 className="h-5 w-5"/>:<Maximize2 className="h-5 w-5"/>}</Button>}
    <Dialog><DialogTrigger asChild><Button variant="ghost" size="icon" aria-label="Preferências de experiência" title="Preferências de experiência"><Settings2 className="h-5 w-5"/></Button></DialogTrigger>
      <DialogContent><DialogHeader><DialogTitle>Seu espaço, seu ritmo</DialogTitle><DialogDescription>Ajuste a atmosfera e o conforto da leitura neste navegador.</DialogDescription></DialogHeader>
        <div className="mm-experience-settings">
          <label><span className="t-ui text-ivory">Atmosfera</span><select value={e.prefs.atmosphere} onChange={v=>e.setPrefs(p=>({...p,atmosphere:v.target.value==='quiet'?'quiet':'full'}))}><option value="full">Poeira Cósmica</option><option value="quiet">Suave e estática</option></select></label>
          <label><span className="flex items-center gap-2 t-ui text-ivory"><BookOpen className="h-4 w-4 text-gold"/> Texto das leituras</span><select value={e.prefs.reading} onChange={v=>e.setPrefs(p=>({...p,reading:v.target.value==='large'?'large':'normal'}))}><option value="normal">Original</option><option value="large">Ampliado</option></select></label>
          <div className="flex flex-wrap items-center justify-between gap-3"><span className="flex items-center gap-2 t-ui text-ivory"><Volume2 className="h-4 w-4 text-gold"/> Som de navegação</span><Button variant="outline" size="sm" aria-pressed={e.prefs.sound} onClick={()=>void e.toggleSound()}>{e.prefs.sound?'Desativar':'Ativar e ouvir'}</Button></div>
          <p className="t-caption text-lavender">O som começa apenas com sua autorização e fica desativado ao recarregar. A revelação da matriz não é afetada.</p>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}
