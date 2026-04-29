// GET /api/decks — list all decks with resolved frontmatter
import { checkAuth, json, missingEnv, ghGet, decodeContent, parseFrontmatter } from './_lib.js';

export default async function handler(req, res) {
  if (!checkAuth(req, res)) return;
  if (req.method !== 'GET') return json(res, 405, { error: 'method not allowed' });

  const missing = missingEnv();
  if (missing.length) return json(res, 500, { error: 'Service is not configured. Tell Arya.', missing });

  let listRes;
  try {
    listRes = await ghGet();
  } catch (e) {
    return json(res, 502, { error: "Couldn't reach GitHub. Try again." });
  }

  if (listRes.status === 404) return json(res, 200, { decks: [] });
  if (!listRes.ok) {
    const txt = await listRes.text();
    if (listRes.status === 401 || listRes.status === 403) {
      return json(res, 502, { error: "GitHub access denied. Tell Arya — the token may need refreshing." });
    }
    return json(res, 502, { error: `GitHub error ${listRes.status}`, detail: txt.slice(0, 400) });
  }

  let files;
  try {
    files = await listRes.json();
  } catch {
    return json(res, 502, { error: 'Unexpected response from GitHub.' });
  }

  if (!Array.isArray(files)) return json(res, 200, { decks: [] });

  const mdFiles = files.filter((f) => f.type === 'file' && f.name.endsWith('.md'));

  const decks = await Promise.all(
    mdFiles.map(async (f) => {
      try {
        const r = await ghGet(f.name);
        if (!r.ok) return null;
        const meta = await r.json();
        const content = decodeContent(meta.content);
        const { data } = parseFrontmatter(content);
        return {
          filename: f.name,
          sha: meta.sha,
          title: data.title || f.name,
          author: data.author || '',
          role: data.role || '',
          date: data.date || '',
          tags: Array.isArray(data.tags) ? data.tags : [],
          tools: Array.isArray(data.tools) ? data.tools : [],
          version: data.version || 1,
        };
      } catch {
        return null;
      }
    })
  );

  const sorted = decks
    .filter(Boolean)
    .sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));

  // Cache 30s in browser, 15s for shared/CDN
  res.setHeader('Cache-Control', 'private, max-age=30');
  return json(res, 200, { decks: sorted });
}
