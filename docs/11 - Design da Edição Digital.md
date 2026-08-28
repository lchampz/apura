# Design da Edição Digital — Apura

Status: spec D1 · implementação inicial em `site/`.

## Conceito

Jornal digital sério e moderno para desertos de notícia. Tom **editorial sobrio** —
não portal genérico, não dashboard de gov.br. Referências: NYT digital, Nexo, The Markup
(transparência com tipografia forte).

## Identidade

| Elemento | Especificação |
|---|---|
| Nome | **APURA** (masthead em caixa alta) |
| Domínio | apura.ai |
| Acento | Cor de **lacre** — `#8B1E2F` (vermelho cera) para links, tags, selo de confiança |
| Fundo | `#F7F4EF` (papel envelhecido claro) |
| Texto | `#1A1A1A` corpo; `#4A4A4A` meta |
| Tipografia display | **Fraunces** (Google Fonts) — serif editorial para masthead e manchetes |
| Tipografia corpo | **Newsreader** — leitura longa confortável |
| Tipografia UI | **DM Sans** — filtros, labels, metadados |

## Layout (mobile-first, responsivo)

**Primary viewport:** 375px width (iPhone SE / common BR Android). Desktop expands
to two-column at `min-width: 768px`. Cards are full-width stack on mobile; no
horizontal scroll.

```
Mobile (375px)                    Desktop (≥768px)
┌─────────────────────┐          ┌──────────────────────────────────┐
│ APURA               │          │ APURA · tagline        date      │
│ tagline      date   │          ├──────────────────┬───────────────┤
├─────────────────────┤          │ Hero / headline  │ Em apuração   │
│ [município ▼]       │          ├──────────────────┤               │
├─────────────────────┤          │ Card stack       │ Fontes        │
│ HERO CARD           │          │ (feed)           │ Sobre         │
│ headline · badge    │          │                  │               │
├─────────────────────┤          └──────────────────┴───────────────┘
│ Card                │
│ Card                │
├─────────────────────┤
│ Em apuração (coll.) │
├─────────────────────┤
│ [Share WhatsApp]    │  ← verde #25D366 só aqui
│ [Copy link]         │
└─────────────────────┘
```

### Mobile card spec

| Token | Value |
|---|---|
| Card padding | 16px horizontal, 20px vertical |
| Min touch target | 44×44px (filtro, share, links) |
| Headline | Fraunces 22–24px / line-height 1.25 |
| Lead | Newsreader 16px / line-height 1.5 |
| Meta row | DM Sans 13px — município, data, tipo |
| Card gap | 12px between cards |
| Evidence block | Collapsed by default on mobile; tap to expand PT excerpt |

### Share actions (mobile footer sticky optional)

- **Share on WhatsApp:** `#25D366` background, white icon/text — **only** this button
  uses WhatsApp green. Not logo, not masthead, not brand accent.
- **Copy link:** outline lacre `#8B1E2F`.
- Disabled state when item is in "Em apuração" or edition not human-approved.

## Componentes

### Masthead
- Logo tipográfico "APURA" com letter-spacing largo.
- Tagline: "Diários oficiais, lidos por você."
- Linha inferior cor de lacre (2px).

### Filtro de cidades
- `<select>` client-side sobre `edicao.json`.
- Agrupa por UF; default = todos.
- Atualiza feed sem reload.

### Feed de notícias
- Card: manchete (EN summary layer for judge build; PT for BR field), linha fina, lead, meta (município, data, tipo de ato).
- Badge de confiança: alta (lacre sólido), média (outline), baixa (cinza).
- Mobile: full-width cards, tap-to-expand evidence; desktop: hover sutil — elevação + underline no título.
- OG metadata per card/edition for WhatsApp link preview (see [[13 - Distribuição e Canais]]).

### Fontes citadas
- Bloco monospace-adjacent (Newsreader italic) com trecho literal.
- Link "PDF original" abre em nova aba.
- IBGE + edição do diário visíveis.

### Seção "Em apuração"
- Itens com confiança < limiar ou gravidade alta pendente.
- Copy: "Estes achados aguardam revisão humana antes de publicação."

## Dados (`site/edicao.json`)

```json
{
  "edicao": "2024-03-05",
  "municipios": [...],
  "noticias": [{ "id", "municipio", "titulo", "lead", "tipo", "confianca", "evidencia", "pdf_url", "em_apuracao" }],
  "meta": { "gerado_em", "versao_pipeline" }
}
```

## Motion

- Staggered fade-in on load (cards, 80ms delay).
- Smooth transition when filtering municipality (`is-filtering` opacity fade).
- Landing hero/stats use CSS-only `rise` keyframes with staggered delays — no animation libraries.
- Ticker fetch deferred via `IntersectionObserver` (120px root margin) so LCP is not blocked.
- `prefers-reduced-motion: reduce` disables shimmer skeletons, entrance animations, and filter transitions.

## Mobile-first performance (visual sell pass)

- **Primary viewport:** 375px; embed tested down to 320px (`max-width: 359px` rules).
- **Base font:** 16px on mobile (`html { font-size: 16px }`); 18px from 768px up on landing.
- **Fonts:** Google Fonts with `preconnect` + `display=swap`; landing loads only Fraunces 500/700 + DM Sans 400/500/600 (no variable axis) to cut CSS payload.
- **LCP:** Hero text and masthead render from static HTML/CSS; React hydrates without blocking ticker JSON fetch.
- **Lazy data:** `edicao.json` for landing ticker loads when aside enters viewport; edition page shows skeleton placeholders until fetch completes.
- **Bundle:** Vite build with CSS minify; single JS chunk (React 19 + app ~measure after `make landing`).
- **Skeleton states:** Shimmer placeholders for edition feed, embed widget, and landing ticker — avoids layout jump and communicates loading.
- **Sticky share (mobile):** Frosted paper bar (`backdrop-filter`) with Fraunces context line + full-width WhatsApp CTA; hidden ≥641px.
- **Social proof strip:** Open-data badges (Querido Diário, CC-BY, verified excerpts) below CTAs on landing.
- **Card hierarchy:** Hero headline capped at ~22ch width; lacre bottom rule separates lead story from feed cards.
- **Reduced motion:** All `@keyframes` and `transition` durations collapsed when user prefers reduced motion.

## Acessibilidade

- Contraste WCAG AA no corpo.
- Foco visível nos filtros.
- `lang="pt-BR"`.

## Arquivos

| Arquivo | Papel |
|---|---|
| `site/index.html` | estrutura semântica |
| `site/edicao.css` | tokens, layout, tipografia |
| `site/edicao.js` | filtro, render, animações |
| `site/edicao.json` | fixture de demo |

## Brand vs channel colors

| Use | Color | Rule |
|---|---|---|
| Brand accent (links, badges, masthead rule) | Lacre `#8B1E2F` | Primary identity |
| WhatsApp share button only | `#25D366` | Channel affordance — never brand |
| Background / text | `#F7F4EF` / `#1A1A1A` | Unchanged |

## Fora de escopo (hackathon)

- CMS, auth, backend dinâmico.
- PWA / push notifications.
- WhatsApp Business API / auto-send (share opens compose UI only).
