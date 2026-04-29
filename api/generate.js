import { checkAuth, json, missingEnv, parseFrontmatter, countSlides } from './_lib.js';

const SYSTEM_PROMPT = `You are a workflow documentation assistant for the Elux Space team. Your job is to turn a person's bullet points about how they use AI in their daily work into a clear, scannable HTML presentation in markdown format.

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

Tone: clear, practical, slightly informal. Like a teammate explaining their process at a standup.`;

export default async function handler(req, res) {
  if (!checkAuth(req, res)) return;
  if (req.method !== 'POST') return json(res, 405, { error: 'method not allowed' });

  const missing = missingEnv();
  if (missing.length) return json(res, 500, { error: 'Service is not configured. Tell Arya.', missing });

  const { title, author, role, bullets } = req.body || {};
  if (!bullets || !bullets.trim()) return json(res, 400, { error: 'bullets is required' });
  if (bullets.length > 5000) return json(res, 400, { error: 'bullets too long (max 5000 chars)' });

  const userMessage = [
    title ? `Title: ${title}` : null,
    author ? `Author: ${author}` : null,
    role ? `Role: ${role}` : null,
    `\nWorkflow bullets:\n${bullets}`,
  ]
    .filter(Boolean)
    .join('\n');

  let gcRes;
  try {
    gcRes = await fetch(process.env.GROWTHCIRCLE_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GROWTHCIRCLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.GROWTHCIRCLE_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.4,
        max_tokens: 3000,
      }),
    });
  } catch (e) {
    return json(res, 502, { error: "Couldn't reach the AI service. Try again, or tell Arya if it keeps happening." });
  }

  if (!gcRes.ok) {
    const text = await gcRes.text();
    return json(res, 502, { error: "AI service returned an error.", detail: text.slice(0, 400) });
  }

  let markdown;
  try {
    const data = await gcRes.json();
    markdown = data?.choices?.[0]?.message?.content ?? data?.content ?? data?.text ?? '';
    if (!markdown) throw new Error('empty response');
  } catch (e) {
    return json(res, 502, { error: 'Unexpected response shape from AI service. Tell Arya.' });
  }

  markdown = markdown.trim();

  // Validate
  const { data: fm, content } = parseFrontmatter(markdown);
  const slides = countSlides(content);
  if (!fm.title && !markdown.startsWith('---')) {
    return json(res, 502, { error: 'AI output missing frontmatter', raw: markdown });
  }
  if (slides < 2) {
    return json(res, 502, { error: `AI returned only ${slides} slide(s); expected 5–9`, raw: markdown });
  }

  return json(res, 200, { markdown });
}
