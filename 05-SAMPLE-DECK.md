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

> A repeatable Monday-morning ritual that takes 45 minutes and feeds the whole week's outreach.

---

## The problem

Cold outreach used to take me 3–4 hours every Monday and the conversion rate was bad. I was guessing at the ICP and writing every email from scratch.

- Manual list-building from LinkedIn took 2 hours
- Personalization was generic
- I had no system for tracking what worked
- Mondays felt like a fresh start every week

---

## Step 1 — ICP refresh (5 min)

Every Monday I open Claude with a saved prompt that asks: *given last week's replies, who responded, who didn't, what patterns?* I paste in the previous week's outreach log.

- I get back a 1-paragraph ICP refinement
- I update the saved Apollo search if anything changed
- I save the refinement to Notion for the quarterly review

---

## Step 2 — List pull (10 min)

Apollo with the refreshed search criteria. I export 50 contacts to CSV.

- Filter: SaaS founders, 2–20 employees, raised seed in last 18 months
- Geography: US + EU
- Excluded: anyone we've already touched in the last 60 days

---

## Step 3 — Personalization batch (20 min)

I drop the CSV into ChatGPT with a prompt that:
1. Researches each company's recent news (web search on)
2. Writes a 2-line opener that references something specific
3. Outputs a CSV with name, email, company, opener

This is the step that used to take 2 hours. Now it's 20 minutes and the openers are sharper because they reference actual recent context.

---

## Step 4 — Send + log (10 min)

I batch-send via Instantly with the openers as merge fields. Every reply gets logged in the CRM with a tag (`positive`, `negative`, `not-yet`, `ghost`).

- The tags become next Monday's input for Step 1
- The loop closes

---

## Tools

- **ChatGPT** — personalization at scale, web research per contact
- **Claude** — strategic thinking, ICP refinement, copy critique
- **Apollo** — list source
- **Instantly** — sending
- **Notion** — logging refinements quarter over quarter

---

## Pitfalls I learned the hard way

- AI personalization without web search is worse than no personalization. It hallucinates "recent news" that doesn't exist.
- Don't trust the AI to pick the ICP — give it last week's data and let it refine, not invent.
- 50 contacts is the right batch size. 100 dilutes quality.

---

## What I want to optimize next

- Move Step 3 fully to Claude with computer use, so I don't have to copy CSVs around
- Build a Notion dashboard that feeds directly into the Step 1 prompt
- A/B test opener style: question vs. observation vs. compliment
