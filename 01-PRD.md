# Workflow Deck — Product Requirements Document

**Owner:** Arya / Elux Space
**Status:** Draft v1
**Last updated:** 2026-04-28

---

## 1. Problem

The Elux team uses AI daily but in inconsistent, undocumented ways. Lintang, Dewi, and Rasya each have personal workflows — some efficient, some not — and there is no shared artifact that captures *how* anyone actually uses AI. This blocks three things:

1. **Optimization.** We cannot improve what we cannot see. Without visible workflows, we cannot identify where AI is being underused, misused, or duplicated across roles.
2. **Onboarding.** New freelancers activated from the ex-intern roster have to reverse-engineer how Elux uses AI per role. Currently this is tribal knowledge.
3. **Quality control.** Execution gaps (Lintang missing details, Dewi processing slowly, Rasya missing specs) may partly stem from suboptimal AI usage that nobody has audited.

The team needs to *document* their AI workflows. The friction is that "writing a presentation" sounds like a project. People avoid it.

## 2. Solution

A lightweight web app where a team member pastes bullet points describing their workflow, and AI generates a clean, presentable HTML deck. The deck is saved as a `.md` file in a shared GitHub repo so it can be loaded, edited, versioned, and reviewed.

The app is the smallest possible wrapper that turns "I have 8 bullet points about how I use ChatGPT for outreach" into "I have a shareable presentation everyone can review by Friday."

## 3. Goals

**Primary goal:** Every Elux team member produces at least one workflow deck within two weeks of launch.

**Secondary goals:**
- Workflows become reviewable artifacts in standups
- Arya can spot AI optimization opportunities across roles
- New hires can read existing decks instead of asking
- The format is simple enough to update monthly

## 4. Non-goals

- Not a slide editor (no drag-and-drop, no design tools)
- Not a CMS (GitHub *is* the storage)
- Not a public-facing tool (internal team use)
- Not a polished SaaS product (internal MVP)
- Not replacing Notion for general docs (this is for *workflow presentations only*)

## 5. Users

| Role | Use case | Frequency |
|------|----------|-----------|
| Arya | Reviews team decks, creates own workflows | Weekly |
| Lintang | Documents PM + client comms workflow | Monthly updates |
| Dewi | Documents lead sourcing + content workflow | Monthly updates |
| Rasya | Documents UI design + spec workflow | Monthly updates |
| Freelancers | Reads existing decks during onboarding | Once at activation |

## 6. Success metrics

**Two weeks after launch:**
- 4 of 4 core team members have created at least one deck
- At least 8 decks total in the repo
- At least 1 optimization identified by Arya from reading decks

**Two months after launch:**
- Every role has 2+ decks
- Decks are referenced in at least one freelancer onboarding
- The team has updated at least 50% of decks at least once

## 7. Constraints

- Must use GrowthCircle custom AI provider (endpoint + key supplied by Arya)
- Must use GitHub for storage (auto-commit via API token)
- Output format is HTML presentation, source format is `.md`
- Hosted on Vercel. Static SPA + thin Vercel serverless functions for any call carrying a secret. No long-running backend.
- All secrets (GrowthCircle API key, GitHub PAT) live in Vercel environment variables — never reach the browser, never sit in `localStorage`/`sessionStorage`.
- "Claude style" aesthetic (warm off-white, Fraunces serif, restrained)

## 8. Risks

| Risk | Mitigation |
|------|------------|
| Team won't use it (friction) | Bullet-point input is the lowest friction format. Test with one person first. |
| AI generates generic decks | Tight system prompt with workflow-specific structure (see SPEC). |
| Tokens leak via the client | Tokens never reach the browser — they live only in Vercel env vars and are read inside serverless functions. Use fine-scoped PATs. |
| Anyone with the URL burns GrowthCircle credits | Protect the deploy with Vercel Deployment Protection or an `APP_PASSWORD` check in the API routes. Decide before going live. |
| GrowthCircle endpoint changes | Endpoint and model name are env vars, swappable without a code change (re-set in Vercel and redeploy). |
| Decks become stale | Out of scope for v1; address with a quarterly review ritual. |

## 9. Open questions

- Should decks have an author field auto-populated, or selected per save?
- Do we want a "draft" vs "published" status, or is everything in the repo published?
- Should the app support editing existing decks, or only viewing + creating new ones?

*Recommendation for v1: author is a free-text field saved with the deck. No draft status. Editing existing decks is v2.*
