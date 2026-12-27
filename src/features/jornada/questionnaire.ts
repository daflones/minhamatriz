/**
 * Questionário biográfico da Minha Jornada — banco de perguntas estável.
 * Ids nunca mudam entre versões; question_version permite evoluir o fluxo.
 * req = obrigatória no fluxo (deve ser respondida ou explicitamente dispensada).
 */

export const QUESTIONNAIRE_VERSION = 'v1';

export interface BioQuestion {
  id: string;
  text: string;
  req: boolean;
}

export interface BioSection {
  key: string;
  title: string;
  intro?: string;
  questions: BioQuestion[];
}

export const BIO_SECTIONS: BioSection[] = [
  {
    key: 'whoami',
    title: 'Quem sou eu hoje',
    questions: [
      { id: 'whoami_name', text: 'Como gostaria de ser chamado durante sua leitura?', req: true },
      { id: 'whoami_today', text: 'Como você descreveria a pessoa que é hoje?', req: true },
      { id: 'whoami_traits', text: 'Quais características você mais reconhece em si?', req: false },
      { id: 'whoami_values', text: 'Quais são os valores mais importantes para você?', req: false },
      { id: 'whoami_deepen', text: 'Existe alguma característica sua que gostaria de compreender melhor?', req: false },
    ],
  },
  {
    key: 'roots',
    title: 'Minhas raízes e infância',
    questions: [
      { id: 'roots_childhood', text: 'Como você descreveria sua infância?', req: false },
      { id: 'roots_people', text: 'Quem foram as pessoas mais importantes durante sua formação?', req: false },
      { id: 'roots_family_env', text: 'Como você percebia o ambiente familiar em que cresceu?', req: false },
      { id: 'roots_mother', text: 'Como foi ou é sua relação com sua figura materna?', req: false },
      { id: 'roots_father', text: 'Como foi ou é sua relação com sua figura paterna?', req: false },
      { id: 'roots_teachings', text: 'Quais valores ou ensinamentos familiares permaneceram com você?', req: false },
      { id: 'roots_pattern', text: 'Existe algum padrão familiar que gostaria de compreender melhor?', req: false },
    ],
  },
  {
    key: 'adolescence',
    title: 'Adolescência e formação',
    questions: [
      { id: 'adole_period', text: 'Como foi sua adolescência?', req: false },
      { id: 'adole_dreams', text: 'Quais eram seus interesses, sonhos e talentos nessa época?', req: false },
      { id: 'adole_belonging', text: 'Como você se sentia em relação a pertencer a grupos?', req: false },
      { id: 'adole_turning', text: 'Houve alguma experiência que mudou sua maneira de enxergar a vida?', req: false },
      { id: 'adole_remains', text: 'O que daquela versão de você ainda permanece hoje?', req: false },
    ],
  },
  {
    key: 'love',
    title: 'Amor e relacionamentos',
    questions: [
      { id: 'love_now', text: 'Como você descreveria sua vida afetiva atualmente?', req: true },
      { id: 'love_values', text: 'O que você mais valoriza em um relacionamento?', req: false },
      { id: 'love_expression', text: 'Como costuma expressar seus sentimentos?', req: false },
      { id: 'love_pattern', text: 'Você percebe algum padrão que se repete em seus relacionamentos?', req: false },
      { id: 'love_experiences', text: 'Quais experiências afetivas contribuíram para quem você é hoje?', req: false },
      { id: 'love_challenge', text: 'O que considera mais desafiador na construção de vínculos?', req: false },
      { id: 'love_future', text: 'Como gostaria de viver seus relacionamentos daqui em diante?', req: false },
    ],
  },
  {
    key: 'career',
    title: 'Carreira, talentos e realização',
    questions: [
      { id: 'career_now', text: 'Qual é sua ocupação ou situação profissional atual?', req: true },
      { id: 'career_fulfilled', text: 'Você se sente realizado com aquilo que faz atualmente?', req: true },
      { id: 'career_enthusiasm', text: 'Quais atividades despertam seu entusiasmo?', req: false },
      { id: 'career_talents', text: 'Quais talentos você reconhece em si?', req: false },
      { id: 'career_achievements', text: 'Quais foram suas conquistas profissionais mais significativas?', req: false },
      { id: 'career_changes', text: 'Já passou por mudanças importantes de carreira?', req: false },
      { id: 'career_explore', text: 'Existe alguma profissão, projeto ou atividade que gostaria de explorar?', req: false },
      { id: 'career_success', text: 'O que significa sucesso profissional para você?', req: false },
    ],
  },
  {
    key: 'money',
    title: 'Dinheiro e prosperidade',
    questions: [
      { id: 'money_relation', text: 'Como você descreveria sua relação atual com o dinheiro?', req: false },
      { id: 'money_prosperity', text: 'O que prosperidade significa para você?', req: false },
      { id: 'money_teachings', text: 'Quais ensinamentos sobre dinheiro recebeu durante sua formação?', req: false },
      { id: 'money_pattern', text: 'Você percebe algum comportamento financeiro que gostaria de compreender melhor?', req: false },
      { id: 'money_build', text: 'O que gostaria de construir materialmente nos próximos anos?', req: false },
    ],
  },
  {
    key: 'inner',
    title: 'Meu universo interior',
    questions: [
      { id: 'inner_changes', text: 'Como costuma lidar com mudanças e imprevistos?', req: false },
      { id: 'inner_difficulties', text: 'Como costuma reagir diante de dificuldades?', req: false },
      { id: 'inner_authentic', text: 'Em quais situações você sente que consegue ser verdadeiramente você?', req: false },
      { id: 'inner_worry', text: 'Existe alguma preocupação que ocupa muito espaço em sua vida atualmente?', req: false },
      { id: 'inner_balance', text: 'O que costuma ajudar você a recuperar seu equilíbrio?', req: false },
      { id: 'inner_develop', text: 'Existe algum aspecto seu que gostaria de acolher ou desenvolver?', req: false },
      { id: 'inner_proud', text: 'Do que mais se orgulha em sua trajetória?', req: false },
    ],
  },
  {
    key: 'transformations',
    title: 'Transformações e acontecimentos',
    questions: [
      { id: 'trans_events', text: 'Quais acontecimentos considera mais importantes na sua história?', req: false },
      { id: 'trans_period', text: 'Existiu algum período que marcou uma mudança significativa em sua vida?', req: false },
      { id: 'trans_achievement', text: 'Qual conquista teve maior significado pessoal?', req: false },
      { id: 'trans_decision', text: 'Existe alguma decisão que mudou a direção da sua trajetória?', req: false },
      { id: 'trans_worldview', text: 'Que experiências transformaram sua maneira de compreender o mundo?', req: false },
    ],
  },
  {
    key: 'spirituality',
    title: 'Espiritualidade e propósito',
    questions: [
      { id: 'spirit_meaning', text: 'O que espiritualidade significa para você?', req: false },
      { id: 'spirit_belief', text: 'Existe alguma crença ou filosofia que orienta sua vida?', req: false },
      { id: 'spirit_meaning_life', text: 'Você sente que encontrou um sentido para sua trajetória?', req: false },
      { id: 'spirit_offer', text: 'O que acredita que gostaria de oferecer ao mundo?', req: false },
      { id: 'spirit_questions', text: 'Existem questões existenciais que gostaria de explorar?', req: false },
    ],
  },
  {
    key: 'now',
    title: 'Meu momento atual',
    questions: [
      { id: 'now_phase', text: 'Como você descreveria o momento de vida que está atravessando?', req: true },
      { id: 'now_attention', text: 'Quais áreas da sua vida mais precisam da sua atenção atualmente?', req: true },
      { id: 'now_seek', text: 'O que você gostaria de compreender através da Minha Jornada?', req: true },
      { id: 'now_decision', text: 'Existe alguma decisão ou mudança que está considerando?', req: false },
      { id: 'now_ending', text: 'O que sente que está chegando ao fim em sua vida, se houver algo?', req: false },
      { id: 'now_starting', text: 'O que gostaria de iniciar ou transformar?', req: false },
      { id: 'now_priorities', text: 'Quais são suas principais prioridades neste momento?', req: true },
    ],
  },
  {
    key: 'future',
    title: 'O futuro que desejo construir',
    questions: [
      { id: 'future_five', text: 'Como gostaria que sua vida estivesse nos próximos cinco anos?', req: true },
      { id: 'future_dreams', text: 'Quais sonhos ou objetivos gostaria de realizar?', req: false },
      { id: 'future_ten', text: 'O que deseja construir nos próximos dez anos?', req: false },
      { id: 'future_develop', text: 'O que gostaria de desenvolver em si?', req: false },
      { id: 'future_values', text: 'Quais valores gostaria de preservar independentemente das mudanças?', req: false },
      { id: 'future_question', text: 'Se pudesse fazer uma pergunta à sua própria Jornada, qual seria?', req: false },
    ],
  },
];

export const FREE_STORY_ID = 'story_free';
export const FREE_STORY_TITLE = 'Se sua vida fosse um livro, o que você contaria sobre ela?';
export const FREE_STORY_DESC =
  'Este é um espaço livre. Conte sua história da maneira que desejar, sem se preocupar com a ordem dos acontecimentos ou com as palavras certas. Compartilhe tudo aquilo que considera importante para compreender quem você se tornou.';

export const ALL_QUESTIONS: BioQuestion[] = BIO_SECTIONS.flatMap((s) => s.questions);
export const REQUIRED_IDS = new Set(ALL_QUESTIONS.filter((q) => q.req).map((q) => q.id));

export const EVENT_CATEGORIES = [
  'infância', 'adolescência', 'formação', 'amor', 'família', 'carreira',
  'dinheiro', 'espiritualidade', 'saúde', 'mudança', 'conquista', 'outro',
] as const;
