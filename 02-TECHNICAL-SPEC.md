# Workflow Deck — Technical Specification

**Companion to:** 01-PRD.md
**Audience:** Engineer / Antigravity / AI builder

---

## 1. Architecture

Static SPA hosted on Vercel, with a thin layer of Vercel serverless functions that proxy any call requiring a secret. Tokens live in Vercel environment variables — never reach the browser, never live in `localStorage` or `sessionStorage`.

```
┌─────────────────────────────────────────────────┐
│                 Browser (SPA)                   │
│                                                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │
│  │  Create  │  │ Library  │  │   Present    │   │
│  └────┬─────┘  └────┬─────┘  └──────┬───────┘   │
│       │             │                │           │
│       ▼             ▼                ▼           │
│  ┌─────────────────────────────────────────┐    │
│  │   Client state: { author }              │    │
│  │   (sessionStorage — no secrets)         │    │
│  └─────────────────┬───────────────────────┘    │
│                    │                             │
└────────────────────┼─────────────────────────────┘
                     │ same-origin fetch
                     ▼
       ┌─────────────────────────────────┐
       │   Vercel serverless functions   │
       │                                 │
       │   /api/generate                 │
       │   /api/decks       (GET, PUT)   │
       │   /api/decks/[name] (GET)       │
       │                                 │
       │   reads env vars for tokens     │
       └────────┬────────────────┬───────┘
                │                │
                ▼                ▼
          ┌──────────┐     ┌──────────┐
          │ GrowthCircle  │     │  GitHub  │
          │   API    │     │   API    │
          └──────────┘     └──────────┘
```

**Stack:**
- Plain HTML/CSS/JS for the client (no bundler required), served from `public/`
- Vercel serverless functions in `api/` for any call that carries a secret
- No database. GitHub repo is the persistence layer.
- Client only stores non-secret state (`author`) in `sessionStorage`
- Hosting: Vercel. One deployment = one configured target repo (env-driven). To point at a different repo, redeploy with different env values.

**Access control (v1):** API routes are unauthenticated. The deploy is internal — protect it with Vercel Deployment Protection (Pro tier) or by adding a shared-password check in each `/api/*` handler reading `APP_PASSWORD` from env. Pick one before going live; do not ship a publicly callable `/api/generate` (it would burn GrowthCircle credits for anyone with the URL).

## 2. Three modes

### 2.1 Create mode
User pastes bullet points → app sends to GrowthCircle → AI returns structured slide markdown → user previews → user saves to GitHub.

### 2.2 Library mode
App fetches the contents of the configured GitHub folder via the GitHub API → lists all `.md` files with title, author, date → user clicks to open in Present mode.

### 2.3 Present mode
Renders a `.md` file as full-screen HTML slides. Arrow keys navigate. `Esc` exits to Library. Includes an "Edit" button that loads the deck back into Create mode for revision.

## 3. Data model

### 3.1 Deck file format

Each deck is a single `.md` file. Filename convention: `YYYY-MM-DD-author-slug.md` (e.g. `2026-04-28-dewi-lead-sourcing.md`).

```markdown
---
title: How I Source Leads with AI
author: Dewi
role: Marketing
date: 2026-04-28
tags: [marketing, leads, outbound]
tools: [ChatGPT, Apollo, Claude]
version: 1
---

# How I Source Leads with AI

> One-line summary of the workflow

---

## Slide 2 Title

- Point one
- Point two
- Point three

---

## Slide 3 Title

Body content. Can be paragraphs or lists.

---
```

**Rules:**
- Frontmatter fields: `title`, `author`, `role`, `date`, `tags`, `tools`, `version` (all required except `tags` and `tools`)
- Slides separated by `---` on its own line
- First slide is the title slide (auto-generated from `title` + summary)
- Each slide has one `##` heading; body is markdown (lists, paragraphs, code blocks, blockquotes)
- No images in v1 (keeps the format simple and round-trippable)

### 3.2 Configuration

Configuration is split: **secrets and target repo live in Vercel env vars** (server-side, set once at deploy). **Identity (author name) lives in the browser.**

**Vercel environment variables** (configured in the Vercel dashboard or `vercel env` CLI):

| Name | Purpose | Example |
|------|---------|---------|
| `GROWTHCIRCLE_ENDPOINT` | Chat completions URL | `https://api.growthcircle.io/v1/chat/completions` (confirm exact host with Arya) |
| `GROWTHCIRCLE_API_KEY` | Bearer key for GrowthCircle | (secret) |
| `GROWTHCIRCLE_MODEL` | Model name | `claude-sonnet-4` |
| `GITHUB_TOKEN` | Fine-scoped PAT, write access to the workflows repo | (secret) |
| `GITHUB_OWNER` | Org or user that owns the repo | `elux-space` |
| `GITHUB_REPO` | Repo name | `team-workflows` |
| `GITHUB_FOLDER` | Folder inside the repo (optional, empty = root) | `decks` |
| `GITHUB_BRANCH` | Branch to read/write | `main` |
| `APP_PASSWORD` | Optional shared password if not using Vercel Deployment Protection | (secret) |

All are required for production except `GITHUB_FOLDER` and `APP_PASSWORD`. Mark every secret as **encrypted** and **not exposed to the browser** (do not prefix with `NEXT_PUBLIC_` or similar). The client must never see these values.

**Client-side state** (in `sessionStorage`, no secrets):

```js
{
  author: ""   // current user's name, asked once per session
}
```

The client asks for `author` on first save and remembers it for the session. There is no settings modal for tokens — they don't exist on the client.

## 4. GrowthCircle integration

The browser **never** calls GrowthCircle directly. It calls `/api/generate` on the same origin; the serverless function attaches the API key from env and forwards to GrowthCircle.

### 4.1 Client → `/api/generate`

```http
POST /api/generate
Content-Type: application/json

{
  "title":  "How I source leads with AI",
  "author": "Dewi",
  "role":   "Marketing",
  "bullets": "- I start every Monday by...\n- I use Apollo to..."
}
```

Response: `200 { "markdown": "..." }` on success, `4xx/5xx { "error": "..." }` on failure.

### 4.2 `/api/generate` → GrowthCircle

The endpoint must accept an OpenAI-compatible chat completions payload. Builder confirms format with Arya before final wiring.

```http
POST {GROWTHCIRCLE_ENDPOINT}
Authorization: Bearer {GROWTHCIRCLE_API_KEY}
Content-Type: application/json

{
  "model": "{GROWTHCIRCLE_MODEL}",
  "messages": [
    { "role": "system", "content": "{SYSTEM_PROMPT}" },
    { "role": "user", "content": "{USER_BULLETS}" }
  ],
  "temperature": 0.4,
  "max_tokens": 3000
}
```

### 4.3 System prompt

```
You are a workflow documentation assistant for the Elux Space team. Your job is to turn a person's bullet points about how they use AI in their daily work into a clear, scannable HTML presentation in markdown format.

Output rules:
1. Output ONLY the markdown content. No commentary, no code fences around the whole output.
2. Start with a frontmatter block (---) containing: title, author, role, date, tags, tools, version. Use placeholders like {{AUTHOR}} where the user has not provided a value — the app will fill these in.
3. The first content section is the title slide: a single # heading with the title, followed by a > blockquote one-line summary.
4. Each subsequent slide is separated by a --- line. Each slide has exactly one ## heading.
5. Aim for 5–9 slides total. Quality over quantity.
6. Slide structure should follow this rough flow:
   - Title slide
   - Slide 2: The problem this workflow solves (1–2 sentences + 2–4 bullets)
   - Slides 3–6: The actual steps, one logical phase per slide
   - Slide 7: Tools used (a list with one-line "what I use it for" per tool)
   - Slide 8 (optional): Pitfalls and lessons learned
   - Final slide: Next optimizations (what they want to improve)
7. Use plain language. Avoid corporate filler. The audience is teammates, not clients.
8. If the user's bullets are sparse, infer reasonable structure but mark inferences with [verify] so the human reviewer knows what to check.
9. Never invent specific tools, prompts, or numbers the user didn't mention.

Tone: clear, practical, slightly informal. Like a teammate explaining their process at a standup.
```

### 4.4 Response handling

`/api/generate` returns a single markdown string in the response body. The serverless function should validate before returning so the client never sees garbage:
1. Frontmatter parses
2. Slide count is in 5–9

If validation fails server-side, return `502 { "error": "...", "raw": "..." }` so the client can show the raw output with a "regenerate" button. On success the client shows side-by-side: editable markdown + live HTML preview.

## 5. GitHub integration

The browser **never** calls the GitHub API directly. It calls same-origin `/api/decks*` routes; the serverless function attaches `GITHUB_TOKEN` from env and uses `GITHUB_OWNER` / `GITHUB_REPO` / `GITHUB_FOLDER` / `GITHUB_BRANCH` to address the right path.

### 5.1 Save (create or update)

```http
PUT /api/decks/{filename}
Content-Type: application/json

{
  "content":  "{raw-markdown-string}",   // not base64; the function encodes
  "sha":      "{sha-if-updating}",       // omit when creating new
  "message":  "Add deck: {title} by {author}"
}
```

Server forwards as:

```http
PUT https://api.github.com/repos/{GITHUB_OWNER}/{GITHUB_REPO}/contents/{GITHUB_FOLDER}/{filename}
Authorization: Bearer {GITHUB_TOKEN}
Content-Type: application/json

{
  "message": "...",
  "content": "{base64-encoded-md-content}",
  "branch":  "{GITHUB_BRANCH}",
  "sha":     "..."  // when updating
}
```

If the file already exists and no `sha` was supplied, return `409` so the client can prompt to overwrite or version-bump the filename.

### 5.2 Library listing

```http
GET /api/decks
```

Server forwards as:

```http
GET https://api.github.com/repos/{GITHUB_OWNER}/{GITHUB_REPO}/contents/{GITHUB_FOLDER}?ref={GITHUB_BRANCH}
Authorization: Bearer {GITHUB_TOKEN}
```

The function should resolve frontmatter for each `.md` file before returning, so the client gets a single payload of `[{ filename, sha, title, author, role, date, tags, tools }]` and doesn't need to fan out further. Cache lightly (e.g. 30s) to avoid GitHub rate limits.

### 5.3 Single-file read

```http
GET /api/decks/{filename}
```

Returns `{ filename, sha, content }` where `content` is the decoded markdown string. Used by Present mode and the M3 edit flow.

### 5.4 Token scope

Required scopes for `GITHUB_TOKEN`: `Contents: read and write` on a fine-grained PAT scoped to only the workflows repo. Classic PAT alternative: `repo` (or `public_repo` if the repo is public). The token is set once in Vercel env and never seen by anyone except the serverless functions.

## 6. Present mode rendering

- Full-viewport (100vw × 100vh) per slide
- Markdown rendered with a small library (e.g. `marked`) — no images, so attack surface is minimal
- Sanitize output (e.g. `DOMPurify`) since deck content is user-authored
- Keyboard: `→` / `Space` next, `←` previous, `Esc` exit, `F` fullscreen, `E` edit
- Slide counter bottom-right (e.g. "3 / 8")
- Progress bar top edge
- Click left/right halves of screen also navigates (mobile-friendly)

## 7. Edge cases

| Case | Handling |
|------|----------|
| GrowthCircle returns malformed markdown | `/api/generate` returns 502 with `raw`; client shows raw output + regenerate button |
| GitHub commit conflict (file exists, no `sha`) | `/api/decks` returns 409; client prompts "overwrite" or appends `-v2` to filename |
| Author missing on Generate | Inline prompt for "Your name" — no full settings modal |
| GitHub repo empty in Library | Show empty state with a "Create your first deck" CTA |
| Network failure | Toast error, retain user input, do not lose draft |
| Server env misconfigured (missing `GROWTHCIRCLE_API_KEY` etc.) | Function returns 500 with a clear message; surface to user as "Service is not configured. Tell Arya." |
| `GITHUB_TOKEN` expired or invalid | Function returns 502; client shows a generic error and asks Arya to refresh the token in Vercel env |
| Very long bullet input (>4k chars) | Show warning at 3k, hard limit at 5k |

## 8. Out of scope (v1)

- Editing existing decks in-app (v2 — currently the only edit path is opening the `.md` directly in GitHub)
- Image embedding in slides
- Deck templates (beyond the implicit one in the system prompt)
- Comments / review threads (use GitHub PRs)
- Export to PDF or PowerPoint
- Multi-user concurrent editing

## 9. Folder structure of the deliverable

Vercel zero-config layout — static files in `public/`, serverless functions in `api/`:

```
workflow-deck/
├── public/
│   ├── index.html        # the SPA
│   ├── app.js            # all client logic
│   └── styles.css        # all styles
├── api/
│   ├── generate.js       # POST → GrowthCircle proxy
│   ├── decks.js          # GET (list) + PUT (save) on /api/decks
│   └── decks/[name].js   # GET single file by filename
├── vercel.json           # routing if needed (often optional)
├── .env.local            # local-dev env (gitignored)
├── .env.example          # documents required env vars (no secrets)
└── README.md             # setup + deploy instructions for Arya
```

If built as React/Next.js: standard Next.js structure with the same `/api` routes works identically. Plain JS is preferred for M1 — faster to ship, no bundler.

**Local dev:** `vercel dev` runs the static site and the functions together against `.env.local`. Keep the local `GITHUB_REPO` pointed at a throwaway test repo so dev doesn't write to the real workflows repo.
