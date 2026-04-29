# Workflow Deck — Build Plan

**Companion to:** 01-PRD.md, 02-TECHNICAL-SPEC.md, 03-UX-SPEC.md

---

## Phasing strategy

Three milestones. Each is independently shippable and testable. Don't gold-plate M1 before M2 works end-to-end.

---

## M1 — Skeleton (working end-to-end loop)

**Goal:** One person can generate a deck and save it to GitHub. Nothing else.

**Includes:**
- Vercel project linked, env vars configured (`GROWTHCIRCLE_*`, `GITHUB_*`), `.env.example` committed
- `api/generate.js` — proxies bullets → GrowthCircle → markdown
- `api/decks.js` — `PUT /api/decks/{filename}` saves to GitHub
- Topbar shell + brand mark + mode switcher (Create + Library buttons exist; Library is a placeholder)
- Create mode: title, author, role, bullets inputs (author kept in `sessionStorage`)
- Generate flow: client → `/api/generate` → markdown back → display in a textarea
- Save flow: client → `/api/decks/{filename}` → success toast
- Basic styling (Fraunces + Inter loaded, palette applied, but no fancy layout)
- Pick and wire access control: Vercel Deployment Protection **or** an `APP_PASSWORD` check in the API handlers

**Excludes:**
- Library mode
- Present mode
- Markdown preview / slide preview
- Filename collision handling
- Tag filtering

**Success criteria:** Arya can paste 5 bullets, hit Generate, see markdown, hit Save, and find the file in the GitHub repo within 30 seconds.

**Time estimate:** 4–6 hours of build time.

---

## M2 — Library + Present (the read path)

**Goal:** Anyone can see and read existing decks.

**Includes:**
- `GET /api/decks` — returns parsed frontmatter for every `.md` (server resolves frontmatter so the client gets one payload)
- `GET /api/decks/[name]` — returns single file content + sha
- Library mode: render rows from `/api/decks`, sort by date descending
- Click row → Present mode (fetches file via `/api/decks/[name]`)
- Present mode: full-viewport slide rendering with `marked` + `DOMPurify`
- Keyboard navigation (arrows, esc, F, E)
- Progress bar + slide counter
- Touch / click navigation
- Empty state for library

**Excludes:**
- Tag filtering (defer to M3)
- Edit-from-present flow (defer to M3)
- Markdown editor with live preview in Create (defer to M3)

**Success criteria:** Lintang can open the app, browse the library, pick Dewi's deck, and present it without ever touching the markdown.

**Time estimate:** 4–6 hours.

---

## M3 — Polish + edit loop

**Goal:** The tool feels complete enough that the team will actually adopt it.

**Includes:**
- Markdown source + slide preview side-by-side in Create mode
- Edit existing decks: from Present mode, `E` loads the deck back into Create with its markdown editable, save updates the same file (with `sha`)
- Tag filter chips in Library
- Filename collision handling (server returns 409; client prompts overwrite or appends `-v2`)
- Loading states + skeleton screens
- Toast system for errors and confirmations
- Health-check endpoint `GET /api/health` that verifies env vars are set and the GitHub token works (used by Arya post-deploy, not a user-facing feature)
- README with deploy + env-setup instructions for Arya

**Excludes (move to v2):**
- Search bar in library
- Image embedding
- Streaming AI responses
- Mobile optimization beyond "doesn't break"
- Dark mode

**Success criteria:** Arya can hand the URL to Dewi with no walkthrough and Dewi can produce her first deck within 20 minutes.

**Time estimate:** 6–8 hours.

---

## After M3 — Adoption rituals (Arya's job, not the builder's)

The tool is useless if no one uses it. Plan for these in parallel with M2/M3:

1. **Seed it.** Arya writes the first deck himself, about his own AI workflow. This becomes the example.
2. **Pair-write.** Sit with Lintang, Dewi, Rasya one at a time for the first deck each. 30 min each.
3. **Standup ritual.** Every Monday, one person presents their deck. Builds the muscle of *making* decks.
4. **Quarterly review.** Arya reads all decks once a quarter, identifies optimizations, files them as suggestions.

---

## Dependencies + handoffs

| Need | Owner | Required by |
|------|-------|-------------|
| Vercel project + access for the builder to set env vars | Arya | M1 |
| GrowthCircle endpoint URL + API key + working model name (set as Vercel env vars) | Arya | M1 |
| GitHub repo created (e.g. `elux-space/team-workflows`) | Arya | M1 |
| Fine-scoped GitHub PAT (set as `GITHUB_TOKEN` Vercel env var) | Arya | M1 |
| Confirmation that GrowthCircle accepts OpenAI-format payloads | Arya | M1 |
| Access-control choice: Vercel Deployment Protection vs. shared `APP_PASSWORD` | Arya | Before M1 ships to a public URL |

---

## Risks during build

| Risk | Watch for | Response |
|------|-----------|----------|
| GrowthCircle doesn't match OpenAI format exactly | Generate fails on first call | Adapt request shape; document in spec |
| AI output is inconsistent | Frontmatter parse fails repeatedly | Tighten system prompt with stricter output rules + few-shot examples |
| GitHub API rate limits | Library load slows after many decks | Lazy-load file contents; only fetch frontmatter on list render |
| Team finds it too clunky | Adoption drops after week 2 | Get qualitative feedback, simplify the friction point |

---

## Definition of done (v1)

- [ ] All three modes work end-to-end on Chrome desktop, deployed to Vercel
- [ ] Secrets live only in Vercel env vars; the client bundle contains no tokens (verify by inspecting Network tab and built JS)
- [ ] Access control is in place — `/api/generate` cannot be called by an anonymous visitor
- [ ] At least 3 sample decks live in the GitHub repo
- [ ] README explains deploy + env setup in under 5 minutes
- [ ] Arya has personally produced a deck without help
- [ ] One other team member has produced a deck without help
