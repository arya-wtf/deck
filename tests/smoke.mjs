// Smoke test — checks pure functions without network calls.
// Run: node tests/smoke.mjs

import { parseFrontmatter, stringifyFrontmatter, countSlides, encodeContent, decodeContent } from '../api/_lib.js';

let passed = 0; let failed = 0;

function assert(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) { console.log(`  ✓ ${label}`); passed++; }
  else    { console.error(`  ✗ ${label}\n    expected: ${JSON.stringify(expected)}\n    got:      ${JSON.stringify(actual)}`); failed++; }
}

// ── parseFrontmatter ────────────────────────────────────────────────────────
console.log('\n[parseFrontmatter]');
{
  const md = `---\ntitle: How I Work\nauthor: Dewi\nrole: Marketing\ndate: 2026-04-29\ntags: [ai, outreach]\ntools: [Claude, Apollo]\nversion: 1\n---\n\n# How I Work\n\n> A one-liner\n\n---\n\n## The Problem\n\nBullets here.`;
  const { data, content } = parseFrontmatter(md);
  assert('title',   data.title,   'How I Work');
  assert('author',  data.author,  'Dewi');
  assert('tags',    data.tags,    ['ai', 'outreach']);
  assert('tools',   data.tools,   ['Claude', 'Apollo']);
  assert('version', data.version, 1);
  assert('content starts with #', content.trim().startsWith('#'), true);
}

{
  const md = `no frontmatter here`;
  const { data, content } = parseFrontmatter(md);
  assert('no frontmatter — data is empty', Object.keys(data).length === 0, true);
  assert('no frontmatter — content preserved', content, md);
}

// ── stringifyFrontmatter ────────────────────────────────────────────────────
console.log('\n[stringifyFrontmatter]');
{
  const fm = stringifyFrontmatter({ title: 'Test', tags: ['a', 'b'], version: 2 });
  assert('has ---', fm.startsWith('---') && fm.endsWith('---'), true);
  assert('has title', fm.includes('title: Test'), true);
  assert('has tags array', fm.includes('tags: [a, b]'), true);
}

// ── countSlides ─────────────────────────────────────────────────────────────
console.log('\n[countSlides]');
{
  const content = `# Title\n\n> Summary\n\n---\n\n## Slide Two\n\nBody.\n\n---\n\n## Slide Three\n\nBody.`;
  assert('3 slides', countSlides(content), 3);
  assert('empty content', countSlides(''), 0);
  assert('single slide', countSlides('# Only one'), 1);
}

// ── base64 round-trip ────────────────────────────────────────────────────────
console.log('\n[encode/decode]');
{
  const original = '---\ntitle: Test\n---\n\n# Hello\n\n> World\n\n---\n\n## Next\n\nDone.';
  const encoded = encodeContent(original);
  const decoded = decodeContent(encoded);
  assert('round-trip', decoded, original);
}

// ── filename slug safety (client logic inline) ────────────────────────────────
console.log('\n[slugify]');
{
  function slugify(s) {
    return (s || 'untitled').toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 40);
  }
  function makeFilename(author, title, date) {
    const d = date || '2026-04-29';
    return `${d}-${slugify(author || 'unknown')}-${slugify(title || 'workflow')}.md`;
  }
  assert('simple slug', makeFilename('Dewi', 'Lead Sourcing', '2026-04-29'), '2026-04-29-dewi-lead-sourcing.md');
  assert('special chars stripped', makeFilename('Arya!', 'Workflow #1', '2026-04-29'), '2026-04-29-arya-workflow-1.md');
}

// ── filename validation regex (mirrors server) ────────────────────────────────
console.log('\n[filename validation]');
{
  const re = /^[\w\-\.]+\.md$/;
  assert('valid filename', re.test('2026-04-29-dewi-leads.md'), true);
  assert('path traversal rejected', re.test('../evil.md'), false);
  assert('bare name ok', re.test('test.md'), true);
}

// ── Summary ──────────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(40)}`);
console.log(`Result: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
