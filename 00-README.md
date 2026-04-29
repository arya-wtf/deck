# Workflow Deck — Spec Bundle

A documentation set for building **Workflow Deck**, an internal tool for the Elux Space team to document their AI workflows as shareable HTML presentations stored as markdown in GitHub.

## What's in here

| File | Purpose | Read order |
|------|---------|------------|
| `01-PRD.md` | Why we're building this, who it's for, success criteria | Read first |
| `02-TECHNICAL-SPEC.md` | Architecture, data model, API contracts, system prompt | Read second |
| `03-UX-SPEC.md` | Visual design, layouts, interactions per screen | Read third |
| `04-BUILD-PLAN.md` | Phased milestones with definitions of done | Read fourth |
| `05-SAMPLE-DECK.md` | Example output — useful as a fixture and a few-shot example for the AI | Reference |

## How to use this bundle in Antigravity

1. Drop all five files into the project context
2. Point Antigravity at `01-PRD.md` first to establish the problem
3. Then `02-TECHNICAL-SPEC.md` for the contract
4. Then `03-UX-SPEC.md` for the look
5. Then `04-BUILD-PLAN.md` to scope the build (start with M1, ship, then M2, then M3)
6. Use `05-SAMPLE-DECK.md` as a reference fixture — paste it into the AI system prompt as a few-shot example to lock in output format

## What Arya needs to provide before build starts

All secrets are entered **once** into Vercel env vars (dashboard or `vercel env add`) — not into the app at runtime.

- [ ] GrowthCircle endpoint URL → `GROWTHCIRCLE_ENDPOINT`
- [ ] GrowthCircle API key → `GROWTHCIRCLE_API_KEY` (encrypted, server-only)
- [ ] GrowthCircle model name → `GROWTHCIRCLE_MODEL`
- [ ] Confirmation that GrowthCircle accepts OpenAI chat completions format (or the actual format if different)
- [ ] GitHub repo created and accessible (e.g. `elux-space/team-workflows`) → `GITHUB_OWNER`, `GITHUB_REPO`, optionally `GITHUB_FOLDER`, `GITHUB_BRANCH`
- [ ] Fine-grained GitHub PAT with `Contents: read and write` on that repo → `GITHUB_TOKEN` (encrypted, server-only)
- [ ] Decision on access control: Vercel Deployment Protection (Pro tier) **or** an `APP_PASSWORD` env var checked by the API routes

## Stack notes

- Static SPA in `public/` + Vercel serverless functions in `api/` for anything that carries a secret
- Plain HTML/JS or React — builder's choice. Plain JS is faster to ship for M1.
- Local dev: `vercel dev` against `.env.local` (point at a throwaway test repo, not the real one)
- Production: deploy to Vercel; env vars set per-environment in the Vercel dashboard

## One-line summary

> Paste bullets, get a workflow deck, save to GitHub. Three screens. Done.
