// ── State ──────────────────────────────────────────────────────────────────
const state = {
  mode: 'create',        // 'create' | 'library' | 'present'
  markdown: '',          // current deck markdown
  currentFilename: null, // filename being edited/presented
  currentSha: null,      // sha for updates
  slides: [],            // string[] of slide HTML content
  slideIdx: 0,
  decks: [],             // library data
  activeTag: null,
  repoDisplay: '',       // e.g. "elux-space/team-workflows · decks/ · main"
  pendingAction: null,   // action to retry after auth
};

// ── Session storage helpers ────────────────────────────────────────────────
const SS = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
};

function getAuthor() { return SS.get('author') || ''; }
function setAuthor(v) { SS.set('author', v); }
function getPassword() { return SS.get('appPassword') || ''; }
function setPassword(v) { SS.set('appPassword', v); }

// ── API client ─────────────────────────────────────────────────────────────
async function apiFetch(path, opts = {}) {
  const pw = getPassword();
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (pw) headers['x-app-password'] = pw;
  const res = await fetch(path, { ...opts, headers });
  if (res.status === 401) {
    return { status: 401, _unauthorized: true };
  }
  const body = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, ...body };
}

// Wrapper that handles 401 — opens auth prompt then retries action.
async function api(path, opts = {}, retrying = false) {
  const r = await apiFetch(path, opts);
  if (r._unauthorized && !retrying) {
    return new Promise((resolve) => {
      state.pendingAction = async () => {
        const r2 = await api(path, opts, true);
        resolve(r2);
      };
      showAuth();
    });
  }
  return r;
}

// ── Toasts ─────────────────────────────────────────────────────────────────
function toast(msg, type = 'default', durationMs = 4000) {
  const c = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast${type !== 'default' ? ' ' + type : ''}`;
  el.setAttribute('role', 'alert');
  el.innerHTML = `<span class="toast-body">${escapeHtml(msg)}</span><button class="toast-close" aria-label="Dismiss">×</button>`;
  el.querySelector('.toast-close').onclick = () => el.remove();
  c.appendChild(el);
  if (durationMs > 0) setTimeout(() => { if (el.parentNode) el.remove(); }, durationMs);
  return el;
}

// ── Utilities ──────────────────────────────────────────────────────────────
function escapeHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function today() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function slugify(s) {
  return (s || 'untitled')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 40);
}

function makeFilename(author, title, date) {
  const d = date || today();
  const a = slugify(author || 'unknown');
  const t = slugify(title || 'workflow');
  return `${d}-${a}-${t}.md`;
}

// ── Frontmatter helpers (client-side, mirrors _lib.js) ─────────────────────
function parseFrontmatter(md) {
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
      val = val.slice(1, -1).split(',').map(s => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    } else if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    } else if (/^-?\d+$/.test(val)) {
      val = parseInt(val, 10);
    }
    data[key] = val;
  }
  return { data, content: m[2] };
}

function stringifyFrontmatter(data) {
  const lines = ['---'];
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined || v === null) continue;
    lines.push(Array.isArray(v) ? `${k}: [${v.join(', ')}]` : `${k}: ${v}`);
  }
  lines.push('---');
  return lines.join('\n');
}

// Fill {{PLACEHOLDER}} tokens left by the AI with user-provided values.
function fillPlaceholders(md, { title, author, role }) {
  const d = today();
  return md
    .replace(/\{\{TITLE\}\}/g, title || '')
    .replace(/\{\{AUTHOR\}\}/g, author || '')
    .replace(/\{\{ROLE\}\}/g, role || '')
    .replace(/\{\{DATE\}\}/g, d);
}

// Ensure frontmatter has the user's actual values, not placeholders.
function applyMetadata(md, { title, author, role }) {
  md = fillPlaceholders(md, { title, author, role });
  const { data, content } = parseFrontmatter(md);
  data.title  = title  || data.title  || 'Untitled';
  data.author = author || data.author || '';
  data.role   = role   || data.role   || '';
  data.date   = data.date || today();
  data.version = data.version || 1;
  return stringifyFrontmatter(data) + '\n\n' + content;
}

// Split markdown content (not frontmatter) into slides.
function splitSlides(content) {
  return content.split(/\n---\n/).map(s => s.trim()).filter(Boolean);
}

function renderMarkdown(md) {
  const html = marked.parse(md, { gfm: true, breaks: false });
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });
}

// ── Mode switching ─────────────────────────────────────────────────────────
function setMode(m) {
  state.mode = m;
  document.querySelectorAll('.mode').forEach(el => el.classList.remove('active'));
  document.getElementById(`mode-${m}`)?.classList.add('active');
  document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.remove('active'));
  document.getElementById(`btn-${m}`)?.classList.add('active');
  const main = document.getElementById('main');
  main.className = m === 'library' ? 'wide' : '';
  if (m === 'library') loadLibrary();
}

// ── Identity panel ─────────────────────────────────────────────────────────
function showIdentityPanel() {
  document.getElementById('input-author').value = getAuthor();
  document.getElementById('cfg-repo-display').value = state.repoDisplay || 'Loading…';
  document.getElementById('panel-overlay').classList.add('active');
  document.getElementById('input-author').focus();
}
function hideIdentityPanel() {
  document.getElementById('panel-overlay').classList.remove('active');
}

// ── Auth overlay ───────────────────────────────────────────────────────────
function showAuth() {
  document.getElementById('input-password').value = '';
  document.getElementById('auth-error').style.display = 'none';
  document.getElementById('auth-overlay').classList.add('active');
  document.getElementById('input-password').focus();
}
function hideAuth() {
  document.getElementById('auth-overlay').classList.remove('active');
}

async function submitAuth() {
  const pw = document.getElementById('input-password').value;
  if (!pw) return;
  setPassword(pw);
  // Test against /api/config
  const r = await apiFetch('/api/config');
  if (r.status === 401) {
    document.getElementById('auth-error').textContent = 'Wrong password.';
    document.getElementById('auth-error').style.display = 'block';
    setPassword('');
    return;
  }
  hideAuth();
  if (state.pendingAction) {
    const fn = state.pendingAction;
    state.pendingAction = null;
    fn();
  }
}

// ── Load remote config ─────────────────────────────────────────────────────
async function loadConfig() {
  const r = await api('/api/config');
  if (r.ok) {
    const { owner, repo, folder, branch } = r;
    const parts = [`${owner}/${repo}`, folder && `${folder}/`, branch].filter(Boolean);
    state.repoDisplay = parts.join(' · ');
  }
}

// ── Generate ───────────────────────────────────────────────────────────────
async function generate(regenerate = false) {
  const title   = document.getElementById('deck-title').value.trim();
  const author  = document.getElementById('deck-author').value.trim() || getAuthor();
  const role    = document.getElementById('deck-role').value.trim();
  const bullets = document.getElementById('bullets').value.trim();

  if (!bullets) {
    toast('Add some bullet points first.', 'error');
    document.getElementById('bullets').focus();
    return;
  }

  if (!author) {
    showIdentityPanel();
    toast('Add your name first.', 'default');
    return;
  }

  if (author) { setAuthor(author); document.getElementById('deck-author').value = author; }

  const btn = document.getElementById('btn-generate');
  const label = document.getElementById('gen-label');
  btn.disabled = true;
  label.innerHTML = '<span class="spinner"></span> Generating…';

  const r = await api('/api/generate', {
    method: 'POST',
    body: JSON.stringify({ title, author, role, bullets }),
  });

  btn.disabled = false;
  label.textContent = 'Generate deck';

  if (!r.ok) {
    toast(r.error || 'Generation failed.', 'error', 0);
    if (r.raw) showPreview(r.raw, { title, author, role }, true /* rawMode */);
    return;
  }

  const finalMd = applyMetadata(r.markdown, { title, author, role });
  showPreview(finalMd, { title, author, role });

  if (!regenerate) {
    document.getElementById('input-phase').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

// ── Preview area ───────────────────────────────────────────────────────────
function showPreview(md, meta = {}, rawMode = false) {
  state.markdown = md;
  state.currentFilename = null;
  state.currentSha = null;

  const area = document.getElementById('preview-area');
  const editor = document.getElementById('markdown-editor');
  editor.value = md;
  area.classList.add('visible');
  area.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (!rawMode) renderSlideThumbs(md);
}

function renderSlideThumbs(md) {
  const { content } = parseFrontmatter(md);
  const raw = splitSlides(content);
  const container = document.getElementById('slide-thumbs');
  container.innerHTML = '';
  raw.forEach((s, i) => {
    const div = document.createElement('div');
    div.className = 'slide-thumb';
    div.setAttribute('tabindex', '0');
    div.setAttribute('aria-label', `Slide ${i + 1}`);
    div.innerHTML = renderMarkdown(s);
    div.addEventListener('click', () => presentDeck(md));
    div.addEventListener('keydown', e => { if (e.key === 'Enter') presentDeck(md); });
    container.appendChild(div);
  });
}

// ── Save to GitHub ─────────────────────────────────────────────────────────
async function saveDeck(forceFilename = null) {
  const md = document.getElementById('markdown-editor').value;
  if (!md.trim()) { toast('Nothing to save.', 'error'); return; }

  const { data } = parseFrontmatter(md);
  const filename = forceFilename || state.currentFilename || makeFilename(data.author, data.title, data.date);

  const btn = document.getElementById('btn-save');
  btn.disabled = true;
  btn.textContent = 'Saving…';

  const body = { content: md, message: `${state.currentSha ? 'Update' : 'Add'} deck: ${data.title || filename} by ${data.author || ''}` };
  if (state.currentSha) body.sha = state.currentSha;

  const r = await api(`/api/decks/${encodeURIComponent(filename)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });

  btn.disabled = false;
  btn.textContent = 'Save to GitHub';

  if (r.status === 409) {
    // File exists — offer to version-bump or overwrite
    const newName = bumpVersion(filename);
    if (confirm(`"${filename}" already exists.\n\nSave as "${newName}" instead?`)) {
      return saveDeck(newName);
    }
    return;
  }

  if (!r.ok) {
    toast(r.error || 'Save failed.', 'error', 0);
    return;
  }

  state.currentFilename = filename;
  state.currentSha = r.sha || null;
  toast(`Saved: ${filename}`, 'success');
}

function bumpVersion(filename) {
  const m = filename.match(/^(.*?)(-v(\d+))?\.md$/);
  if (!m) return filename;
  const base = m[1];
  const n = m[3] ? parseInt(m[3], 10) + 1 : 2;
  return `${base}-v${n}.md`;
}

// ── Library ────────────────────────────────────────────────────────────────
async function loadLibrary() {
  const list = document.getElementById('deck-list');
  list.innerHTML = '<div class="skel-row skeleton"></div><div class="skel-row skeleton"></div><div class="skel-row skeleton"></div>';
  document.getElementById('tag-filter').innerHTML = '';

  const r = await api('/api/decks');

  if (!r.ok) {
    list.innerHTML = `<div class="empty-state"><p>${escapeHtml(r.error || 'Failed to load.')}</p></div>`;
    return;
  }

  state.decks = r.decks || [];
  renderLibrary();
}

function renderLibrary() {
  const list = document.getElementById('deck-list');
  const tagFilter = document.getElementById('tag-filter');

  // Collect all tags
  const allTags = [...new Set(state.decks.flatMap(d => d.tags))].sort();
  tagFilter.innerHTML = '';
  if (allTags.length) {
    const all = document.createElement('button');
    all.className = `chip${state.activeTag === null ? ' active' : ''}`;
    all.textContent = 'All';
    all.onclick = () => { state.activeTag = null; renderLibrary(); };
    tagFilter.appendChild(all);

    allTags.forEach(tag => {
      const btn = document.createElement('button');
      btn.className = `chip${state.activeTag === tag ? ' active' : ''}`;
      btn.textContent = tag;
      btn.onclick = () => { state.activeTag = state.activeTag === tag ? null : tag; renderLibrary(); };
      tagFilter.appendChild(btn);
    });
  }

  const filtered = state.activeTag
    ? state.decks.filter(d => d.tags.includes(state.activeTag))
    : state.decks;

  list.innerHTML = '';

  if (!filtered.length) {
    list.innerHTML = `<div class="empty-state"><p>No workflows yet.</p><button class="btn btn-primary" id="empty-create">+ Create</button></div>`;
    document.getElementById('empty-create')?.addEventListener('click', () => setMode('create'));
    return;
  }

  filtered.forEach(deck => {
    const row = document.createElement('div');
    row.className = 'deck-row';
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.setAttribute('aria-label', `${deck.title} by ${deck.author}`);
    row.innerHTML = `
      <div class="deck-row-main">
        <div class="deck-row-title">${escapeHtml(deck.title)}</div>
        <div class="deck-row-meta">${escapeHtml(deck.author)}${deck.role ? ' · ' + escapeHtml(deck.role) : ''} · ${escapeHtml(deck.date)}</div>
        ${deck.tags.length ? `<div class="deck-row-tags">${deck.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
      </div>
      <span class="deck-row-arrow" aria-hidden="true">›</span>`;

    const open = () => openDeck(deck);
    row.addEventListener('click', open);
    row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    list.appendChild(row);
  });
}

async function openDeck(deck) {
  const t = toast('Loading deck…', 'default', 0);
  const r = await api(`/api/decks/${encodeURIComponent(deck.filename)}`);
  t.remove();
  if (!r.ok) { toast(r.error || 'Failed to load deck.', 'error'); return; }
  state.currentFilename = deck.filename;
  state.currentSha = r.sha || null;
  presentDeck(r.content);
}

// ── Present mode ───────────────────────────────────────────────────────────
function presentDeck(md) {
  const { content } = parseFrontmatter(md);
  state.slides = splitSlides(content);
  state.slideIdx = 0;
  state.markdown = md;

  document.getElementById('present-overlay').classList.add('active');
  document.body.style.overflow = 'hidden';
  renderSlide();
}

function renderSlide() {
  const { slides, slideIdx } = state;
  const total = slides.length;

  document.getElementById('slide-content').innerHTML = renderMarkdown(slides[slideIdx] || '');
  document.getElementById('slide-counter').textContent = `${slideIdx + 1} / ${total}`;
  const pct = total > 1 ? ((slideIdx + 1) / total) * 100 : 100;
  document.getElementById('slide-progress').style.width = `${pct}%`;
}

function nextSlide() {
  if (state.slideIdx < state.slides.length - 1) { state.slideIdx++; renderSlide(); }
}
function prevSlide() {
  if (state.slideIdx > 0) { state.slideIdx--; renderSlide(); }
}

function exitPresent() {
  document.getElementById('present-overlay').classList.remove('active');
  document.body.style.overflow = '';
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

// ── Edit deck (from Present mode) ──────────────────────────────────────────
function editCurrentDeck() {
  exitPresent();
  setMode('create');
  document.getElementById('preview-area').classList.add('visible');
  document.getElementById('markdown-editor').value = state.markdown;
  renderSlideThumbs(state.markdown);

  // Populate input fields from frontmatter
  const { data } = parseFrontmatter(state.markdown);
  if (data.title)  document.getElementById('deck-title').value  = data.title;
  if (data.author) { document.getElementById('deck-author').value = data.author; setAuthor(data.author); }
  if (data.role)   document.getElementById('deck-role').value   = data.role;

  // Scroll to editor
  document.getElementById('preview-area').scrollIntoView({ behavior: 'smooth' });
}

// ── Keyboard navigation ────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (!document.getElementById('present-overlay').classList.contains('active')) return;
  if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); nextSlide(); }
  if (e.key === 'ArrowLeft')  { e.preventDefault(); prevSlide(); }
  if (e.key === 'Escape')     exitPresent();
  if (e.key === 'f' || e.key === 'F') toggleFullscreen();
  if (e.key === 'e' || e.key === 'E') editCurrentDeck();
});

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.getElementById('present-overlay').requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}

// ── Character counter ──────────────────────────────────────────────────────
document.getElementById('bullets').addEventListener('input', function () {
  const len = this.value.length;
  const el = document.getElementById('char-count');
  el.textContent = `${len} / 5000`;
  el.className = `char-count${len >= 3000 ? ' warn' : ''}`;
});

// ── Live markdown preview sync ─────────────────────────────────────────────
document.getElementById('markdown-editor').addEventListener('input', function () {
  state.markdown = this.value;
  renderSlideThumbs(this.value);
});

// ── Wire up controls ───────────────────────────────────────────────────────
document.getElementById('btn-create').addEventListener('click', () => setMode('create'));
document.getElementById('btn-library').addEventListener('click', () => setMode('library'));
document.getElementById('btn-create-from-lib').addEventListener('click', () => setMode('create'));

document.getElementById('btn-generate').addEventListener('click', () => generate());
document.getElementById('btn-regenerate').addEventListener('click', () => generate(true));
document.getElementById('btn-discard').addEventListener('click', () => {
  document.getElementById('preview-area').classList.remove('visible');
  document.getElementById('slide-thumbs').innerHTML = '';
  document.getElementById('markdown-editor').value = '';
  state.markdown = '';
  state.currentFilename = null;
  state.currentSha = null;
});
document.getElementById('btn-save').addEventListener('click', () => saveDeck());
document.getElementById('btn-present-preview').addEventListener('click', () => {
  if (state.markdown) presentDeck(state.markdown);
});

document.getElementById('btn-identity').addEventListener('click', showIdentityPanel);
document.getElementById('btn-panel-cancel').addEventListener('click', hideIdentityPanel);
document.getElementById('btn-panel-save').addEventListener('click', () => {
  const name = document.getElementById('input-author').value.trim();
  if (name) {
    setAuthor(name);
    document.getElementById('deck-author').value = name;
  }
  hideIdentityPanel();
});
document.getElementById('panel-overlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) hideIdentityPanel();
});

document.getElementById('btn-auth-submit').addEventListener('click', submitAuth);
document.getElementById('input-password').addEventListener('keydown', e => {
  if (e.key === 'Enter') submitAuth();
});
document.getElementById('auth-overlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) { hideAuth(); }
});

document.getElementById('btn-exit-present').addEventListener('click', exitPresent);
document.getElementById('btn-fullscreen').addEventListener('click', toggleFullscreen);
document.getElementById('btn-edit-deck').addEventListener('click', editCurrentDeck);

document.getElementById('tap-left').addEventListener('click', prevSlide);
document.getElementById('tap-right').addEventListener('click', nextSlide);

// Swipe support for Present mode
let touchStartX = 0;
document.getElementById('slide-area').addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
document.getElementById('slide-area').addEventListener('touchend', e => {
  const dx = touchStartX - e.changedTouches[0].clientX;
  if (Math.abs(dx) > 40) { dx > 0 ? nextSlide() : prevSlide(); }
});

// ── Init ───────────────────────────────────────────────────────────────────
async function init() {
  const savedAuthor = getAuthor();
  if (savedAuthor) document.getElementById('deck-author').value = savedAuthor;

  await loadConfig();
  if (state.repoDisplay) {
    document.getElementById('cfg-repo-display').value = state.repoDisplay;
  }
}

init();
