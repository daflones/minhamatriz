import * as React from 'react';
import {
  computeNatalMatrix,
  parseBirthDate,
  assertNotFuture,
  type NatalMatrixResult,
} from '@domain/index';

/**
 * Estado da matriz calculada — mantém o resultado durante o fluxo de
 * autenticação (o visitante calcula gratuitamente e só depois cria conta
 * para salvar). Persistido em sessionStorage, nunca em analytics/URL.
 */

const STORAGE_KEY = 'mm.matrix.result';
const INPUT_KEY = 'mm.matrix.input';

interface MatrixState {
  result: NatalMatrixResult | null;
  birthDateIso: string | null;
  calculate: (iso: string) => { error: string | null };
  clear: () => void;
}

const MatrixContext = React.createContext<MatrixState | null>(null);

function loadInitial(): { result: NatalMatrixResult | null; birthDateIso: string | null } {
  try {
    const iso = sessionStorage.getItem(INPUT_KEY);
    if (!iso) return { result: null, birthDateIso: null };
    const birth = parseBirthDate(iso);
    assertNotFuture(birth);
    return { result: computeNatalMatrix(birth), birthDateIso: iso };
  } catch {
    return { result: null, birthDateIso: null };
  }
}

export function MatrixProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState(loadInitial);

  const calculate = React.useCallback((iso: string): { error: string | null } => {
    try {
      const birth = parseBirthDate(iso);
      assertNotFuture(birth);
      const result = computeNatalMatrix(birth);
      sessionStorage.setItem(INPUT_KEY, iso);
      sessionStorage.setItem(STORAGE_KEY, '1');
      setState({ result, birthDateIso: iso });
      return { error: null };
    } catch (e) {
      return { error: e instanceof Error && e.message.includes('future')
        ? 'A data de nascimento não pode estar no futuro.'
        : 'Informe uma data válida (dia, mês e ano reais).' };
    }
  }, []);

  const clear = React.useCallback(() => {
    sessionStorage.removeItem(INPUT_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    setState({ result: null, birthDateIso: null });
  }, []);

  return (
    <MatrixContext.Provider value={{ ...state, calculate, clear }}>
      {children}
    </MatrixContext.Provider>
  );
}

export function useMatrix(): MatrixState {
  const ctx = React.useContext(MatrixContext);
  if (!ctx) throw new Error('useMatrix fora de MatrixProvider');
  return ctx;
}
