// GET  /api/decks/:name — fetch single deck (content + sha)
// PUT  /api/decks/:name — save (create or update) a deck
import { checkAuth, json, missingEnv, ghGet, ghPut, decodeContent, encodeContent } from '../_lib.js';

export default async function handler(req, res) {
  if (!checkAuth(req, res)) return;

  const missing = missingEnv();
  if (missing.length) return json(res, 500, { error: 'Service is not configured. Tell Arya.', missing });

  const { name } = req.query;
  if (!name || !/^[\w\-\.]+\.md$/.test(name)) {
    return json(res, 400, { error: 'Invalid filename. Must match: YYYY-MM-DD-author-slug.md' });
  }

  if (req.method === 'GET') return handleGet(req, res, name);
  if (req.method === 'PUT') return handlePut(req, res, name);
  return json(res, 405, { error: 'method not allowed' });
}

async function handleGet(req, res, name) {
  let r;
  try {
    r = await ghGet(name);
  } catch (e) {
    return json(res, 502, { error: "Couldn't reach GitHub. Try again." });
  }
  if (r.status === 404) return json(res, 404, { error: 'Deck not found.' });
  if (!r.ok) return json(res, 502, { error: `GitHub error ${r.status}` });

  const meta = await r.json();
  return json(res, 200, {
    filename: name,
    sha: meta.sha,
    content: decodeContent(meta.content),
  });
}

async function handlePut(req, res, name) {
  const { content, sha, message } = req.body || {};
  if (!content || !content.trim()) return json(res, 400, { error: 'content is required' });

  const branch = process.env.GITHUB_BRANCH || 'main';
  const commitMessage = message || `Add deck: ${name}`;

  // Check if file exists so we can return 409 when caller didn't supply sha
  if (!sha) {
    let existing;
    try {
      existing = await ghGet(name);
    } catch {
      // network error — proceed optimistically
    }
    if (existing && existing.ok) {
      return json(res, 409, { error: 'File already exists. Supply sha to overwrite, or use a versioned filename.' });
    }
  }

  const body = {
    message: commitMessage,
    content: encodeContent(content),
    branch,
    ...(sha ? { sha } : {}),
  };

  let r;
  try {
    r = await ghPut(name, body);
  } catch (e) {
    return json(res, 502, { error: "Couldn't reach GitHub. Try again." });
  }

  if (r.status === 401 || r.status === 403) {
    return json(res, 502, { error: "GitHub access denied. Tell Arya — the token may need refreshing." });
  }
  if (!r.ok) {
    const txt = await r.text();
    return json(res, 502, { error: `GitHub save failed (${r.status})`, detail: txt.slice(0, 400) });
  }

  const saved = await r.json();
  return json(res, 200, {
    filename: name,
    sha: saved?.content?.sha || null,
    url: saved?.content?.html_url || null,
  });
}
