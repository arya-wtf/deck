// Shared helpers for serverless functions. Underscore prefix prevents Vercel
// from treating this file as a route.

export const REQUIRED_ENV = [
  'GROWTHCIRCLE_ENDPOINT',
  'GROWTHCIRCLE_API_KEY',
  'GROWTHCIRCLE_MODEL',
  'GITHUB_TOKEN',
  'GITHUB_OWNER',
  'GITHUB_REPO',
  'GITHUB_BRANCH',
];

export function missingEnv() {
  return REQUIRED_ENV.filter((k) => !process.env[k] || process.env[k].trim() === '');
}

export function checkAuth(req, res) {
  const expected = process.env.APP_PASSWORD;
  if (!expected) return true;
  const got = req.headers['x-app-password'];
  if (got === expected) return true;
  res.status(401).json({ error: 'unauthorized' });
  return false;
}

export function json(res, status, body) {
  res.status(status).setHeader('content-type', 'application/json');
  res.send(JSON.stringify(body));
}

// Strict frontmatter parser: assumes the document begins with --- on its own
// line. Returns { data, content }. Tolerates inline arrays and bare scalars.
export function parseFrontmatter(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, content: md };
  const data = {};
  for (const raw of m[1].split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if (val.startsWith('[') && val.endsWith(']')) {
      val = val
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean);
    } else if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    } else if (/^-?\d+$/.test(val)) {
      val = parseInt(val, 10);
    }
    data[key] = val;
  }
  return { data, content: m[2] };
}

export function stringifyFrontmatter(data) {
  const lines = ['---'];
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v)) lines.push(`${k}: [${v.join(', ')}]`);
    else lines.push(`${k}: ${v}`);
  }
  lines.push('---');
  return lines.join('\n');
}

// Count slides separated by `---` on their own line. Excludes the frontmatter
// fence by working on `content` only.
export function countSlides(content) {
  if (!content || !content.trim()) return 0;
  return content
    .split(/\r?\n---\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean).length;
}

const GH_API = 'https://api.github.com';

export async function ghHeaders() {
  return {
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'workflow-deck',
  };
}

export function ghContentsPath(filename) {
  const owner = encodeURIComponent(process.env.GITHUB_OWNER);
  const repo = encodeURIComponent(process.env.GITHUB_REPO);
  const folder = (process.env.GITHUB_FOLDER || '').replace(/^\/+|\/+$/g, '');
  const path = filename
    ? folder
      ? `${folder}/${filename}`
      : filename
    : folder;
  return `${GH_API}/repos/${owner}/${repo}/contents/${path}`;
}

export async function ghGet(filename) {
  const headers = await ghHeaders();
  const branch = encodeURIComponent(process.env.GITHUB_BRANCH || 'main');
  const url = `${ghContentsPath(filename)}?ref=${branch}`;
  return fetch(url, { headers });
}

export async function ghPut(filename, body) {
  const headers = { ...(await ghHeaders()), 'content-type': 'application/json' };
  return fetch(ghContentsPath(filename), {
    method: 'PUT',
    headers,
    body: JSON.stringify(body),
  });
}

// Decode GitHub Contents API base64 (which uses standard base64 with newlines).
export function decodeContent(b64) {
  return Buffer.from(b64, 'base64').toString('utf-8');
}

export function encodeContent(str) {
  return Buffer.from(str, 'utf-8').toString('base64');
}
