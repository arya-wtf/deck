# User Manual — Workflow Deck

How to create, browse, and present AI workflow decks.

---

## First use

When you open the app for the first time (or a new session), click the **⊙** icon in the top-right corner and set your name. This is used to attribute decks you save. The app remembers it for the rest of the session.

If an app password was set by Arya, you'll be asked for it the first time you try to generate or browse. Enter it once and the app remembers it for the session.

---

## Creating a deck

1. Make sure **Create** is selected in the top navigation.
2. Fill in:
   - **Title** — what the workflow is called (e.g. "How I source leads with AI")
   - **Author** — your name (auto-fills from your session name)
   - **Role** — your role (e.g. Marketing, Design, PM)
   - **Bullets** — paste bullet points describing your workflow. One bullet per line. More detail = better deck. Aim for 6–15 bullets.
3. Click **Generate deck**.
4. Wait 10–20 seconds. The AI generates a structured deck.

---

## After generation

You'll see two panels:

- **Left — Markdown source**: the raw text of your deck. You can edit it directly. Any changes update the slide preview on the right in real time.
- **Right — Slide preview**: thumbnail of each slide. Click any slide to jump into Present mode.

### Buttons
| Button | What it does |
|--------|-------------|
| **Save to GitHub** | Commits the deck as a `.md` file in the configured repo |
| **Present** | Opens fullscreen presentation mode |
| **Regenerate** | Sends the same bullets back to the AI for a fresh attempt |
| **Discard** | Clears the preview and starts over |

---

## Saving

Click **Save to GitHub**. The file is committed to the GitHub repo configured by Arya (shown in the ⊙ panel as "Saving to …").

Filename format: `YYYY-MM-DD-yourname-your-title.md`

If a file with that name already exists, the app offers to save it as `-v2` instead.

---

## Present mode

Click **Present** or click any slide thumbnail. In presentation mode:

| Key / Action | Effect |
|--------------|--------|
| `→` or `Space` | Next slide |
| `←` | Previous slide |
| `Esc` | Exit presentation |
| `F` | Toggle fullscreen |
| `E` | Edit this deck |
| Click right half of screen | Next slide |
| Click left half of screen | Previous slide |
| Swipe left/right | Next / previous slide (touch) |

The progress bar at the top and the counter at the bottom-right (`3 / 8`) show where you are.

---

## Editing an existing deck

1. Open the deck from the Library (or from Present mode press `E`).
2. The markdown editor opens with the deck's current content.
3. Edit the markdown directly.
4. Click **Save to GitHub** — this overwrites the existing file (the app tracks the file's `sha` to prevent conflicts).

---

## Library

Click **Library** to see all decks in the shared repo.

- Decks are sorted newest first (by `date` in frontmatter).
- Click any row to open the deck in Present mode.
- Use the **tag chips** at the top to filter by tag. Click a chip again to clear the filter.

---

## Tips

- **Sparse bullets are fine** — the AI will mark inferred content with `[verify]` so you can review and correct it.
- **Don't invent tools or numbers** — the AI only uses what you give it. Be specific.
- **Edit the markdown** — the AI gives you a starting point. Fix slide titles, reorder, trim — the editor is live.
- **Aim for 6–12 bullets** for a good 5–9 slide deck. Too few → sparse slides. Too many → the AI has to cut things.
- **Refresh the Library** by switching away and back if you just saved a new deck — the list caches for 30 seconds.

---

## Deck file format

Each deck is a `.md` file with this structure (stored in the GitHub repo):

```
---
title: How I Source Leads with AI
author: Dewi
role: Marketing
date: 2026-04-29
tags: [marketing, leads, outbound]
tools: [ChatGPT, Apollo, Claude]
version: 1
---

# How I Source Leads with AI

> A one-line summary of the workflow.

---

## Slide Title

- Point one
- Point two

---

## Next Slide

Body text or bullets.

---
```

You can edit `.md` files directly on GitHub if you prefer — any valid file in the configured folder will appear in the Library.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| "Couldn't reach the AI service" | GrowthCircle may be down or the endpoint/key is misconfigured. Try again; tell Arya if it persists. |
| "Couldn't save to GitHub" with 401 | The GitHub token expired. Tell Arya to refresh it in Vercel. |
| "Service is not configured" | A required env var is missing. Tell Arya. |
| App asks for a password every reload | That's expected — session storage clears on tab close. |
| Library shows stale data | Switch to Create and back to Library to force a reload. |
| Deck saved but doesn't appear in Library | Wait 30 seconds (the list caches briefly) or switch modes to refresh. |
