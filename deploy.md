# Deploy Guide — Workflow Deck

How to go from repo to live Vercel app.

---

## Prerequisites

- Node 18+ installed locally (for `vercel` CLI)
- Vercel account (free tier is fine unless you want Deployment Protection)
- `vercel` CLI: `npm i -g vercel`
- GrowthCircle endpoint, API key, and model name from Arya
- GitHub fine-grained PAT (see §3)

---

## 1. Link to Vercel

```bash
cd /path/to/workflow-deck
vercel link
```

Follow the prompts. Choose your account, create a new project, name it `workflow-deck`.

---

## 2. Set environment variables

Run these one at a time. Each command will ask for the value.

```bash
# GrowthCircle (AI)
vercel env add GROWTHCIRCLE_ENDPOINT production
vercel env add GROWTHCIRCLE_API_KEY   production
vercel env add GROWTHCIRCLE_MODEL     production

# GitHub storage
vercel env add GITHUB_TOKEN  production
vercel env add GITHUB_OWNER  production   # e.g. arya-wtf
vercel env add GITHUB_REPO   production   # e.g. team-workflows
vercel env add GITHUB_BRANCH production   # main
vercel env add GITHUB_FOLDER production   # e.g. decks (leave empty for repo root)

# Optional — shared password protecting all /api/* routes
# Skip if using Vercel Deployment Protection (Pro)
vercel env add APP_PASSWORD production
```

> Mark `GROWTHCIRCLE_API_KEY`, `GITHUB_TOKEN`, and `APP_PASSWORD` as secret (they already are by default — Vercel encrypts all env vars).

To also run locally:
```bash
vercel env pull .env.local   # pulls production env to local file — keep it gitignored
```

Then in `.env.local` change `GITHUB_REPO` (and folder) to point at a **throwaway test repo** so local dev doesn't write to production.

---

## 3. Create the GitHub PAT

1. Go to **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens**
2. Click **Generate new token**
3. Name: `workflow-deck-write`
4. Expiration: 1 year
5. Repository access: **Only select repositories** → pick `arya-wtf/deck` (or your actual workflows repo)
6. Permissions → **Contents: Read and write**
7. Copy the token → paste when `vercel env add GITHUB_TOKEN` asks

---

## 4. Create the workflows folder in the GitHub repo

If using `decks` as `GITHUB_FOLDER`, make sure that folder exists in the repo before the first Library load. The quickest way:

```bash
# From the repo root
echo "placeholder" > decks/.gitkeep
git add decks/.gitkeep && git commit -m "init decks folder" && git push
```

Or just create it via the GitHub UI.

---

## 5. Deploy

```bash
vercel --prod
```

Vercel will build the project and give you a `https://workflow-deck-xxx.vercel.app` URL. That's it.

---

## 6. Verify

Visit `https://<your-deploy-url>/api/health`

Expected response:
```json
{ "ok": true }
```

If you see `missingEnv`, check step 2. If you see `github.status: 401`, re-check the PAT (step 3).

---

## 7. Access control

### Option A — `APP_PASSWORD` (already wired in the code)
Set `APP_PASSWORD` in step 2. Share the password with the team. The app will ask for it once per browser session.

### Option B — Vercel Deployment Protection (Pro tier)
Skip `APP_PASSWORD`. In the Vercel dashboard: **Project → Settings → Deployment Protection → Enable**. Anyone without a Vercel account in your team will be blocked at the platform level.

Pick one. Don't run without either — the `/api/generate` route calls GrowthCircle on every request.

---

## 8. Ongoing maintenance

| Task | Command |
|------|---------|
| Rotate GrowthCircle key | `vercel env rm GROWTHCIRCLE_API_KEY production` then `vercel env add …` then `vercel --prod` |
| Rotate GitHub token | Same pattern for `GITHUB_TOKEN` |
| Preview deploy (test before prod) | `vercel` (no `--prod`) |
| Local dev | `vercel dev` (requires `.env.local` from step 2) |

---

## Local dev reference

```bash
cp .env.example .env.local   # fill in values
vercel dev                    # runs on http://localhost:3000
```

Point `GITHUB_REPO` in `.env.local` at a throwaway test repo. The API routes write real files to whatever repo is configured.
