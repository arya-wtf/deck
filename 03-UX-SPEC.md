# Workflow Deck — UX Specification

**Companion to:** 01-PRD.md, 02-TECHNICAL-SPEC.md

---

## 1. Aesthetic direction

"Claude style" — warm, restrained, editorial. The opposite of a generic SaaS dashboard.

**Palette:**
- Background: `#f5f4ef` (warm off-white / paper)
- Elevated surfaces: `#ffffff`
- Primary text: `#1a1915` (near-black, slightly warm)
- Secondary text: `#4a4843`
- Faint text: `#8a877f`
- Lines: `#e3e0d6`
- Accent: `#c96442` (terracotta — used sparingly, only for primary actions and the brand mark)
- Success: `#5d7a4e`
- Warning: `#b8860b`

**Typography:**
- Display / headings: Fraunces (serif, slight italic for the brand mark)
- Body / UI: Inter (sans, weights 400–600)
- Code / metadata: JetBrains Mono

**Principles:**
- Generous whitespace
- Thin, soft borders (`1px solid #e3e0d6`) — never hard black
- Borders for structure, not boxes for everything
- One accent color used sparingly. If everything is accent, nothing is.
- No emoji in UI chrome. The brand mark `✦` is the only flourish.
- Slight serif for moments of warmth (page titles, slide titles). Sans for everything else.

## 2. Layout (top-level)

```
┌────────────────────────────────────────────────────────────┐
│  ✦ Workflow Deck    [Create] [Library]      ⚙ ⌃           │  ← Topbar (sticky)
├────────────────────────────────────────────────────────────┤
│                                                            │
│                  (active mode content)                     │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

- Topbar: 64px tall, sticky, `border-bottom: 1px solid var(--line)`
- Brand mark on the left (Fraunces italic, terracotta accent on `✦`)
- Mode switcher (segmented control): Create | Library
- Right side: settings gear, optional "?" help icon
- Main content area: max-width 880px on Create, max-width 1100px on Library, full-viewport on Present

## 3. Create mode

### 3.1 Initial state

A single page divided into two phases: **Input** and **Preview**.

```
┌────────────────────────────────────────────────────────┐
│                                                        │
│   Document a workflow                                  │  ← Fraunces 32px
│   Paste your bullet points. AI shapes them into a      │  ← Inter 15px, soft
│   reviewable deck.                                     │
│                                                        │
│   ┌──────────────────────────────────────────────┐     │
│   │ Title                                        │     │
│   │ [How I source leads with AI________________] │     │
│   ├──────────────────────────────────────────────┤     │
│   │ Author          Role                         │     │
│   │ [Dewi________]  [Marketing________________]  │     │
│   ├──────────────────────────────────────────────┤     │
│   │ Bullets                                      │     │
│   │ ┌──────────────────────────────────────────┐ │     │
│   │ │ - I start every Monday by...             │ │     │
│   │ │ - I use Apollo to pull...                │ │     │
│   │ │                                          │ │     │
│   │ │                                          │ │     │
│   │ └──────────────────────────────────────────┘ │     │
│   │                                              │     │
│   │ 247 / 5000 chars                             │     │
│   └──────────────────────────────────────────────┘     │
│                                                        │
│                          [Generate deck →]             │
│                                                        │
└────────────────────────────────────────────────────────┘
```

- Title input: full-width, Fraunces 24px, no border, just bottom underline `1px solid var(--line)`. Looks like a notebook line.
- Author + role: two columns, Inter 14px, same underline style
- Bullets textarea: monospace placeholder, 240px min height, auto-grows. Border: `1px solid var(--line)`, `border-radius: 6px`. Subtle padding 16px.
- Char counter: bottom-right of textarea, Inter 12px, `var(--ink-faint)`
- Generate button: bottom-right, terracotta accent, white text, 12px 20px padding, 6px radius, no shadow
- Disabled until title + bullets have content

### 3.2 Generating state

Generate button replaces with a small loader pulse + "Drafting your deck…" text. Other inputs disabled. Cancellable via a small × button.

Optional: stream the response if the GrowthCircle endpoint supports SSE, so the user sees slides forming in real time.

### 3.3 Preview state

After generation, the layout splits horizontally:

```
┌────────────────────────────────────────────────────────┐
│  ← Back to input                                       │
│                                                        │
│   How I Source Leads with AI                           │  ← title preview, Fraunces 28px
│   by Dewi · Marketing · Apr 28, 2026                   │  ← Inter 13px, faint
│                                                        │
│   ┌────────────────────┬─────────────────────────┐    │
│   │ Markdown source    │ Slides preview          │    │
│   │ (editable)         │ (live, scrollable)      │    │
│   │                    │                         │    │
│   │ # ...              │ ┌───────────────────┐   │    │
│   │ > ...              │ │  Slide 1          │   │    │
│   │                    │ └───────────────────┘   │    │
│   │ ---                │ ┌───────────────────┐   │    │
│   │ ## Slide 2         │ │  Slide 2          │   │    │
│   │ - point            │ └───────────────────┘   │    │
│   │                    │ ...                     │    │
│   └────────────────────┴─────────────────────────┘    │
│                                                        │
│         [Regenerate]  [Save & open ↗]  [Save to repo →] │
└────────────────────────────────────────────────────────┘
```

- Markdown editor: monospace, `var(--bg-elevated)` background, line numbers off, simple textarea (or CodeMirror if already in stack)
- Live preview: each slide rendered as a small card with `1px solid var(--line)`, slight padding, slide number in top-left corner. Stacks vertically and scrolls.
- The two panels are linked: scrolling the markdown highlights the corresponding preview slide (nice-to-have, not required for v1)
- Buttons:
  - **Regenerate**: ghost button (border only), regenerates from the same bullets
  - **Save & open**: saves to GitHub, then jumps to Present mode
  - **Save to repo**: saves and returns to Library

### 3.4 Save success state

Brief inline confirmation (not a popup): "Saved to elux-space/team-workflows · `2026-04-28-dewi-lead-sourcing.md`" with a faint checkmark. Auto-dismisses after 4 seconds.

## 4. Library mode

```
┌────────────────────────────────────────────────────────┐
│                                                        │
│   Library                              [+ New deck]    │  ← Fraunces 32px
│   8 workflows · last updated 2 days ago                │
│                                                        │
│   Filter:  [All] [Marketing] [Design] [PM] [Dev]       │  ← tag chips
│                                                        │
│   ┌──────────────────────────────────────────────────┐ │
│   │ How I Source Leads with AI                       │ │
│   │ Dewi · Marketing · Apr 28, 2026 · v1             │ │
│   │ leads · outbound · ChatGPT, Apollo, Claude       │ │
│   ├──────────────────────────────────────────────────┤ │
│   │ Daily Client Comms Workflow                      │ │
│   │ Lintang · PM · Apr 25, 2026 · v2                 │ │
│   │ comms · slack · ChatGPT                          │ │
│   ├──────────────────────────────────────────────────┤ │
│   │ Figma to Webflow Spec Handoff                    │ │
│   │ Rasya · Design · Apr 22, 2026 · v1               │ │
│   │ design · webflow · Claude, Figma                 │ │
│   └──────────────────────────────────────────────────┘ │
│                                                        │
└────────────────────────────────────────────────────────┘
```

- Each row: title in Fraunces 18px, metadata in Inter 13px (faint), tags + tools as a comma-separated line beneath
- Hover: row background lightens to `#fafaf6`, cursor pointer
- Click: opens in Present mode
- Right-side small icon-buttons on hover: open-in-github (↗), copy-link
- Empty state: Fraunces italic message "No workflows yet. Be the first." with a [+ Create] button

### 4.1 Sort + filter

- Default sort: most recently updated first
- Filter chips: derived from frontmatter tags across all decks
- Search bar (optional v1.5): matches title, author, tags

## 5. Present mode

Full viewport. Removes the topbar.

```
┌────────────────────────────────────────────────────────┐
│ ▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │  ← progress bar (3px)
│                                                        │
│                                                        │
│                                                        │
│                                                        │
│        How I Source Leads with AI                      │  ← Fraunces 56px, centered-left
│                                                        │
│        > A repeatable Monday-morning ritual            │  ← Fraunces italic 22px,
│        > that takes 45 min and feeds the week          │     blockquote with terracotta
│                                                        │     left border 3px
│                                                        │
│                                                        │
│                                                        │
│                                                        │
│  Dewi · Marketing                          1 / 8       │  ← bottom strip
└────────────────────────────────────────────────────────┘
```

**Slide layout:**
- Padding: 96px sides on desktop, 32px on mobile
- Title slide: Fraunces 56px, blockquote summary at 22px italic
- Content slides: `##` heading at Fraunces 36px, body at Inter 18px, line-height 1.7
- Bullets: hanging indent, terracotta `·` markers (no default discs)
- Code blocks: `var(--bg-elevated)` background, JetBrains Mono 15px
- Blockquotes: 3px left border in terracotta, italic Fraunces

**Controls:**
- Bottom-left: author + role
- Bottom-right: slide counter (e.g. "3 / 8") in JetBrains Mono 12px
- Top progress bar: 3px tall, terracotta fill
- All controls fade out after 2s of mouse inactivity, fade back in on movement

**Keyboard:**
- `→` / `Space` / `PageDown` / `J`: next slide
- `←` / `Shift+Space` / `PageUp` / `K`: previous slide
- `F`: toggle browser fullscreen
- `E`: edit (returns to Create mode with this deck loaded)
- `Esc`: exit to Library

**Touch:**
- Tap right half: next
- Tap left half: previous
- Swipe: same as taps

**Transitions:**
- Slide change: 200ms cross-fade. No flashy slides.

## 6. Identity panel (was: Settings modal)

The original spec called for a full settings modal collecting GrowthCircle and GitHub credentials per session. **That is gone.** Tokens and target-repo config now live in Vercel env vars (see `02-TECHNICAL-SPEC.md` §3.2). The only thing the user supplies in-app is their name.

Triggered by the gear icon in topbar. Small panel, not a full modal.

```
┌──────────────────────────────────────────────┐
│  You                                       × │
├──────────────────────────────────────────────┤
│                                              │
│  Your name (used for save attribution)       │
│  [Dewi_____________________________________]│
│                                              │
│  ─────────────────────────────────────────── │
│                                              │
│  Saving to                                   │  ← Inter 12px, faint label
│  elux-space/team-workflows · decks/ · main   │  ← read-only, JetBrains Mono
│                                              │
│  AI provider                                 │  ← faint label
│  Configured by Arya                          │  ← read-only
│                                              │
│                          [Cancel]  [Save]    │
└──────────────────────────────────────────────┘
```

- Panel max-width 420px
- Backdrop: `rgba(26,25,21,0.4)`, blur 4px
- Panel: `var(--bg-elevated)` background, soft shadow (`0 24px 48px rgba(0,0,0,0.08)`), 12px radius
- "Saving to" line is populated from a small `GET /api/config` endpoint that returns the **non-secret** parts of the config (`{ owner, repo, folder, branch }`) — never returns tokens. This is purely a "you're configured correctly" reassurance.
- Author persists in `sessionStorage` so the panel only appears once per session (or on first save if skipped).
- No password fields anywhere. No "test token" button. If something is misconfigured the user sees a toast like "Service is not configured. Tell Arya." — they cannot fix it from the UI.

## 7. Empty + error states

| State | Treatment |
|-------|-----------|
| Library empty | Centered Fraunces italic "No workflows yet." + [+ Create] button |
| Author missing on Generate | Inline focus on the "Your name" field with a soft hint "Add your name so we can attribute the deck" |
| GrowthCircle error | Toast bottom-right: "Couldn't reach the AI service. Try again, or tell Arya if it keeps happening." Retry button. |
| GitHub error | Toast bottom-right: generic "Couldn't save to GitHub right now." If status is 401/403, add "Tell Arya — the access token may need refreshing." |
| Server misconfigured (env vars missing) | Toast: "Service is not configured. Tell Arya." Disable Generate/Save until reload. |
| Network offline | Banner top: "You're offline. Drafts won't save." |

## 8. Responsive behavior

- Desktop (≥1024px): full layouts as described
- Tablet (768–1023px): Create mode preview stacks vertically (markdown above, slides below). Library rows shrink padding.
- Mobile (<768px): Create mode is input-only with a "Preview" page; Present mode works but is less ideal. This is a desktop-first internal tool — mobile is not a priority.

## 9. Accessibility minimums

- Focus rings visible on all interactive elements (`outline: 2px solid var(--accent); outline-offset: 2px`)
- All buttons have accessible labels (`aria-label` for icon-only)
- Modal traps focus, `Esc` closes
- Present mode: text contrast meets WCAG AA at all sizes
- Keyboard navigation works throughout — no mouse-only flows
