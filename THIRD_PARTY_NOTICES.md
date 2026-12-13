# Third-Party Notices

## Fontes

| Fonte | Uso | Licença | Origem |
|---|---|---|---|
| **Nyght Serif** (Regular, Italic) | Tipografia editorial — títulos, citações, números da matriz | SIL Open Font License 1.1 | Fontsource font-files (upstream Tunera/Dirtyline), `public/fonts/` |
| **Satoshi** (400/500/700) | UI, corpo de texto | Fontshare EULA (gratuita para uso web/app) | API oficial Fontshare CDN, `public/fonts/` |

Ambas armazenadas localmente em `public/fonts/` (woff2), carregadas via `@font-face` em `src/styles/typography.css`. Nenhuma chamada a CDN de fontes em runtime.

## Padrões de UI

Componentes seguem o padrão shadcn/ui (código próprio, MIT-equivalente, copiado e adaptado com tokens da marca). Inspiração visual: React Bits, Magic UI e componentes gratuitos/licenciados do 21st.dev — nenhum código de terceiros incorporado; implementações originais.

## Inventário de UI — `docs/ui-inventory.md`
