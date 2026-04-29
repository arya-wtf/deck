import { checkAuth, json, missingEnv, ghGet } from './_lib.js';

export default async function handler(req, res) {
  if (!checkAuth(req, res)) return;
  const missing = missingEnv();
  if (missing.length) {
    return json(res, 500, { ok: false, missingEnv: missing });
  }
  // Hit the configured folder to confirm token + repo + branch resolve.
  try {
    const r = await ghGet();
    if (!r.ok) {
      const text = await r.text();
      return json(res, 502, { ok: false, github: { status: r.status, body: text.slice(0, 400) } });
    }
    return json(res, 200, { ok: true });
  } catch (e) {
    return json(res, 502, { ok: false, error: String(e?.message || e) });
  }
}
