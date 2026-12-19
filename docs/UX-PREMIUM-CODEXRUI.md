# Memória — Melhoria Premium (referência CodeXr UI)

> **Sempre consultar este arquivo antes de alterar landing, navegação, loading, cards ou efeitos.** O objetivo é manter o Minha Matriz com acabamento premium coeso: dark plum, dourado `#c9a227`/`gold`, serif editorial (Nyght Serif), vibe mística "centelha/constelação".

## Fonte analisada

- `codexrui.com` — catálogo completo: **160 componentes** em 10 categorias (Glassy dashboards 14, Dashboards 43, Login 19, OTP 14, Navigation 30, Buttons/inputs 8, Cards/carousels 6, Cart/payments 13, Animations/effects 9, Pages/apps 4).
- **Licença**: código-fonte pago (Source code 1.0/2.0, CodeXr UI License — proíbe redistribuição). **Não copiar código**: recriamos os efeitos com código próprio no nosso design system. Ideias/efeitos inspirados, implementação original.

## Princípios de design (permanentes)

1. Movimento = significado: partículas = "centelhas"/estrelas; brilho dourado = lamparina/luz interior; vidro fosco = véu misto.
2. Efeitos sutis e performáticos — nada que atrapalhe leitura ou carregamento (prefers-reduced-motion respeitado).
3. Paleta fixa: fundo plum-deep, texto ivory, acento gold; sem cores frias/neon estridentes.
4. Serif nos títulos (Nyght Serif `--font-editorial`), Satoshi na UI (`--font-ui`).

## Curadoria — o que selecionamos e onde aplicar

### Selecionados (aderentes à marca)

| Componente CodeXr (ref.) | Nosso equivalente | Onde | Status |
|---|---|---|---|
| Particle Animation | Campo de partículas "constelação" (canvas, dourado suave, conexões próximas) | Hero da landing + fundos de seção | pendente |
| Lamp Login | Glow radial de lamparina sob CTA/título | Hero, login, planos | pendente |
| Apple Style Navbar | Nav flutuante que afina ao scroll + itens que crescem (dock-swell) | Header público/app | pendente |
| Pricing Cards | Cards de plano com destaque gold no recomendado + hover lift | `PlanosPage`, `PublicPlansPage` | pendente |
| Loading Screen | Splash "centelha" com logo que acende (upgrade do CentelhaLoading) | Primeiro load do app | pendente |
| Spider Cursor (conceito) | Trilha de faísca/centelha seguindo o cursor (desktop só) | Landing + app leve | pendente |
| Hanging Cards | Cards com tilt 3D ao hover | Cards de casas/produtos | pendente |
| Glassy Navigation Tabs | Dock mobile com indicador luminoso | Nav mobile do app | pendente |
| Animated Search Bar | Campo que expande com brilho | Oráculo/Diário (quando houver busca) | pendente |
| Liquid Glass (conceito) | Painéis frosted-glass com borda dourada sutil | Cards de leitura, modais | pendente |
| SVG Animations | Ícones/ilustrações que se desenham (stroke-dash) | Logo, marcos de seção | pendente |

### Descartados (fora da marca)

- Todos os Dashboards/Admin (admin é funcional, não precisa de glass)
- OTP (fluxo é magic link, sem código)
- Cart/payments games, Fly to Cart, Basketball Upload (off-brand)
- Login temáticos (Rocket, Puzzle, 3D Character — fora do tom)
- MacBook Scroll, Arrow Game, File, Skeuomorphism, Clothing Store, Chat App

## Lotes de implementação

- **Lote 1 (landing + global)**: constelação de partículas no hero, lamp-glow sob CTA, trilha de centelha no cursor, pricing cards premium — _status: ✅ implementado (`src/components/effects/effects.tsx`, classes `.mm-constellation/.mm-lamp-glow/.mm-sparkle-cursor/.mm-plan-featured`)_
- **Lote 2 (app)**: nav flutuante/dock mobile, glass panels, tilt cards — _status: ✅ topbar pública afina no scroll (`.mm-topbar-slim`), dock mobile com indicador-lamparina deslizante (`.mm-dock-indicator/.mm-dock-dot`, layoutId `mm-dock-glow`), `TiltCard` nos cards de jornada, utilitário `.mm-glass-panel` no plano destaque_
- **Lote 3 (polish)**: loading screen, SVG draw-in, search bar animada — _status: ✅ `LogoSymbol draw` prop (`.mm-logo-draw`, stroke-dash tracejado + estrela pop), CentelhaLoading com anel cônico + mensagem shimmer, `.mm-module-search-input` foco luminoso + resultados em cascata_
- **Lote 4**: botão magnético, stagger de títulos, contadores, carrossel 22, borda animada, card avulso — _status: ✅ `Magnetic`, `StaggerWords` (h1 hero), `Counter` (32/22/16), `.mm-arcana-carousel` (snap + máscara), `.mm-border-flow` (conic gradient via @property), `.mm-soul-price` (Conexão de Almas R$ 9,90/vínculo na seção #conexoes); dock app com ícones místicos (Sun/símbolo/Orbit/Eye/Moon); sheet mobile com scroll + UserMenu_
- **Mobile-first**: menu hambúrguer público (sheet direito com âncoras), `overflow-x:clip` no body, título hero fluido <420px; menu do app = **bottom sheet com grade 4col** (`.mm-nav-tile`, `.mm-nav-tile-active`)
- **Efeitos de navegação**: `sparkBurst`/`sparkTravel`/`sparkCelebration` em `effects.tsx` — centelhas viajam do item ativo ao novo (sidebar+dock, evento `mm:spark-travel`), burst no clique (`mm:spark-burst`), confete em conquistas (matriz calculada, leitura publicada)
- **Lote 5**: transição de página com blur+dissolve no AppLayout, aurora de fundo (`.mm-aurora` em essencia/jornada/memorias/templo), capítulos `.mm-chapter-tile` hover dourado, `.mm-skeleton` shimmer dourado, `StaggerWords` em todos os h2 da landing — _dock scroll-aware descartado pelo usuário_
- **Cursor customizado**: implementado e **revertido a pedido do usuário** — não recriar
- **Pós-Lote 5 (leituras)**: ficha de casa = acordeão 1-aberto (`.mm-reading-acc`) dentro de painel `.mm-reading-panel` estilo Memórias; título em `TiltCard` glass (`.mm-reading-title`); `SectionBody` enriquecido — `**Termo:**` → linhas de definição douradas (`.mm-def-*`), listas `✦`/romanos (`.mm-md-ul/ol`), `> ` → epígrafe (`.mm-quote-block`), `“…”` → `.mm-say`; ordem editorial das seções (`SECTION_ORDER`)
- **Pós-Lote 5 (arcano)**: abas Fundamentos/Luz e Sombra/Integração/Meditações + Mitologia/Cosmovisão/Natureza agrupadas por keywords; lentes como lista editorial com numerais (`.mm-lens-*`); arte feminina/masculina com flip + lightbox sem chrome (`.mm-modal-lightbox`)
- **Pós-Lote 5 (roda da vida)**: octógono (não círculo), marcos uniformes 20%–80% da aresta, energia fora (+16px) e intervalo dentro (+17px perpendicular) em 6.5px, âncoras = nós grandes, marco ○ 4px rotula o PONTO MÉDIO (`45 anos`), ♥/$ no canal amor/dinheiro, sem letras de casa
- **Pós-Lote 5 (tilt global)**: `TiltDelegate` — tilt 3D em qualquer elemento com `data-tilt="max"` (delegação, sem wrapper); intensidades: leituras 3, dashboard/módulos 4–7, biblioteca/diário 4–5, arte 9, admin 2; filete dourado percorre a borda seguindo o cursor (anel mascarado via mask-composite)
- **Lote 6**: `RevealDelegate` (`data-reveal`/`data-reveal="120"` — fade+subida+desfoque na viewport; usa propriedade `translate`, compõe com tilt), `ParallaxDelegate` (`data-parallax="0.06"` — deriva de fundos por scroll, também via `translate`), `.mm-link-slide` (sublinhado dourado deslizante em links de texto); aplicado: todas as seções da landing, mapa-demo e aurora, topbar pública e links-fantasma de leituras

## Notas técnicas

- Efeitos em componentes isolados (`src/components/effects/`) — fáceis de desligar.
- Canvas 2D para partículas (leve, sem libs novas); CSS puro para glow/tilt onde possível.
- Todos os efeitos respeitam `prefers-reduced-motion` e `matchMedia('(pointer:fine)')` para toques/cursor.
