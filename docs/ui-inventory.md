# Inventário de UI

## Componentes base (`src/components/ui/`)
| Componente | Base | Origem |
|---|---|---|
| button, card, input, feedback (Badge/EmptyState/ErrorState/Skeleton/ContentPending) | cva + Tailwind | Implementação própria, padrão shadcn |
| dialog, sheet, tabs, primitives (Accordion/Separator/Tooltip) | Radix UI | Primitivos headless + estilo próprio |

## Componentes de domínio (`src/components/domain/`)
| Componente | Notas |
|---|---|
| MatrixDiagram | SVG próprio, geometria da p. 40 do PDF fonte; acessível (teclado + lista alternativa) |
| MatrixHouseList | Alternativa textual das 32 posições |
| DateField | Máscara DD/MM/AAAA + validação de calendário |
| LogoSymbol | Vetorização própria do símbolo (círculo + losango + órbitas + estrela) |

## Rotas
- Públicas: `/` (landing, 12 seções), `/calcular`, `/entrar`, `/cadastro`, `/recuperar-senha`, `/auth/callback`, `/planos`, `/arquetipos[/:id]`, `/onboarding`
- App: `/app` (Meu Universo), `/app/matriz` (+`/casa/:code`), `/app/ciclos[/:id]`, `/app/memorias`, `/app/conexoes[/:id]`, `/app/essencia`, `/app/jornada`, `/app/arquetipos[/:id]`, `/app/templo`, `/app/diario`, `/app/oraculo`, `/app/perfil`, `/admin`

## Animações
Motion (framer-motion): reveals de seção na landing, entrada do resultado na calculadora, transições leves — respeitando `prefers-reduced-motion` via CSS global.
