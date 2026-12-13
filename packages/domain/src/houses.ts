/**
 * As 32 posições canônicas da Matriz do Destino.
 * PROJETO-MESTRE §3.2 + ADENDO v1.1 §2 (semânticas W, C1/C2, P/Q/T/Z).
 *
 * C1/C2 são casas cardíacas — não confundir com pessoa 1/2 na compatibilidade.
 * Chaves internas AMOR e DINHEIRO com rótulos em português.
 */

export type PrimaryHouseCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I';

export type SecondaryHouseCode =
  | 'AP' | 'J' | 'K' | 'L' | 'M' | 'N' | 'O' | 'P' | 'Q' | 'R' | 'S' | 'T' | 'U'
  | 'V' | 'W' | 'X' | 'Y' | 'Z' | 'SEX' | 'C1' | 'C2' | 'AMOR' | 'DINHEIRO';

export type HouseCode = PrimaryHouseCode | SecondaryHouseCode;

export const PRIMARY_HOUSE_CODES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'] as const;

/**
 * Dependências das 23 secundárias, em ordem topológica.
 * Compartilhada entre motor natal e motor conjunto (adendo §6.2):
 * nunca chamar a função natal sobre valores conjuntos.
 */
export const SECONDARY_DEPENDENCIES: ReadonlyArray<[SecondaryHouseCode, readonly HouseCode[]]> = [
  ['AP', ['F', 'G', 'H', 'I']],
  ['J', ['D', 'E']],
  ['K', ['B', 'E']],
  ['L', ['A', 'E']],
  ['M', ['C', 'E']],
  ['N', ['F', 'AP']],
  ['O', ['G', 'AP']],
  ['P', ['I', 'AP']],
  ['Q', ['H', 'AP']],
  ['R', ['J', 'M']],
  ['S', ['J', 'D']],
  ['T', ['P', 'I']],
  ['U', ['A', 'L']],
  ['V', ['F', 'N']],
  ['W', ['B', 'K']],
  ['X', ['G', 'O']],
  ['Y', ['C', 'M']],
  ['Z', ['H', 'Q']],
  ['SEX', ['E', 'AP']],
  ['C1', ['E', 'L']],
  ['C2', ['E', 'K']],
  ['AMOR', ['J', 'R']],
  ['DINHEIRO', ['M', 'R']],
];

export const SECONDARY_HOUSE_CODES = SECONDARY_DEPENDENCIES.map(([code]) => code);

export const HOUSE_CODES: readonly HouseCode[] = [...PRIMARY_HOUSE_CODES, ...SECONDARY_HOUSE_CODES];

export interface HouseDefinition {
  code: HouseCode;
  /** Rótulo canônico curto (PT-BR) */
  label: string;
  /** Função editorial de referência (semântica aprovada; não é texto de leitura) */
  meaning: string;
  /** Grupo temático para agrupamento de leitura */
  group:
    | 'identity' | 'talents' | 'karmic' | 'ancestry' | 'material' | 'love'
    | 'family' | 'heart' | 'support' | 'channel';
  /** Coordenadas do diagrama (frações do raio externo; E = 0,0; B = 0,-1) */
  x: number;
  y: number;
  /** Tamanho relativo do nó: vertex > axis > inner > channel */
  tier: 'vertex' | 'corner' | 'axis' | 'inner' | 'channel' | 'center';
}

/**
 * Geometria derivada da p. 40 do PDF fonte (Matriz-do-Destino.pdf).
 * Losango A–B–C–D nos pontos cardeais; quadrado F–G–H–I nos cantos;
 * secundárias nos eixos internos conforme o diagrama original.
 * Pendente: verificação visual final contra o PDF (metodologia M-pend).
 */
export const HOUSE_DEFINITIONS: readonly HouseDefinition[] = [
  // Vértices do losango (cardeais)
  { code: 'A', label: 'Personalidade', meaning: 'Personalidade, retrato externo', group: 'identity', x: -1, y: 0, tier: 'vertex' },
  { code: 'B', label: 'Talentos', meaning: 'Dons naturais, inspiração, talentos espirituais e conexão com o Eu Superior', group: 'talents', x: 0, y: -1, tier: 'vertex' },
  { code: 'C', label: 'Experiência kármica', meaning: 'Experiência kármica material e simbolismo da saúde', group: 'karmic', x: 1, y: 0, tier: 'vertex' },
  { code: 'D', label: 'Bagagem', meaning: 'Bagagem, lição kármica', group: 'karmic', x: 0, y: 1, tier: 'vertex' },
  { code: 'E', label: 'Essência', meaning: 'Essência, zona de conforto, verdadeira natureza', group: 'identity', x: 0, y: 0, tier: 'center' },
  // Cantos do quadrado (diagonais)
  { code: 'F', label: 'Tarefas ancestrais masc.', meaning: 'Tarefas espirituais ancestrais masculinas', group: 'ancestry', x: -0.72, y: -0.72, tier: 'corner' },
  { code: 'G', label: 'Tarefas ancestrais fem.', meaning: 'Tarefas espirituais ancestrais femininas', group: 'ancestry', x: 0.72, y: -0.72, tier: 'corner' },
  { code: 'H', label: 'Carma linhagem masc.', meaning: 'Carma da linhagem masculina', group: 'ancestry', x: 0.72, y: 0.72, tier: 'corner' },
  { code: 'I', label: 'Carma linhagem fem.', meaning: 'Carma da linhagem feminina', group: 'ancestry', x: -0.72, y: 0.72, tier: 'corner' },
  // Eixo A (esquerda): U, L, C1 — da borda ao centro
  { code: 'U', label: 'Carma dos filhos', meaning: 'Carma dos filhos', group: 'family', x: -0.78, y: 0, tier: 'axis' },
  { code: 'L', label: 'Carma dos pais', meaning: 'Carma dos pais', group: 'family', x: -0.56, y: 0, tier: 'axis' },
  { code: 'C1', label: 'Coração psíquico', meaning: 'Eixo cardíaco horizontal: autoestima, relação consigo, capacidade de receber amor', group: 'heart', x: -0.28, y: 0, tier: 'inner' },
  // Eixo B (topo): W, K, C2
  { code: 'W', label: 'Habilidades de vidas passadas', meaning: 'Habilidades profissionais e conhecimentos simbolicamente desenvolvidos em vidas passadas', group: 'talents', x: 0, y: -0.78, tier: 'axis' },
  { code: 'K', label: 'Talento predominante', meaning: 'Talento mais forte, potencial dominante', group: 'talents', x: 0, y: -0.58, tier: 'axis' },
  { code: 'C2', label: 'Coração energético', meaning: 'Eixo cardíaco vertical: expressão de afeto, compartilhamento de talentos, conexões', group: 'heart', x: 0, y: -0.28, tier: 'inner' },
  // Eixo C (direita): Y, M, SEX, AP
  { code: 'Y', label: 'Como ganhávamos', meaning: 'Carma financeiro: como ganhávamos', group: 'material', x: 0.86, y: 0, tier: 'axis' },
  { code: 'M', label: 'Como gastávamos', meaning: 'Carma financeiro: como gastávamos', group: 'material', x: 0.64, y: 0, tier: 'axis' },
  { code: 'SEX', label: 'Sexualidade', meaning: 'Sexualidade', group: 'love', x: 0.4, y: 0, tier: 'inner' },
  { code: 'AP', label: 'Apoio ancestral', meaning: 'Apoio ancestral e poder pessoal', group: 'support', x: 0.2, y: 0, tier: 'inner' },
  // Eixo D (base): J, S
  { code: 'J', label: 'Carma dos relacionamentos', meaning: 'Carma dos relacionamentos', group: 'love', x: 0, y: 0.55, tier: 'axis' },
  { code: 'S', label: 'Bagagem kármica', meaning: 'Bagagem kármica', group: 'karmic', x: 0, y: 0.78, tier: 'axis' },
  // Diagonal E→F (superior esquerda): V, N
  { code: 'V', label: 'Presente ancestral masc.', meaning: 'Presente ancestral masculino', group: 'ancestry', x: -0.56, y: -0.56, tier: 'axis' },
  { code: 'N', label: 'Tarefas materiais masc.', meaning: 'Tarefas materiais ancestrais masculinas', group: 'ancestry', x: -0.3, y: -0.3, tier: 'inner' },
  // Diagonal E→G (superior direita): X, O
  { code: 'X', label: 'Presente ancestral fem.', meaning: 'Presente ancestral feminino', group: 'ancestry', x: 0.56, y: -0.56, tier: 'axis' },
  { code: 'O', label: 'Tarefas materiais fem.', meaning: 'Tarefas materiais ancestrais femininas', group: 'ancestry', x: 0.3, y: -0.3, tier: 'inner' },
  // Diagonal E→H (inferior direita): Z, Q
  { code: 'Z', label: 'Carma fin. masc. complementar', meaning: 'Crenças familiares, padrões de escassez/segurança e repetição material na linhagem masculina', group: 'ancestry', x: 0.56, y: 0.56, tier: 'axis' },
  { code: 'Q', label: 'Carma fin. ancestral masc.', meaning: 'Legados financeiros da linhagem masculina associados a recursos e apoio ancestral', group: 'ancestry', x: 0.3, y: 0.3, tier: 'inner' },
  // Diagonal E→I (inferior esquerda): T, P
  { code: 'T', label: 'Carma fin. fem. complementar', meaning: 'Crenças familiares, padrões de escassez/segurança e repetição material na linhagem feminina', group: 'ancestry', x: -0.56, y: 0.56, tier: 'axis' },
  { code: 'P', label: 'Carma fin. ancestral fem.', meaning: 'Legados financeiros da linhagem feminina associados a recursos e apoio ancestral', group: 'ancestry', x: -0.3, y: 0.3, tier: 'inner' },
  // Canal amor/dinheiro (quadrante inferior direito): J–AMOR–R–DINHEIRO–M
  { code: 'R', label: 'Interseção amor e dinheiro', meaning: 'Interseção amor e dinheiro', group: 'channel', x: 0.46, y: 0.46, tier: 'channel' },
  { code: 'AMOR', label: 'Centro do canal amoroso', meaning: 'Centro do canal amoroso', group: 'channel', x: 0.28, y: 0.42, tier: 'channel' },
  { code: 'DINHEIRO', label: 'Centro do canal financeiro', meaning: 'Centro do canal financeiro', group: 'channel', x: 0.5, y: 0.2, tier: 'channel' },
];

export const HOUSE_BY_CODE = new Map<HouseCode, HouseDefinition>(
  HOUSE_DEFINITIONS.map((h) => [h.code, h]),
);

export function houseByCode(code: string): HouseDefinition {
  const def = HOUSE_BY_CODE.get(code as HouseCode);
  if (!def) throw new Error(`INVALID_HOUSE_CODE:${code}`);
  return def;
}

/** Canais e linhas de ligação do diagrama (PROJETO-MESTRE §3.4) */
export const CHANNELS = {
  love: ['J', 'AMOR', 'R'] as const,
  money: ['R', 'DINHEIRO', 'M'] as const,
  maleLineSpiritual: ['F', 'V', 'N'] as const,
  maleLineMaterial: ['H', 'Z', 'Q'] as const,
  femaleLineSpiritual: ['G', 'X', 'O'] as const,
  femaleLineMaterial: ['I', 'T', 'P'] as const,
} as const;
