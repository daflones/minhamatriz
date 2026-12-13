import { describe, it, expect } from 'vitest';
import karmicFixture from '../fixtures/26-programas-karmicos-expandido.json';
import {
  karmicProgramImportSchema,
  INDIVIDUAL_KARMIC_PROGRAMS,
} from '@domain/index';

/**
 * O JSON dos 26 programas é material editorial em revisão: validamos que o
 * formato é importável pelo contrato e que os 26 códigos batem com o catálogo
 * — sem publicar como conteúdo aprovado.
 */
describe('catálogo editorial — 26 programas (fixture de importação)', () => {
  it('contém exatamente 26 programas válidos pelo schema', () => {
    expect(karmicFixture.programs).toHaveLength(26);
    for (const program of karmicFixture.programs) {
      const parsed = karmicProgramImportSchema.safeParse(program);
      expect(parsed.success, `programa ${program.code}`).toBe(true);
    }
  });

  it('os códigos do arquivo são exatamente os 26 do catálogo homologado', () => {
    const catalog = new Set(INDIVIDUAL_KARMIC_PROGRAMS.map((p) => p.codeString));
    const file = karmicFixture.programs.map((p) => p.code);
    expect(new Set(file).size).toBe(26);
    for (const code of file) expect(catalog.has(code), `código ${code}`).toBe(true);
  });

  it('todos os registros permanecem em estado de revisão, não publicados', () => {
    for (const program of karmicFixture.programs) {
      expect(program.status).not.toBe('published');
    }
  });
});
