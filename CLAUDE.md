# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A **spec bundle**, not a codebase. Five numbered markdown files describe an unbuilt internal tool called **Workflow Deck** for the Elux Space team. There is no source code, no package manager, no build system here yet — the deliverable is the app described in `02-TECHNICAL-SPEC.md` §9.

Read the specs in numeric order: `00-README.md` → `01-PRD.md` → `02-TECHNICAL-SPEC.md` → `03-UX-SPEC.md` → `04-BUILD-PLAN.md`. `05-SAMPLE-DECK.md` is a fixture / few-shot example for the AI system prompt.

## What to build (high level)

A static SPA on Vercel that turns pasted bullet points into an HTML workflow deck, saves it as a `.md` file in a GitHub repo, and lets users browse + present existing decks. A thin layer of Vercel serverless functions proxies any call carrying a secret.

Three modes:
- **Create** — bullets → `POST /api/generate` (function calls GrowthCircle) → markdown → `PUT /api/decks/{filename}` (function calls GitHub)
- **Library** — `GET /api/decks` (function lists folder + parses frontmatter server-side) → row list
- **Present** — render `.md` as full-viewport slides (`marked` + `DOMPurify`), arrow-key navigation

Default deliverable layout (`02-TECHNICAL-SPEC.md` §9): `public/{index.html, app.js, styles.css}` for the SPA, `api/{generate.js, decks.js, decks/[name].js}` for serverless functions, `.env.example` documenting required env vars, plus `README.md`. Plain HTML/JS is preferred over React for M1 — faster to ship, no bundler.

## Non-negotiable constraints

- **Secrets only on the server.** GrowthCircle API key, GitHub PAT, and the target-repo config all live in Vercel environment variables. They never reach the browser, never appear in client JS, never sit in `sessionStorage`/`localStorage`. Verify by inspecting the built bundle.
- **Tokens are not user-entered.** There is no settings modal for credentials. Arya configures env vars in Vercel once. The only thing the user provides in-app is their name.
- **Client → API → external.** The browser only calls same-origin `/api/*` routes. Functions attach env-var secrets and call GrowthCircle or GitHub. No direct cross-origin calls from the client to either service.
- **Required env vars** (`02-TECHNICAL-SPEC.md` §3.2): `GROWTHCIRCLE_ENDPOINT`, `GROWTHCIRCLE_API_KEY`, `GROWTHCIRCLE_MODEL`, `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH`; optional: `GITHUB_FOLDER`, `APP_PASSWORD`.
- **Access control before public URL.** `/api/generate` calls GrowthCircle and burns credits per call. Pick one of: Vercel Deployment Protection (Pro tier) or a shared-password check against `APP_PASSWORD` in each handler. Don't ship without one.
- **GrowthCircle is OpenAI-compatible.** Confirm payload shape with Arya before wiring.
- **GitHub is the storage layer.** No DB, no CMS. The `PUT /api/decks/{filename}` handler base64-encodes the markdown and calls the GitHub Contents API. Editing existing files requires the prior `sha` (returned by `GET /api/decks/{filename}`).
- **Deck file format is fixed.** YAML frontmatter (`title`, `author`, `role`, `date`, `tags`, `tools`, `version`) + slides separated by `---` lines, one `##` heading per slide, 5–9 slides total. See `02-TECHNICAL-SPEC.md` §3.1 and `05-SAMPLE-DECK.md`.
- **The system prompt in `02-TECHNICAL-SPEC.md` §4.3 is the contract.** Do not paraphrase it when implementing — copy it verbatim into the `/api/generate` handler. `05-SAMPLE-DECK.md` is the canonical few-shot example.

## Local dev

`vercel dev` runs the SPA and the functions together against `.env.local`. Point `GITHUB_REPO` at a throwaway test repo locally — the functions will write to whatever repo is configured, including production if you're not careful.

## Build phasing

`04-BUILD-PLAN.md` defines three independently shippable milestones. Don't gold-plate M1 before M2 works end-to-end.

- **M1 — Skeleton:** Create mode + settings modal + GrowthCircle call + GitHub save. No Library, no Present, no preview. Done when one bullet-paste produces a file in the repo.
- **M2 — Library + Present:** Read path. Folder listing, frontmatter parsing, full-viewport slide rendering, keyboard nav.
- **M3 — Polish + edit loop:** Side-by-side markdown/preview, edit-existing flow (with `sha`), tag filters, collision handling, settings validation.

Anything beyond M3 (search, images, streaming, dark mode, mobile) is out of scope for v1.

## Aesthetic — "Claude style"

Warm off-white background (`#f5f4ef`), Fraunces serif for display, Inter for UI, JetBrains Mono for code/metadata. Single terracotta accent (`#c96442`) used sparingly. Thin `1px solid #e3e0d6` borders, never hard black. The brand mark `✦` is the only flourish; no emoji in UI chrome. Full palette + typography rules in `03-UX-SPEC.md` §1.

## What Arya owes the build

Per `00-README.md` and `04-BUILD-PLAN.md` "Dependencies + handoffs": GrowthCircle endpoint URL, API key, model name, confirmation of OpenAI payload format, GitHub repo, and a fine-scoped GitHub PAT. M1 cannot ship without these.
