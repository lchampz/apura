# Distribution & Channels — Apura

> **Primary language: English** (for foreign judges and channel specs).  
> *Nota PT:* o público em desertos de notícia não lê site de jornal — consome por **celular** (WhatsApp, Instagram, email, widgets em sites de ONGs/observatórios).

## Problem this solves

A verified bulletin is worthless if it stays on a desktop-only demo site. In **2,504 Brazilian news deserts**, the audience reads on phones inside chat apps and NGO homepages — not newspaper homepages.

**Design principle:** mobile-first consumption; desktop site is the editorial source of truth, not the primary delivery surface.

**Ground rule (hackathon):** consequential actions run in sandbox; **no outbound send without explicit human approval** before anything reaches a real recipient.

---

## Channel map

| Channel | Priority | Human gate | Output |
|---|---|---|---|
| WhatsApp share | R2b core | Required before any send | Shareable card + `wa.me` pre-filled digest |
| Email digest | R2b core | Required before SMTP/send | HTML template per municipality |
| Embeddable widget | R2b core | Publish only after editorial OK | `<iframe>` or `<script>` for observatory sites |
| Social story card | Stretch (R3) | Export only; user posts manually | PNG 1080×1920 |
| Static site (`site/`) | Existing | Fila "Em apuração" | Editorial demo + OG metadata for previews |

---

## 1. WhatsApp

### Shareable card (link + OG preview)

Each bulletin item and each daily edition exposes a **canonical URL** with Open Graph tags so WhatsApp/Telegram/iMessage render a rich preview:

- `og:title` — headline (EN summary layer when judge-facing; PT acceptable for PT-BR audience)
- `og:description` — lead + municipality + confidence badge text
- `og:image` — generated card or masthead fallback (1200×630)
- `og:url` — stable permalink (`/edicao/{municipio}/{date}` or query params on static site)

**Implementation note:** static `site/` can use per-municipality hash routes or pre-rendered HTML pages; OG tags live in `<head>`.

### Pre-filled digest (`wa.me`)

Provide a **Share on WhatsApp** button that opens:

```
https://wa.me/?text={urlencoded_digest}
```

Digest template (EN for submission demo; PT variant for Brazil field):

```
APURA — {municipality}, {date}
{headline_1}
{headline_2}
…
Read verified excerpts: {edition_url}
```

**Rules:**

- Button uses WhatsApp green (`#25D366`) **only on this control** — not brand color (see [[11 - Design da Edição Digital]]).
- Opens WhatsApp compose UI; **does not auto-send**.
- No server-side WhatsApp Business API in hackathon scope.
- No message leaves the device until the human taps Send.

### Human approval flow

```
[Pipeline generates draft digest]
  → [Editor reviews in site / fila "Em apuração"]
  → [Human clicks "Approve for sharing"]
  → [Share buttons enabled: wa.me, copy link, email draft]
```

Until approved, share buttons are disabled or show "Awaiting human review".

---

## 2. Email — daily digest per municipality

### Template

One **HTML email** per municipality per edition day:

| Block | Content |
|---|---|
| Header | APURA masthead, municipality name, edition date |
| Lead story | Top item: headline, EN summary, confidence badge |
| More items | Up to N additional cards (collapsed on mobile) |
| Evidence footer | Literal excerpt (PT) + link to PDF source |
| Footer | Unsubscribe placeholder (demo: static text), CC-BY attribution |

**Responsive:** single column, max-width 600px, 16px+ body text, tappable links (44px min touch target).

**Generation:** `make digest` (future) or export from `site/edicao.json` → `site/digest/{ibge}_{date}.html`.

**Send policy:** export HTML to disk or preview in browser only during hackathon. **No automated SMTP** without human clicking send in a mail client (same gate as WhatsApp).

---

## 3. Widget — observatory embed

Target users: social observatories, transparency NGOs, municipal council sites.

### Option A — iframe (simplest)

```html
<iframe
  src="https://{pages-host}/widget.html?municipio={ibge}&lang=en"
  title="Apura — verified gazette bulletin"
  width="100%"
  height="480"
  loading="lazy"
  style="border:0; max-width:480px;"
></iframe>
```

- `widget.html` reads `edicao.json` (or subset) client-side.
- Respects `lang=en` for UI chrome; gazette excerpts remain PT with EN summary layer.

### Option B — script embed (stretch)

```html
<div id="apura-widget" data-municipio="2700706" data-lang="en"></div>
<script src="https://{pages-host}/widget.js" async></script>
```

Same data contract; script injects shadow-DOM card list for style isolation.

**Sandbox:** widget is read-only; no write actions, no auto-post.

---

## 4. Social — story card (stretch goal)

Optional export for Instagram/WhatsApp Status:

- **Size:** 1080×1920 px PNG
- **Content:** masthead, date, municipality, top headline, QR or short URL to edition
- **Brand:** lacre red `#8B1E2F` accent — **not** WhatsApp green
- **Generation:** headless canvas or static template + `make story-card` (R3 if time)

Manual upload only — no Instagram Graph API in scope.

---

## 5. Language strategy

| Surface | Language | Rationale |
|---|---|---|
| README, SUBMISSION.md, this doc, judge-facing UI labels | **English** | Foreign judges, rubric clarity |
| Gazette excerpts, literal evidence | **Portuguese (source)** | Legal text is PT-BR |
| Headlines / leads on cards | **EN summary + PT excerpt block** | Judges read EN; Brazilian users read PT |
| `lang` attribute on pages | `en` for submission build; `pt-BR` toggle optional | Accessibility |

**Pattern:**

```
[EN headline & lead]
[PT trecho literal — blockquote]
[PDF link · confidence badge]
```

Do not machine-translate legal excerpts for the evidence layer; summarize in EN above the quote.

---

## 6. Acceptance criteria (R2b)

Verifiable without PO interpretation:

1. [ ] Mobile viewport (375px) shows readable card stack without horizontal scroll — see [[11 - Design da Edição Digital]].
2. [ ] At least one edition page includes valid OG tags; link paste in WhatsApp shows preview (manual test screenshot acceptable).
3. [ ] "Share on WhatsApp" opens `wa.me/?text=…` with pre-filled digest; **no auto-send**.
4. [ ] Share actions disabled until item cleared from "Em apuração" (or global approve flag documented in spec).
5. [ ] HTML digest template exists for ≥1 municipality, rendered from `edicao.json`.
6. [ ] Widget iframe loads on a sample HTML page with `lang=en` UI and PT evidence block.
7. [ ] README § Distribution lists channels; SUBMISSION.md references mobile-first delivery.

**Stretch:** 1080×1920 story PNG export documented in changelog.

---

## 7. Out of scope (hackathon)

- WhatsApp Business API / Twilio auto-send
- Push notifications / PWA install prompts
- Instagram/Facebook auto-posting
- CRM, subscriber management, paid email (Mailchimp integration)
- Crawling or republishing beyond CC-BY attribution rules

---

## Related

- [[11 - Design da Edição Digital]] — mobile-first cards, share button styling
- [[01a - Plano de Execução]] — R2b schedule block
- ADR-005 in repo `.squad/decisions.md` — distribution + English-first submission
