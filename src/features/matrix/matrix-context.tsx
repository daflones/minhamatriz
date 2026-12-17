import * as React from 'react';
import {
  computeNatalMatrix,
  parseBirthDate,
  assertNotFuture,
  type NatalMatrixResult,
} from '@domain/index';
import { useAuth } from '@/features/auth/auth-context';
import { supabase } from '@/lib/supabase';
import { persistProfileInfo } from './matrix-persistence';

/**
 * Estado da matriz calculada — mantém o resultado durante o fluxo de
 * autenticação (o visitante calcula gratuitamente e só depois cria conta
 * para salvar). Persistido em sessionStorage, nunca em analytics/URL.
 */

const STORAGE_KEY = 'mm.matrix.result';
const INPUT_KEY = 'mm.matrix.input';
const PROFILE_KEY = 'mm.matrix.profile';

export type GenderOption = 'feminino' | 'masculino' | 'outro' | 'prefiro_nao_informar';

export interface MatrixProfile {
  fullName: string;
  gender: GenderOption;
}

interface MatrixState {
  result: NatalMatrixResult | null;
  birthDateIso: string | null;
  profile: MatrixProfile | null;
  hydrating: boolean;
  calculate: (iso: string) => { error: string | null };
  setProfile: (profile: MatrixProfile | null) => void;
  clear: () => void;
}

const MatrixContext = React.createContext<MatrixState | null>(null);

function loadInitial(): { result: NatalMatrixResult | null; birthDateIso: string | null; profile: MatrixProfile | null } {
  const profile = loadProfile();
  try {
    const iso = sessionStorage.getItem(INPUT_KEY);
    if (!iso) return { result: null, birthDateIso: null, profile };
    const birth = parseBirthDate(iso);
    assertNotFuture(birth);
    return { result: computeNatalMatrix(birth), birthDateIso: iso, profile };
  } catch {
    return { result: null, birthDateIso: null, profile };
  }
}

function loadProfile(): MatrixProfile | null {
  try {
    const raw = sessionStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as MatrixProfile;
    return p.fullName && p.gender ? p : null;
  } catch {
    return null;
  }
}

export function MatrixProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState(loadInitial);
  const [hydrating, setHydrating] = React.useState(false);
  const { user } = useAuth();

  // Login: carrega a matriz primária salva no banco (sessionStorage só cobre a sessão atual).
  const hydratedRef = React.useRef(false);
  React.useEffect(() => {
    if (!user) { hydratedRef.current = false; return; }
    if (state.result || hydratedRef.current || !supabase) return;
    hydratedRef.current = true;
    setHydrating(true);
    void (async () => {
      try {
        const { data: rows } = await supabase
          .from('matrices')
          .select('snapshot, birth_date')
          .eq('user_id', user.id)
          .eq('is_primary', true)
          .order('created_at', { ascending: false })
          .limit(1);
        const row = rows?.[0];
        if (row?.snapshot) {
          const iso = String(row.birth_date);
          sessionStorage.setItem(INPUT_KEY, iso);
          sessionStorage.setItem(STORAGE_KEY, '1');
          setState((s) => ({ ...s, result: row.snapshot as NatalMatrixResult, birthDateIso: iso }));
        }
        const { data: p } = await supabase
          .from('profiles')
          .select('display_name, gender')
          .eq('id', user.id)
          .maybeSingle();
        const genders: GenderOption[] = ['feminino', 'masculino', 'outro', 'prefiro_nao_informar'];
        if (p?.display_name && genders.includes(p.gender as GenderOption)) {
          setState((s) => s.profile ? s : { ...s, profile: { fullName: p.display_name, gender: p.gender as GenderOption } });
        }
      } finally {
        setHydrating(false);
      }
    })();
  }, [user, state.result]);

  // Ao autenticar, sincroniza nome+gênero coletados na calculadora → profiles.
  const syncedRef = React.useRef(false);
  React.useEffect(() => {
    if (!user || !state.profile || syncedRef.current) return;
    syncedRef.current = true;
    void persistProfileInfo(state.profile.fullName, state.profile.gender);
  }, [user, state.profile]);

  const calculate = React.useCallback((iso: string): { error: string | null } => {
    try {
      const birth = parseBirthDate(iso);
      assertNotFuture(birth);
      const result = computeNatalMatrix(birth);
      sessionStorage.setItem(INPUT_KEY, iso);
      sessionStorage.setItem(STORAGE_KEY, '1');
      setState((s) => ({ ...s, result, birthDateIso: iso }));
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error && e.message.includes('future')
        ? 'A data de nascimento não pode estar no futuro.'
        : 'Informe uma data válida (dia, mês e ano reais).' };
    }
  }, []);

  const setProfile = React.useCallback((profile: MatrixProfile | null) => {
    if (profile) sessionStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    else sessionStorage.removeItem(PROFILE_KEY);
    setState((s) => ({ ...s, profile }));
  }, []);

  const clear = React.useCallback(() => {
    sessionStorage.removeItem(INPUT_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(PROFILE_KEY);
    setState({ result: null, birthDateIso: null, profile: null });
  }, []);

  return (
    <MatrixContext.Provider value={{ ...state, hydrating, calculate, setProfile, clear }}>
      {children}
    </MatrixContext.Provider>
  );
}

export function useMatrix(): MatrixState {
  const ctx = React.useContext(MatrixContext);
  if (!ctx) throw new Error('useMatrix fora de MatrixProvider');
  return ctx;
}
