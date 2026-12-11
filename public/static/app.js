/* ============================================================
   Rahma Academy - Plateforme de gestion scolaire
   SPA Frontend (vanilla JS + Tailwind CDN)
   ============================================================ */

// F62 : structure pédagogique (cycles / niveaux) fournie par l'établissement (BRAND.scheme) — repli : système tunisien
const DEFAULT_SCHEME = {
  preset: 'tunisie',
  cycles: [{ key: 'primaire', label: 'Primaire', label_ar: 'المرحلة الابتدائية' }, { key: 'base', label: 'Base (Collège)', label_ar: 'المرحلة الأساسية (الإعدادية)' }, { key: 'secondaire', label: 'Secondaire (Lycée)', label_ar: 'المرحلة الثانوية' }],
  levels: [
    ['1AP','1ère année primaire','السنة الأولى ابتدائي','primaire'],['2AP','2ème année primaire','السنة الثانية ابتدائي','primaire'],['3AP','3ème année primaire','السنة الثالثة ابتدائي','primaire'],
    ['4AP','4ème année primaire','السنة الرابعة ابتدائي','primaire'],['5AP','5ème année primaire','السنة الخامسة ابتدائي','primaire'],['6AP','6ème année primaire','السنة السادسة ابتدائي','primaire'],
    ['7AB','7ème année de base','السنة السابعة أساسي','base'],['8AB','8ème année de base','السنة الثامنة أساسي','base'],['9AB','9ème année de base','السنة التاسعة أساسي','base'],
    ['1AS','1ère année secondaire','السنة الأولى ثانوي','secondaire'],['2AS','2ème année secondaire','السنة الثانية ثانوي','secondaire'],['3AS','3ème année secondaire','السنة الثالثة ثانوي','secondaire'],['4AS','4ème année secondaire','السنة الرابعة ثانوي','secondaire']
  ].map(([code, label, label_ar, cycle]) => ({ code, label, label_ar, cycle }))
};
// Tables globales (mutables) consommées par toutes les vues : LEVELS, LEVEL_LABELS, CYCLE_LABELS, ALL_LEVELS (+ AR)
const LEVELS = {}, LEVEL_LABELS = {}, CYCLE_LABELS = {}, ALL_LEVELS = [], AR_LEVEL_LABELS = {}, AR_CYCLE_LABELS = {};
let SCHEME = DEFAULT_SCHEME;
function applyScheme(sch) {
  SCHEME = (sch && Array.isArray(sch.cycles) && sch.cycles.length && Array.isArray(sch.levels) && sch.levels.length) ? sch : DEFAULT_SCHEME;
  for (const o of [LEVELS, LEVEL_LABELS, CYCLE_LABELS, AR_LEVEL_LABELS, AR_CYCLE_LABELS]) for (const k of Object.keys(o)) delete o[k];
  ALL_LEVELS.length = 0;
  for (const c of SCHEME.cycles) { LEVELS[c.key] = []; CYCLE_LABELS[c.key] = c.label; AR_CYCLE_LABELS[c.key] = c.label_ar || c.label; }
  for (const l of SCHEME.levels) { (LEVELS[l.cycle] = LEVELS[l.cycle] || []).push(l.code); LEVEL_LABELS[l.code] = l.label; AR_LEVEL_LABELS[l.code] = l.label_ar || l.label; ALL_LEVELS.push(l.code); }
  // Libellés historiques conservés pour les données saisies avec l'ancien schéma
  for (const l of DEFAULT_SCHEME.levels) { if (!LEVEL_LABELS[l.code]) { LEVEL_LABELS[l.code] = l.label; AR_LEVEL_LABELS[l.code] = l.label_ar; } }
  for (const c of DEFAULT_SCHEME.cycles) { if (!CYCLE_LABELS[c.key]) { CYCLE_LABELS[c.key] = c.label; AR_CYCLE_LABELS[c.key] = c.label_ar; } }
}
applyScheme((window.__BRAND__ || {}).scheme);
const CYCLE_KEYS = () => SCHEME.cycles.map(c => c.key);
const FIRST_CYCLE = () => SCHEME.cycles[0]?.key || 'primaire';
// Options <select> des cycles (FR) ; cycles multiples séparés par des virgules pour les enseignants
function cycleOptions(selected) { return SCHEME.cycles.map(c => `<option value="${c.key}" ${selected === c.key ? 'selected' : ''}>${esc(c.label)}</option>`).join(''); }
function cycleComboOptions(selected) {
  const keys = CYCLE_KEYS(); const combos = [];
  for (let i = 0; i < keys.length; i++) for (let j = i; j < keys.length; j++) combos.push(keys.slice(i, j + 1).join(','));
  return combos.map(c => `<option value="${c}" ${selected === c ? 'selected' : ''}>${c.split(',').map(k => CYCLE_LABELS[k] || k).join(' + ')}</option>`).join('');
}

// ---------------- State ----------------
const App = {
  user: null,
  // L2 : la session vit dans un cookie HttpOnly — aucun jeton n'est stocké côté client.
  token: null,
  route: 'dashboard',
  cache: {},
  year: null,          // année scolaire consultée
  currentYear: null,   // année scolaire courante (écriture)
  years: []
};
// ============ F62 : identité de l'établissement (marque blanche) ============
// Injectée par le serveur dans window.__BRAND__ (page principale) ; rechargeable via GET /api/brand.
const BRAND_FALLBACK = { name: 'Rahma Academy', short_name: 'Rahma Academy', tagline: 'Plateforme de gestion scolaire', logo_url: '/static/logo-rahma.png', color_primary: '#1d4ed8', color_accent: '#f59e0b', color_dark: '#000612', currency: 'DT', currency_ar: 'دينار تونسي', address: '', phone: '', email: '', social: {}, landing: {}, modules: {}, registration_fee: 40 };
let BRAND = Object.assign({}, BRAND_FALLBACK, window.__BRAND__ || {});
function brandName() { return BRAND.name || BRAND_FALLBACK.name; }
function brandLogo() { return BRAND.logo_url || BRAND_FALLBACK.logo_url; }
function brandLogoAbs() { const l = brandLogo(); return /^https?:/.test(l) ? l : location.origin + l; }
function brandCurrency() { return BRAND.currency || 'DT'; }
function fmtMoney(v, dec) { const n = Number(v) || 0; return `${dec !== undefined ? n.toFixed(dec) : n} ${brandCurrency()}`; }
// Nom en deux parties pour l'affichage « Rahma <accent>Academy</accent> » (dernier mot coloré)
function brandNameHtml() { const w = brandName().trim().split(/\s+/); if (w.length < 2) return `<span>${esc(brandName())}</span>`; const last = w.pop(); return `${esc(w.join(' '))} <span style="color:var(--brand-accent,#fbbf24)">${esc(last)}</span>`; }
function brandContactLine() { return [BRAND.address, BRAND.phone, BRAND.email].filter(Boolean).join(' · '); }
function applyBrandTheme() {
  const r = document.documentElement.style;
  // F67 : palette nommée (choix personnel > palette de l'établissement > couleurs libres)
  let pal = null;
  try { const k = (typeof paletteCurrent === 'function') ? paletteCurrent() : null; pal = k && typeof paletteGet === 'function' ? paletteGet(k) : null; } catch {}
  const primary = pal ? pal.primary : (BRAND.color_primary || BRAND_FALLBACK.color_primary);
  const accent = pal ? pal.accent : (BRAND.color_accent || BRAND_FALLBACK.color_accent);
  const dark = pal ? pal.dark : (BRAND.color_dark || BRAND_FALLBACK.color_dark);
  r.setProperty('--brand-primary', primary);
  r.setProperty('--brand-accent', accent);
  r.setProperty('--brand-dark', dark);
  r.setProperty('--rz-primary', primary);
  r.setProperty('--rz-royal', primary);
  // F87 : `current()` renvoie 'brand' quand l'établissement a saisi ses propres
  // couleurs (color_palette vide) — on ne doit alors poser AUCUN thème nommé,
  // sinon la feuille theme-almourabi.css repeindrait sa charte.
  const key = (typeof paletteCurrent === 'function') ? paletteCurrent() : 'brand';
  document.documentElement.setAttribute('data-palette', (key === 'brand' ? 'brand' : key) || 'almourabi');
  document.title = `${brandName()} - ${BRAND.tagline || ''}`.replace(/ - $/, '');
  const ic = document.querySelector('link[rel="icon"]'); if (ic && (BRAND.favicon_url || BRAND.logo_url)) ic.href = BRAND.favicon_url || BRAND.logo_url;
  const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = document.documentElement.classList.contains('dark') ? '#0b1220' : dark;
}
async function reloadBrand() { try { BRAND = Object.assign({}, BRAND_FALLBACK, (await api.get('/brand')).data); applyBrandTheme(); applyScheme(BRAND.scheme); _wmLogoImg = null; } catch {} }

const isReadOnlyYear = () => App.year && App.currentYear && App.year !== App.currentYear;
async function loadSchoolYears() {
  try {
    const r = (await api.get('/school-years')).data;
    App.years = r.items || []; App.currentYear = r.current || null;
    if (!App.year || !App.years.some(y => y.label === App.year)) App.year = App.currentYear;
  } catch { App.years = []; }
}
function setSchoolYear(label) { App.year = label; render(); }

// ---------------- API ----------------
// F63 : établissement courant (multi-établissements). Priorité : /e/<slug> dans l'URL → mémoire de l'appareil → marque injectée par le serveur → défaut.
const TENANT = (() => {
  const m = location.pathname.match(/^\/e\/([a-z0-9-]{2,31})/);
  const fromUrl = m ? m[1] : null;
  const saved = localStorage.getItem('edu_tenant');
  const slug = fromUrl || saved || (window.__BRAND__ && window.__BRAND__.tenant_slug) || 'rahma';
  if (fromUrl && fromUrl !== saved) { localStorage.setItem('edu_tenant', fromUrl); }
  document.cookie = `tenant=${slug}; path=/; max-age=31536000; SameSite=Lax`;
  return { slug };
})();
function tenantSlug() { return TENANT.slug; }
// Les appels fetch() directs vers /api (filigrane, stats publiques…) portent aussi l'établissement
(() => { const of = window.fetch.bind(window); window.fetch = (input, init = {}) => { try { const u = typeof input === 'string' ? input : input.url; if (/^\/api\//.test(u) || new URL(u, location.origin).pathname.startsWith('/api/')) { init.headers = Object.assign({}, init.headers || {}, { 'X-Tenant': TENANT.slug }); } } catch {} return of(input, init); }; })();
// Changer d'établissement : efface la session (un jeton n'est valable que pour son établissement) et recharge
function switchTenant(slug) { if (!slug) return; if (slug === TENANT.slug) { closeModal(); return; } localStorage.setItem('edu_tenant', slug); document.cookie = `tenant=${slug}; path=/; max-age=31536000; SameSite=Lax`; api.post('/auth/logout').catch(() => {}).finally(() => { location.href = '/'; }); }
// L2 : cookies de session inclus + double-submit CSRF (cookie lisible `rahma_csrf` -> en-tête X-CSRF-Token)
function csrfToken() { const m = (document.cookie || '').match(/(?:^|;\s*)rahma_csrf=([^;]+)/); return m ? decodeURIComponent(m[1]) : ''; }
const api = axios.create({ baseURL: '/api', withCredentials: true });
api.interceptors.request.use(cfg => {
  cfg.headers['X-Tenant'] = TENANT.slug;
  const cs = csrfToken();
  if (cs && ['post', 'put', 'patch', 'delete'].includes(String(cfg.method || '').toLowerCase())) cfg.headers['X-CSRF-Token'] = cs;
  if (App.year && App.year !== App.currentYear) cfg.headers['X-School-Year'] = App.year;
  return cfg;
});
api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 423) toast('<i class="fas fa-lock mr-1"></i> ' + esc(err.response.data?.error || 'Année clôturée : lecture seule'), 'warning');
  return Promise.reject(err);
});
api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401 && App.user) { logout(); }
  return Promise.reject(err);
});

const db = {
  list: (table, qs='select=*') => api.get(`/db/${table}?${qs}`).then(r => r.data),
  create: (table, data) => api.post(`/db/${table}`, data).then(r => r.data),
  update: (table, id, data) => api.put(`/db/${table}/${id}`, data).then(r => r.data),
  remove: (table, id) => api.delete(`/db/${table}/${id}`).then(r => r.data)
};

// ---------------- Utils ----------------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtDate = d => d ? dayjs(d).format('DD/MM/YYYY') : '-';
const fmtDT = d => d ? dayjs(d).format('DD/MM/YYYY HH:mm') : '-';
const fullName = s => s ? `${s.first_name} ${s.last_name}` : '';

function toast(msg, type='success') {
  const colors = { success:'bg-green-600', error:'bg-red-600', info:'bg-blue-600', warning:'bg-yellow-600' };
  const el = document.createElement('div');
  el.className = `toast fixed top-4 right-4 z-[100] ${colors[type]} text-white px-4 py-3 rounded-lg shadow-lg text-sm max-w-sm`;
  el.innerHTML = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

function openModal(title, bodyHtml, options={}) {
  closeModal();
  const wrap = document.createElement('div');
  wrap.id = 'modal';
  wrap.className = 'fixed inset-0 z-50 modal-backdrop flex items-start justify-center overflow-y-auto py-8 px-4';
  wrap.innerHTML = `
    <div class="bg-white rounded-xl shadow-2xl w-full ${options.wide ? 'max-w-3xl' : 'max-w-lg'}">
      <header class="flex items-center justify-between px-6 py-4 border-b">
        <h3 class="text-lg font-bold text-gray-800">${title}</h3>
        <button onclick="closeModal()" class="text-gray-400 hover:text-gray-700"><i class="fas fa-times text-xl"></i></button>
      </header>
      <div class="p-6">${bodyHtml}</div>
    </div>`;
  wrap.addEventListener('click', e => { if (e.target === wrap) closeModal(); });
  document.body.appendChild(wrap);
}
function closeModal() { document.getElementById('modal')?.remove(); }

function confirmDelete(msg, onOk, opts = {}) {
  const label = opts.label || 'Supprimer', icon = opts.icon || 'fa-trash', color = opts.color || 'bg-red-600 hover:bg-red-700';
  openModal(`<i class="fas fa-triangle-exclamation ${opts.color ? 'text-amber-500' : 'text-red-500'} mr-2"></i>${opts.title || 'Confirmation'}`, `
    <p class="text-gray-700 mb-6">${msg}</p>
    <div class="flex justify-end gap-3">
      <button onclick="closeModal()" class="px-4 py-2 rounded-lg border text-gray-600 hover:bg-gray-50">Annuler</button>
      <button id="confirm-del-btn" class="px-4 py-2 rounded-lg ${color} text-white"><i class="fas ${icon} mr-1"></i> ${label}</button>
    </div>`);
  const b = document.getElementById('confirm-del-btn'); b.focus();
  b.onclick = async () => { closeModal(); await onOk(); };
}
// F61 : suppression réversible — vocabulaire « corbeille », récupérable 30 jours (Paramètres → Corbeille)
function confirmTrash(what, onOk, extra = '') {
  confirmDelete(`Mettre ${what} dans la <b>corbeille</b> ?<br><span class="text-sm text-slate-500">Rien n'est effacé définitivement : l'élément est récupérable pendant <b>30 jours</b> depuis <i>Paramètres → Corbeille</i>.${extra ? ' ' + extra : ''}</span>`, onOk,
    { label: 'Mettre à la corbeille', icon: 'fa-trash-can-arrow-up', color: 'bg-amber-600 hover:bg-amber-700', title: 'Suppression réversible' });
}
// Toast avec action « Annuler » (restauration immédiate). onUndo : async () => {}
function toastUndo(msg, onUndo, ms = 8000) {
  const el = document.createElement('div');
  el.className = 'toast fixed top-4 right-4 z-[100] bg-slate-800 text-white px-4 py-3 rounded-lg shadow-lg text-sm max-w-sm flex items-center gap-3';
  el.innerHTML = `<span class="flex-1">${msg}</span>`;
  if (onUndo) { const b = document.createElement('button'); b.className = 'font-bold text-amber-300 hover:text-amber-200 underline whitespace-nowrap'; b.textContent = 'Annuler'; b.onclick = async () => { el.remove(); try { await onUndo(); toast('Restauré'); render(); } catch (e) { toast(friendlyError(e), 'error'); } }; el.appendChild(b); }
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
}
// Suppression (soft) d'une ligne avec toast « Annuler » : restauration via la corbeille si admin
async function removeWithUndo(table, id, label) {
  const r = await db.remove(table, id);
  const soft = r?.soft !== false;
  toastUndo(`${label} ${soft ? 'placé(e) dans la corbeille' : 'supprimé(e)'}`, soft && isAdmin() ? () => api.post('/admin/trash/restore', { table, id }) : null);
  return r;
}

function formVal(id) { return document.getElementById(id)?.value?.trim() ?? ''; }

function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result.split(',')[1]);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

async function uploadFile(bucket, file, opts = {}) {
  // Filigrane automatique (images : navigateur ; PDF : serveur). opts.raw = true pour désactiver (photos de profil)
  const original = file; const sha256_original = await sha256File(original);
  if (!opts.raw && !file.watermarked) file = await applyWatermark(file);
  const data = await fileToBase64(file);
  const r = await api.post(`/upload/${bucket}`, { filename: file.name, contentType: file.type, data, client_watermarked: !!file.watermarked, sha256_original });
  if (r.data?.code && !opts.silent) toast(`Document sécurisé · code ${r.data.code}${r.data.watermarked ? ' · filigrane appliqué' : ''}`, 'success');
  return r.data;
}

// ============ FILIGRANE AUTOMATIQUE (logo Rahma + droits d'auteur) ============
// Le serveur filigrane TOUJOURS les PDF (pdf-lib) et enregistre chaque fichier au registre d'authenticité (code + SHA-256).
// Le navigateur filigrane les images (canvas) avant envoi : logo transparent + bandeau copyright + texte diagonal.
const WATERMARK_LOGO_URL = '/static/logo-rahma.png'; // logo par défaut ; F62 : le logo de l'établissement (BRAND.logo_url) est essayé en premier
const WM_OPACITY = 0.13, WM_WIDTH = 0.55;
let _wmLogoImg = null;
async function wmLogo() {
  if (_wmLogoImg) return _wmLogoImg;
  // Chargement via fetch → blob (évite les blocages CORS/canvas « tainted ») ; repli sur le logo local
  for (const src of [...new Set([brandLogo(), WATERMARK_LOGO_URL, 'https://nxtyizeoypolvrfhulpk.supabase.co/storage/v1/object/public/photos/logo-rahma.png'])]) {
    try {
      const blob = await fetch(src, { mode: 'cors' }).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); });
      _wmLogoImg = await new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = URL.createObjectURL(blob); });
      return _wmLogoImg;
    } catch (e) { console.warn('Logo filigrane indisponible :', src, e); }
  }
  return null;
}
function loadScript(src) {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[src="${src}"]`)) return res();
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
}
function wmOwnerLabel() { return (App.user?.name || App.user?.email || brandName()); }
function wmCopyright() { return `© ${new Date().getFullYear()} ${brandName()} — ${wmOwnerLabel()}. Tous droits réservés. Reproduction interdite.`; }
// Filigrane une IMAGE via canvas → retourne un nouveau File (logo + texte diagonal + bandeau copyright)
async function watermarkImage(file) {
  const logo = await wmLogo();
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const W = canvas.width, H = canvas.height;
  if (logo) { const lw = W * WM_WIDTH, lh = logo.naturalHeight * lw / logo.naturalWidth; ctx.globalAlpha = WM_OPACITY; ctx.drawImage(logo, (W - lw) / 2, (H - lh) / 2, lw, lh); ctx.globalAlpha = 1; }
  // Texte diagonal répété
  const diag = `${brandName().toUpperCase()} · ${wmOwnerLabel()}`; const fs = Math.max(14, Math.round(W / 28));
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 6); ctx.font = `bold ${fs}px Arial`; ctx.fillStyle = 'rgba(40,60,110,0.09)'; ctx.textAlign = 'center';
  for (let y = -H; y <= H; y += fs * 6) for (let x = -W; x <= W; x += ctx.measureText(diag).width + fs * 3) ctx.fillText(diag, x, y);
  ctx.restore();
  // Bandeau copyright
  const bh = Math.max(16, Math.round(H * 0.025)); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(0, H - bh, W, bh);
  ctx.font = `${Math.max(9, Math.round(bh * 0.55))}px Arial`; ctx.fillStyle = '#334155'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(wmCopyright(), Math.round(bh * 0.4), H - bh / 2);
  URL.revokeObjectURL(img.src);
  const isJpeg = /jpe?g/i.test(file.type);
  const blob = await new Promise(res => canvas.toBlob(res, isJpeg ? 'image/jpeg' : 'image/png', 0.92));
  const out = new File([blob], file.name, { type: blob.type }); out.watermarked = true; return out;
}
// PDF : le filigrane complet (logo, texte, copyright, code d'authentification) est appliqué par le serveur.
// Le client ne touche plus au PDF (évite double filigrane et PDF protégés) : on renvoie le fichier tel quel.
async function watermarkPdf(file) { return file; }
async function applyWatermark(file) {
  try {
    if ((file.type || '').startsWith('image/')) return await watermarkImage(file);
  } catch (e) { console.warn('Filigrane image impossible', e); }
  return file;
}
async function sha256File(file) { try { const h = await crypto.subtle.digest('SHA-256', await file.arrayBuffer()); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); } catch { return null; } }

function levelOptions(selected) {
  let html = '';
  for (const [cy, lvls] of Object.entries(LEVELS)) {
    html += `<optgroup label="${CYCLE_LABELS[cy]}">`;
    for (const l of lvls) html += `<option value="${l}" ${l===selected?'selected':''}>${esc(LEVEL_LABELS[l] || l)}</option>`;
    html += '</optgroup>';
  }
  return html;
}
function cycleOfLevel(l) { for (const [c, ls] of Object.entries(LEVELS)) if (ls.includes(l)) return c; return FIRST_CYCLE(); }

const inputCls = 'w-full border rounded-lg px-3 py-2 text-sm';
const lblCls = 'block text-xs font-semibold text-gray-600 mb-1';
const btnPrimary = 'px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-sm font-medium';
const btnSecondary = 'px-4 py-2 rounded-lg border text-gray-600 hover:bg-gray-50 text-sm';
// ============ F61 : design system (helpers réutilisables) ============
const btnGhost = 'px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-100 text-sm';
const btnDanger = 'px-4 py-2 rounded-lg bg-rose-600 text-white hover:bg-rose-700 text-sm font-medium';
// Squelettes de chargement (remplacent le spinner global)
function skeletonPage() { return `<div class="animate-pulse space-y-4" aria-busy="true" aria-live="polite"><div class="h-7 w-64 bg-slate-200 rounded"></div><div class="grid grid-cols-2 lg:grid-cols-4 gap-4">${'<div class="h-24 bg-white rounded-xl border border-slate-100"></div>'.repeat(4)}</div><div class="bg-white rounded-xl border border-slate-100 p-4 space-y-3">${'<div class="h-4 bg-slate-100 rounded"></div>'.repeat(6)}</div></div>`; }
function skeletonRows(n = 5, cols = 4) { return Array.from({ length: n }, () => `<tr class="animate-pulse">${Array.from({ length: cols }, () => '<td><div class="h-4 bg-slate-100 rounded"></div></td>').join('')}</tr>`).join(''); }
// État vide standard
function emptyState(icon, title, text = '', actionHtml = '') { return `<div class="text-center py-12 px-4 bg-white rounded-xl border border-dashed border-slate-200"><div class="w-14 h-14 mx-auto rounded-full bg-slate-100 text-slate-400 flex items-center justify-center text-2xl mb-3"><i class="fas ${icon}"></i></div><h3 class="font-bold text-slate-700">${title}</h3>${text ? `<p class="text-sm text-slate-500 mt-1 max-w-md mx-auto">${text}</p>` : ''}${actionHtml ? `<div class="mt-4">${actionHtml}</div>` : ''}</div>`; }
// Message d'erreur lisible (remplace « Erreur serveur 503 »)
function friendlyError(e) {
  const st = e?.response?.status; const msg = e?.response?.data?.error;
  if (msg && !/^(Erreur|Error)$/i.test(msg)) return msg;
  if (st === 503 || st === 502 || st === 504) return 'Le service de données est temporairement indisponible. Vos informations n\'ont pas été perdues : réessayez dans quelques instants.';
  if (st === 401) return 'Votre session a expiré. Reconnectez-vous pour continuer.';
  if (st === 403) return 'Vous n\'avez pas les droits nécessaires pour cette action.';
  if (st === 404) return 'L\'élément demandé est introuvable (il a peut-être été supprimé).';
  if (st === 423) return msg || 'Cette année scolaire est clôturée : lecture seule.';
  if (!st && e?.message === 'Network Error') return 'Connexion impossible. Vérifiez votre réseau puis réessayez.';
  return msg || e?.message || 'Une erreur inattendue est survenue.';
}
// Bouton en cours d'enregistrement : setBusy(btn, true) → spinner + désactivé ; setBusy(btn, false, 'Enregistré ✓')
function setBusy(btn, busy, doneLabel) { if (!btn) return; if (busy) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Enregistrement…'; } else { btn.disabled = false; btn.innerHTML = doneLabel || btn.dataset.label || btn.innerHTML; if (doneLabel && btn.dataset.label) setTimeout(() => { btn.innerHTML = btn.dataset.label; }, 1500); } }
// Recherche globale (Ctrl K) : élèves, enseignants, classes, cours, inscriptions — selon le rôle
let _gsTimer = null;
function openGlobalSearch() {
  if (document.getElementById('gsearch')) return;
  document.body.insertAdjacentHTML('beforeend', `<div id="gsearch" class="fixed inset-0 z-[80] bg-black/40 flex items-start justify-center pt-[10vh] px-4" onclick="if(event.target===this) closeGlobalSearch()" role="dialog" aria-modal="true" aria-label="Recherche globale">
    <div class="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden"><div class="flex items-center gap-3 px-4 border-b"><i class="fas fa-magnifying-glass text-slate-400"></i><input id="gs-input" class="flex-1 h-12 outline-none text-sm" placeholder="Rechercher un élève, un enseignant, une classe, un cours…" autocomplete="off" oninput="globalSearch(this.value)" onkeydown="if(event.key==='Escape') closeGlobalSearch()"><kbd class="text-[10px] border rounded px-1 text-slate-400">Échap</kbd></div>
    <div id="gs-res" class="max-h-[60vh] overflow-y-auto p-2 text-sm"><p class="text-xs text-slate-400 p-3">Tapez au moins 2 caractères.</p></div></div></div>`);
  setTimeout(() => document.getElementById('gs-input')?.focus(), 30);
}
function closeGlobalSearch() { document.getElementById('gsearch')?.remove(); }
function globalSearch(q) {
  clearTimeout(_gsTimer); const res = document.getElementById('gs-res'); q = (q || '').trim(); if (q.length < 2) { res.innerHTML = '<p class="text-xs text-slate-400 p-3">Tapez au moins 2 caractères.</p>'; return; }
  _gsTimer = setTimeout(async () => {
    res.innerHTML = `<p class="text-xs text-slate-400 p-3"><i class="fas fa-spinner fa-spin mr-1"></i>Recherche…</p>`;
    const like = `*${q.replace(/[%*,()]/g, '')}*`; const groups = [];
    const safe = async (fn) => { try { return await fn(); } catch { return []; } };
    const staff = isStaff();
    const [students, teachers, classes, courses, regs] = await Promise.all([
      safe(() => db.list('students', `select=id,first_name,last_name,level,class_name,photo_url&or=(first_name.ilike.${like},last_name.ilike.${like},national_id.ilike.${like})&limit=8`)),
      staff ? safe(() => db.list('teachers', `select=id,first_name,last_name,subject&or=(first_name.ilike.${like},last_name.ilike.${like},subject.ilike.${like})&limit=5`)) : [],
      staff ? safe(() => db.list('classes', `select=id,name,level&name.ilike.${like}&limit=5`)) : [],
      safe(() => db.list('courses', `select=id,title,level&title.ilike.${like}&limit=6`)),
      isAdmin() ? safe(() => db.list('registrations', `select=id,first_name,last_name,status&or=(first_name.ilike.${like},last_name.ilike.${like})&limit=5`)) : []
    ]);
    const row = (icon, title, sub, onclick) => `<button onclick="${onclick}; closeGlobalSearch()" class="w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-50"><span class="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center"><i class="fas ${icon}"></i></span><span class="min-w-0"><b class="block truncate text-slate-800">${title}</b><span class="text-xs text-slate-500">${sub}</span></span></button>`;
    if (students.length) groups.push(['Élèves', students.map(s => row('fa-user-graduate', esc(fullName(s)), esc(LEVEL_LABELS[s.level] || s.level || '') + (s.class_name ? ' · ' + esc(s.class_name) : ''), `App.cache.gradeStudent=${s.id}; App.cache.studentFocus=${s.id}; navigate('students')`))]);
    if (teachers.length) groups.push(['Enseignants', teachers.map(t => row('fa-chalkboard-user', esc(t.first_name + ' ' + t.last_name), esc(t.subject || ''), `navigate('teachers')`))]);
    if (classes.length) groups.push(['Classes', classes.map(c => row('fa-school', esc(c.name), esc(LEVEL_LABELS[c.level] || c.level || ''), `navigate('classes')`))]);
    if (courses.length) groups.push(['Cours', courses.map(c => row('fa-book-open', esc(c.title), esc(LEVEL_LABELS[c.level] || c.level || ''), `navigate('courses')`))]);
    if (regs.length) groups.push(['Inscriptions', regs.map(r => row('fa-file-signature', esc(r.first_name + ' ' + r.last_name), esc(r.status || ''), `navigate('registrations')`))]);
    res.innerHTML = groups.length ? groups.map(([t, items]) => `<p class="text-[10px] uppercase tracking-widest text-slate-400 px-3 pt-2">${t}</p>${items.join('')}`).join('') : emptyState('fa-magnifying-glass', 'Aucun résultat', `Rien ne correspond à « ${esc(q)} ».`);
  }, 250);
}
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && App.user) { e.preventDefault(); openGlobalSearch(); } if (e.key === 'Escape') { closeGlobalSearch(); document.getElementById('user-menu')?.classList.add('hidden'); } });

// ---------------- Auth ----------------
// L2 : la déconnexion révoque la session côté serveur (le cookie ne suffit plus une fois révoqué).
// App.user est vidé AVANT l'appel réseau : sinon un 401 sur /auth/logout relancerait logout() en boucle.
async function logout() {
  App.user = null; App.token = null; App.cache = {};
  localStorage.removeItem('edu_had_session');
  try { await api.post('/auth/logout'); } catch {}
  render();
}

async function tryRestoreSession() {
  try {
    const r = await api.get('/auth/me');
    App.user = r.data.user; App.appEnv = r.data.app_env || 'production';
    localStorage.setItem('edu_had_session', '1');
    await loadSchoolYears();
    return;
  } catch {}
  // Jeton d'accès expiré (7 j) mais cookie de rafraîchissement encore valide (30 j) : renouvellement silencieux.
  // On ne le tente que si cet appareil a déjà ouvert une session (évite un appel inutile aux visiteurs anonymes).
  if (!localStorage.getItem('edu_had_session')) { App.user = null; return; }
  try {
    await api.post('/auth/refresh');
    const r = await api.get('/auth/me');
    App.user = r.data.user; App.appEnv = r.data.app_env || 'production';
    await loadSchoolYears();
  } catch { App.user = null; localStorage.removeItem('edu_had_session'); }
}

function isAdmin() { return App.user?.role === 'admin'; }
// F59 : périmètre enseignant (matières + élèves affectés par l'admin) exposé par /api/auth/me
function teacherScope() { return App.user?.role === 'teacher' ? (App.user.scope || { subject_ids: null, student_ids: null }) : null; }
function scopedSubjects(subjects) { const sc = teacherScope(); if (!sc || sc.subject_ids === null) return subjects; return subjects.filter(s => sc.subject_ids.includes(Number(s.id))); }
function scopeBanner() {
  const sc = teacherScope(); if (!sc) return '';
  const noSubj = sc.subject_ids !== null && !sc.subject_ids.length; const noStud = sc.student_ids !== null && !sc.student_ids.length;
  if (!noSubj && !noStud && sc.subject_ids === null) return `<div class="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2 text-xs mb-3"><i class="fas fa-triangle-exclamation mr-1"></i>Aucune matière n'est encore reliée à votre fiche : demandez à l'administration de définir votre matière (fiche enseignant → Matières).</div>`;
  if (noSubj || noStud) return `<div class="bg-red-50 border border-red-200 text-red-800 rounded-lg px-3 py-2 text-xs mb-3"><i class="fas fa-lock mr-1"></i>${noSubj ? 'Aucune matière affectée' : ''}${noSubj && noStud ? ' · ' : ''}${noStud ? 'Aucun élève affecté' : ''} — l'administration doit compléter votre fiche enseignant avant toute saisie.</div>`;
  return `<div class="bg-blue-50 border border-blue-200 text-blue-800 rounded-lg px-3 py-2 text-xs mb-3"><i class="fas fa-user-lock mr-1"></i>Vous notez et observez uniquement <b>votre matière</b>${sc.student_ids !== null ? ` et vos <b>${sc.student_ids.length} élève(s) affecté(s)</b>` : ''} par l'administration.</div>`;
}
function isStaff() { return ['admin','teacher'].includes(App.user?.role); }
function isParentOrStudent() { return ['parent','student'].includes(App.user?.role); }
function linkedIds() {
  const ids = [];
  if (App.user?.linked_student_id) ids.push(Number(App.user.linked_student_id));
  (App.user?.linked_student_ids || []).forEach(i => { const n = Number(i); if (n && !ids.includes(n)) ids.push(n); });
  return ids;
}

// ---------------- Router / Layout ----------------
// F88 : icônes de menu « bonbon 3D ». menuIcon() vient de /static/menu-icons.js.
// Repli Font Awesome quand une route n'a pas encore de glyphe dans le pack :
// un écran nouveau ne casse jamais le menu, il garde juste son icône d'origine.
function navIcon(route, fa) {
  if (typeof window !== 'undefined' && typeof window.menuIcon === 'function') {
    const svg = window.menuIcon(route, fa);
    if (svg) return svg;
  }
  return `<i class="fas ${fa || 'fa-circle'}" aria-hidden="true"></i>`;
}
const ROUTES = {
  dashboard: { icon:'fa-chart-pie', label:'Tableau de bord', roles:['admin','teacher','parent','student'] },
  students: { icon:'fa-user-graduate', label:'Élèves', roles:['admin','teacher','parent','student'] },
  attendance: { icon:'fa-clipboard-check', label:'Présence', roles:['admin','teacher','parent','student'] },
  notebook: { icon:'fa-chalkboard', label:'Carnet de classe', roles:['admin','teacher'] },
  gradebook: { icon:'fa-table-list', label:'Carnet de notation', roles:['admin','teacher'] },
  analytics: { icon:'fa-chart-column', label:'Analyses & rapports', roles:['admin','teacher'] },
  calendar: { icon:'fa-calendar-days', label:'Calendrier', roles:['admin','teacher','parent','student'] },
  timetable: { icon:'fa-calendar-week', label:'Emploi du temps', roles:['admin','teacher','parent','student'] },
  homeworks: { icon:'fa-book-open', label:'Devoirs', roles:['admin','teacher','parent','student'] },
  evaluations: { icon:'fa-file-signature', label:'Évaluations', roles:['admin','teacher','parent','student'] },
  examwizard: { icon:'fa-wand-sparkles', label:'Créer un examen', roles:['admin','teacher'] },
  bank: { icon:'fa-layer-group', label:'Bibliothèque', roles:['admin','teacher'] },
  grades: { icon:'fa-star', label:'Notes & Bulletins', roles:['admin','teacher','parent','student'] },
  fees: { icon:'fa-money-bill-wave', label:'Frais', roles:['admin','teacher','parent','student'] },
  courses: { icon:'fa-book-open', label:'Cours & Documents', roles:['admin','teacher','parent','student'] },
  interactive: { icon:'fa-gamepad', label:'Cours interactifs', roles:['admin','teacher','parent','student'] },
  rafiq: { icon:'fa-user-tie', label:'رفيق المعلم', roles:['admin','teacher'] },
  certificates: { icon:'fa-certificate', label:'Certificats', roles:['admin','teacher','parent','student'] },
  badges: { icon:'fa-award', label:'Mes badges', roles:['admin','teacher','parent','student'] },
  registrations: { icon:'fa-file-signature', label:'Inscriptions', roles:['admin'] },
  teachers: { icon:'fa-chalkboard-user', label:'Enseignants', roles:['admin'] },
  classes: { icon:'fa-school', label:'Classes', roles:['admin','teacher'] },
  subjects: { icon:'fa-book', label:'Matières', roles:['admin'] },
  curriculum: { icon:'fa-sitemap', label:'Référentiel programme', roles:['admin'] },
  notifications: { icon:'fa-bell', label:'Notifications', roles:['admin','teacher','parent','student'] },
  chat: { icon:'fa-comments', label:'Discussions', roles:['admin','teacher','parent','student'] },
  parent: { icon:'fa-house-user', label:'Portail Parent', roles:['parent'] },
  account: { icon:'fa-circle-user', label:'Mon compte', roles:['admin','teacher','parent','student'] },
  settings: { icon:'fa-gear', label:'Paramètres', roles:['admin'] }
};

// F73 L4 : atterrissage par rôle après connexion (et pour un lien direct non autorisé).
// Chaque rôle arrive sur l'écran qui lui est utile, au lieu d'un « dashboard » générique
// dont le contenu est vide pour un parent ou un élève.
// L'ordre de repli est important : on ne renvoie JAMAIS vers une route interdite ou désactivée.
function roleLanding(role) {
  const order = {
    parent:  ['parent', 'grades', 'dashboard'],
    student: ['dashboard', 'homeworks', 'grades'],
    teacher: ['dashboard', 'rafiq', 'gradebook'],
    admin:   ['dashboard']
  }[role] || ['dashboard'];
  for (const r of order) {
    const def = ROUTES[r];
    if (def && def.roles.includes(role) && routeEnabled(r)) return r;
  }
  return 'dashboard';
}

// F62 : modules activables / désactivables par établissement (BRAND.modules — true par défaut)
// Chaque module regroupe une ou plusieurs routes ; un module désactivé disparaît du menu, de la barre mobile, des raccourcis et de la recherche.
const MODULES = {
  attendance:    { label: 'Présence & appel',            icon: 'fa-clipboard-check', routes: ['attendance'],            desc: 'Appel quotidien, absences, retards, justificatifs.' },
  notebook:      { label: 'Carnet de classe & notation', icon: 'fa-chalkboard',      routes: ['notebook', 'gradebook'], desc: 'Observations, plan de classe, carnet de notation.' },
  grades:        { label: 'Notes & bulletins',           icon: 'fa-star',            routes: ['grades'],                desc: 'Saisie des notes, moyennes, bulletins PDF.' },
  fees:          { label: 'Frais & paiements',           icon: 'fa-money-bill-wave', routes: ['fees'],                  desc: 'Mensualités, quittances, relances, paiement en ligne.' },
  courses:       { label: 'Cours & documents',           icon: 'fa-book-open',       routes: ['courses'],               desc: 'Supports de cours filigranés et authentifiés.' },
  interactive:   { label: 'Cours interactifs',           icon: 'fa-gamepad',         routes: ['interactive'],           desc: 'Quiz, exercices et applications intégrées.' },
  rafiq:         { label: 'رفيق المعلم (espace enseignant)', icon: 'fa-user-tie',    routes: ['rafiq'],                 desc: 'Préparation de cours, fiches, examens et outils du maître.' },
  homeworks:     { label: 'Devoirs à rendre',            icon: 'fa-book',            routes: ['homeworks'],             desc: 'Devoirs, dépôt des travaux, correction.' },
  evaluations:   { label: 'Évaluations & banque',        icon: 'fa-file-signature',  routes: ['evaluations', 'examwizard', 'bank', 'curriculum'], desc: 'Constructeur d\u2019examens, assistant IA, bibliothèque d\u2019exercices, référentiel.' },
  timetable:     { label: 'Emploi du temps',             icon: 'fa-calendar-week',   routes: ['timetable'],             desc: 'Séances hebdomadaires par niveau.' },
  calendar:      { label: 'Calendrier & événements',     icon: 'fa-calendar-days',   routes: ['calendar'],              desc: 'Examens, réunions, vacances, rappels.' },
  analytics:     { label: 'Analyses & rapports',         icon: 'fa-chart-column',    routes: ['analytics'],             desc: 'Élèves à risque, statistiques, exports.' },
  certificates:  { label: 'Certificats & attestations',  icon: 'fa-certificate',     routes: ['certificates'],          desc: 'Attestations numérotées, QR de vérification.' },
  chat:          { label: 'Discussions',                 icon: 'fa-comments',        routes: ['chat'],                  desc: 'Messagerie interne parents / enseignants / administration.' },
  registrations: { label: 'Inscriptions en ligne',       icon: 'fa-file-pen',        routes: ['registrations'],         desc: 'Formulaire public, QR code, validation des demandes.' },
  classes:       { label: 'Classes & matières',          icon: 'fa-school',          routes: ['classes', 'subjects'],   desc: 'Organisation des classes et des matières.' }
};
function moduleEnabled(key) { const m = BRAND.modules || {}; return m[key] !== false; }

// ============ F71 : édition de l'établissement (demo / test / complete) ============
// Le serveur renvoie `edition` dans /api/brand ; les modules sont déjà fusionnés (restriction incluse).
// Le badge est PUREMENT INFORMATIF : la lecture seule de la démo est imposée côté serveur.
function editionCurrent() { return BRAND.edition || { code: 'complete', label: 'Complète', label_ar: 'نسخة كاملة', read_only: false }; }
function editionBadgeHtml() {
  const e = editionCurrent();
  if (!e || e.code === 'complete') return '';
  const tones = {
    demo: 'bg-amber-100 text-amber-800 border-amber-200',
    test: 'bg-violet-100 text-violet-800 border-violet-200'
  };
  const tone = tones[e.code] || 'bg-slate-100 text-slate-700 border-slate-200';
  const icon = e.code === 'demo' ? 'fa-flask-vial' : 'fa-vial';
  return `<span class="hidden sm:inline-flex items-center gap-1 h-7 px-2 rounded-full border text-[10px] font-bold ${tone}" title="${esc(e.hint || '')}" dir="rtl"><i class="fas ${icon}"></i> ${esc(e.label_ar || e.label)}</span>`;
}
function routeEnabled(route) { for (const [k, m] of Object.entries(MODULES)) if (m.routes.includes(route)) return moduleEnabled(k); return true; }
function navigate(route) {
  if (!routeEnabled(route)) { toast('Ce module est désactivé pour votre établissement (Paramètres → Établissement → Modules).', 'warning'); return; }
  if (UI.menuOpen) closeDrawer();
  App.route = route;
  render();
}

// ============ F61 : Shell applicatif modernisé — menu groupé rétractable, barre supérieure, navigation mobile ============
// Familles de navigation (ordre d'affichage). Chaque route reste définie dans ROUTES (rôles, icône, libellé).
// F88 : glyphe du pack pour chaque en-tête de groupe du menu.
const NAV_GROUP_ICON = {
  home: 'accueil', students: 'eleve', pedagogy: 'prof',
  follow: 'notes', comm: 'forum', admin: 'reglages',
  // F89 : groupes du portail élève (student-portal.js) — mêmes glyphes du pack,
  // pour ne pas mélanger icônes « bonbon 3D » et glyphes plats sur un même menu.
  me: 'accueil', cours: 'matieres', devoirs: 'devoirs', semaine: 'emploi',
  reussites: 'etoile', plus: 'reglages', accueil: 'accueil', resultats: 'notes',
  echange: 'forum', infos: 'reglages', suivi: 'notes', planning: 'emploi',
  dossier: 'reglages'
};
const NAV_GROUPS = [
  { key: 'home', label: 'Accueil', icon: 'fa-house', routes: ['dashboard', 'parent', 'notifications'] },
  { key: 'students', label: 'Élèves', icon: 'fa-user-graduate', routes: ['students', 'attendance', 'notebook', 'gradebook'] },
  { key: 'pedagogy', label: 'Pédagogie', icon: 'fa-chalkboard', routes: ['rafiq', 'courses', 'interactive', 'homeworks', 'evaluations', 'examwizard', 'bank', 'calendar', 'timetable'] },
  { key: 'follow', label: 'Suivi', icon: 'fa-chart-line', routes: ['grades', 'badges', 'fees', 'analytics', 'certificates'] },
  { key: 'comm', label: 'Communication', icon: 'fa-comments', routes: ['chat'] },
  { key: 'admin', label: 'Administration', icon: 'fa-gears', routes: ['registrations', 'teachers', 'classes', 'subjects', 'curriculum', 'settings'] }
];
// Accès prioritaires de la barre mobile inférieure (par rôle)
const MOBILE_TABS = {
  admin: ['dashboard', 'students', 'attendance', 'grades', 'notifications'],
  teacher: ['dashboard', 'attendance', 'notebook', 'gradebook', 'notifications'],
  parent: ['parent', 'grades', 'fees', 'chat', 'notifications'],
  student: ['dashboard', 'homeworks', 'grades', 'courses', 'notifications']
};
// Action « Ajouter » contextuelle par page (libellé → fonction globale si disponible)
const QUICK_ADD = {
  students: ['Ajouter un élève', 'showStudentForm'], teachers: ['Ajouter un enseignant', 'showTeacherForm'], courses: ['Créer un cours', 'showCourseForm'],
  grades: ['Ajouter une note', () => typeof showGradeForm === 'function' && showGradeForm(App.cache.gradeStudent || '')], homeworks: ['Nouveau devoir', 'showHwForm'],
  evaluations: ['Nouvelle évaluation', 'evaNew'], events: ['Nouvel événement', 'showEventForm'], calendar: ['Nouvel événement', 'showEventForm'], fees: ['Ajouter des frais', 'showFeeForm'],
  classes: ['Nouvelle classe', 'showClassForm'], subjects: ['Nouvelle matière', 'showSubjectForm'], interactive: ['Nouveau cours interactif', 'showInteractiveForm'],
  rafiq: ['استوديو الدرس', 'rafiqOpenStudio'], chat: ['Nouveau message', null]
};
const UI = { collapsed: localStorage.getItem('ui_nav_collapsed') === '1', openGroups: JSON.parse(localStorage.getItem('ui_nav_groups') || 'null'), menuOpen: false };

// ============ F89 : menu du cycle (portail élève) ============
// `NAV_GROUPS` reste la référence des rôles adulte : ces trois fonctions ne font que
// la remplacer QUAND le portail élève est actif (élève + référentiel tunisien + cycle
// reconnu). Hors de ce cas elles renvoient exactement l'ancien comportement, ce qui
// garantit qu'aucun établissement hors Tunisie ne voit son menu changer.
function activeNavGroups() {
  if (typeof window.SP !== 'undefined' && window.SP.groups) {
    const g = window.SP.groups();
    if (g && g.length) return g;
  }
  return NAV_GROUPS;
}
function activeMobileTabs() {
  const role = App.user?.role;
  if (typeof window.SP !== 'undefined' && window.SP.mobileTabs) {
    const m = window.SP.mobileTabs();
    if (m && m[role] && m[role].length) return m[role];
  }
  return MOBILE_TABS[role] || MOBILE_TABS.admin;
}
// Libellé du cycle pour une route (« Mes cours » au lieu de « Cours & Documents »).
function navLabel(route, fallback) {
  if (typeof window.SP !== 'undefined' && window.SP.groups) {
    for (const g of (window.SP.groups() || [])) {
      if (g.routes.includes(route) && g.labels && g.labels[route]) return g.labels[route];
    }
  }
  return fallback;
}
// F89 : libellé COURT d'un onglet de la barre du bas. Sans lui, le code découpait
// au premier espace (« Cours & Documents » → « Cours »), d'où deux onglets « Cours »
// au primaire (« Mes cours » et « Mes exercices »).
function tabLabel(route, fallback) {
  if (typeof window.SP !== 'undefined' && window.SP.tabLabel) {
    const t = window.SP.tabLabel(route);
    if (t) return t;
  }
  return String(fallback || '').split(' ')[0];
}
function groupOfRoute(r) { return activeNavGroups().find(g => g.routes.includes(r))?.key || 'home'; }
// F89 : le fil d'Ariane répétait le groupe quand la page porte le même nom
// (« Mon espace / Mon espace »). On n'affiche le groupe que s'il apporte une
// information : c'est-à-dire quand il diffère du libellé de la page.
function crumbsHtml(g, r) {
  const here = navLabel(App.route, r?.label || '');
  const group = g?.label || '';
  if (!group || group === here) return '';
  return `<li class="hidden sm:inline">${esc(group)}</li><li class="hidden sm:inline text-slate-300">/</li>`;
}
function toggleNavCollapse() { UI.collapsed = !UI.collapsed; localStorage.setItem('ui_nav_collapsed', UI.collapsed ? '1' : '0'); render(); }
// Tiroir mobile : ouverture / fermeture sans re-rendu de la page (instantané)
function openDrawer() { const d = document.getElementById('mobile-drawer'); if (!d) return; d.classList.remove('hidden'); requestAnimationFrame(() => d.classList.add('drawer-open')); UI.menuOpen = true; document.body.style.overflow = 'hidden'; }
function closeDrawer() { const d = document.getElementById('mobile-drawer'); UI.menuOpen = false; document.body.style.overflow = ''; if (!d) return; d.classList.remove('drawer-open'); setTimeout(() => d.classList.add('hidden'), 180); }
function toggleNavGroup(k) {
  UI.openGroups = UI.openGroups || {};
  const cur = document.querySelector(`[data-nav-group="${k}"]`);
  const willOpen = cur ? cur.classList.contains('hidden') : !UI.openGroups[k];
  UI.openGroups[k] = willOpen; localStorage.setItem('ui_nav_groups', JSON.stringify(UI.openGroups));
  document.querySelectorAll(`[data-nav-group="${k}"]`).forEach(el => el.classList.toggle('hidden', !willOpen));
  document.querySelectorAll(`[data-nav-chev="${k}"]`).forEach(ch => ch.classList.toggle('rotate-180', !willOpen));
  document.querySelectorAll(`[data-nav-btn="${k}"]`).forEach(bt => bt.setAttribute('aria-expanded', String(willOpen)));
}
function navGroupHtml(g, routes) {
  const items = g.routes.filter(r => routes[r]); if (!items.length) return '';
  const active = items.includes(App.route); const open = UI.openGroups ? (UI.openGroups[g.key] ?? active) : active;
  if (UI.collapsed) return items.map(r => `<a href="#" onclick="navigate('${r}');return false;" title="${esc(navLabel(r, routes[r].label))}" aria-label="${esc(navLabel(r, routes[r].label))}" class="sidebar-link flex items-center justify-center h-11 mx-2 rounded-lg text-base ${App.route === r ? 'active' : ''}"><span class="relative">${navIcon(r, routes[r].icon)}${r === 'notifications' ? '<span class="notif-badge js-notif-badge hidden">0</span>' : ''}${r === 'homeworks' ? '<span class="notif-badge js-hw-badge hidden">0</span>' : ''}</span></a>`).join('');
  return `<div class="mb-1">
    <button type="button" data-nav-btn="${g.key}" onclick="toggleNavGroup('${g.key}')" class="w-full flex items-center justify-between px-5 py-2 min-h-[44px] text-[11px] font-bold uppercase tracking-widest ${active ? 'text-amber-300' : 'text-blue-300'} hover:text-white" aria-expanded="${open}"><span><span class="mr-2 w-4 inline-flex justify-center align-middle">${navIcon(NAV_GROUP_ICON[g.key] || g.key, g.icon)}</span>${g.label}</span><i data-nav-chev="${g.key}" class="fas fa-chevron-down text-[9px] transition-transform ${open ? '' : 'rotate-180'}"></i></button>
    <div data-nav-group="${g.key}" class="${open ? '' : 'hidden'}">${items.map(r => `<a href="#" onclick="navigate('${r}');return false;" class="sidebar-link flex items-center gap-3 pl-8 pr-4 py-2 text-sm ${App.route === r ? 'active' : ''}"><span class="relative w-5 text-center inline-flex justify-center">${navIcon(r, routes[r].icon)}${r === 'notifications' ? '<span class="notif-badge js-notif-badge hidden">0</span>' : ''}${r === 'homeworks' ? '<span class="notif-badge js-hw-badge hidden">0</span>' : ''}</span>${esc(navLabel(r, routes[r].label))}</a>`).join('')}</div></div>`;
}
function topbarHtml(routes) {
  const r = routes[App.route] || {}; const g = activeNavGroups().find(x => x.key === groupOfRoute(App.route));
  const qa = QUICK_ADD[App.route]; const qaFn = qa ? (typeof qa[1] === 'function' ? qa[1] : (typeof window[qa[1]] === 'function' ? window[qa[1]] : null)) : null;
  if (qaFn) window.__quickAdd = qaFn;
  const initials = esc((App.user.name || '?').split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase());
  return `<header class="topbar sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200 px-3 md:px-6 h-14 flex items-center gap-3" id="topbar">
    <button onclick="toggleNavCollapse()" class="hidden md:inline-flex icon-btn" aria-label="Réduire le menu" title="Réduire / étendre le menu"><i class="fas fa-bars"></i></button>
    <button type="button" onclick="openDrawer()" class="md:hidden icon-btn" aria-label="Ouvrir le menu" aria-controls="mobile-drawer"><i class="fas fa-bars"></i></button>
    <nav class="min-w-0 flex-1" aria-label="Fil d'Ariane"><ol class="flex items-center gap-1.5 text-xs text-slate-500 truncate">${crumbsHtml(g, r)}<li class="text-sm font-bold text-slate-800 truncate"><i class="fas ${r.icon || 'fa-circle'} mr-1.5 text-blue-600"></i>${esc(navLabel(App.route, r.label || ''))}</li></ol></nav>
    <button onclick="openGlobalSearch()" class="hidden sm:flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 text-sm hover:bg-white hover:border-blue-300 w-44 lg:w-64" aria-label="Recherche globale"><i class="fas fa-magnifying-glass text-xs"></i><span class="flex-1 text-left truncate">Rechercher…</span><kbd class="hidden lg:inline text-[10px] border rounded px-1 bg-white">Ctrl K</kbd></button>
    <button onclick="openGlobalSearch()" class="sm:hidden icon-btn" aria-label="Rechercher"><i class="fas fa-magnifying-glass"></i></button>
    ${qa ? `<button onclick="(window.__quickAdd||(()=>navigate('${App.route}')))()" class="btn btn-primary hidden md:inline-flex" ${qaFn ? '' : 'disabled title="Indisponible sur cette page"'}><i class="fas fa-plus"></i><span class="hidden lg:inline">${esc(qa[0])}</span></button>` : ''}
    ${editionBadgeHtml()}
    <button onclick="typeof openNotifPanel==='function' ? openNotifPanel() : navigate('notifications')" class="icon-btn relative" aria-label="Notifications (Alt+N)" title="Notifications (Alt+N)"><i class="fas fa-bell"></i><span id="notif-badge-m" class="notif-badge hidden">0</span></button>
    <button onclick="typeof cycleTheme==='function' && cycleTheme()" class="icon-btn hidden sm:inline-flex" aria-label="Changer de thème (Alt+D)" title="Thème clair / sombre / auto (Alt+D)"><i class="fas ${typeof themeIcon === 'function' ? themeIcon() : 'fa-sun'}"></i></button>
    <button onclick="typeof openPalettePicker==='function' && openPalettePicker()" class="icon-btn" aria-label="Palettes de couleurs" title="Palettes de couleurs (dont رفيق المعلم)"><i class="fas fa-palette"></i></button>
    <button onclick="typeof toggleDir==='function' && toggleDir()" class="icon-btn hidden sm:inline-flex text-xs font-black" aria-label="Sens de lecture" title="${typeof UIPREF !== 'undefined' && UIPREF.dir === 'rtl' ? 'Passer en lecture gauche → droite' : 'الانتقال إلى الاتجاه من اليمين إلى اليسار'}">${typeof UIPREF !== 'undefined' && UIPREF.dir === 'rtl' ? 'FR' : 'ع'}</button>
    <a href="/aide" target="_blank" class="icon-btn hidden md:inline-flex" aria-label="Aide" title="Aide"><i class="fas fa-circle-question"></i></a>
    <div class="relative"><button type="button" aria-haspopup="menu" onclick="document.getElementById('user-menu').classList.toggle('hidden')" class="flex items-center gap-2 h-9 pl-1 pr-2 rounded-full hover:bg-slate-100" aria-label="Menu utilisateur" aria-haspopup="true"><span class="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 text-blue-950 flex items-center justify-center text-xs font-black">${initials}</span><span class="hidden lg:block text-left leading-tight"><span class="block text-xs font-bold text-slate-800 max-w-[120px] truncate">${esc(App.user.name)}</span><span class="block text-[10px] text-slate-500">${roleLabel(App.user.role)}</span></span><i class="fas fa-chevron-down text-[10px] text-slate-400 hidden lg:inline"></i></button>
      <div id="user-menu" class="hidden absolute right-0 mt-1 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1 z-40 text-sm">
        <div class="px-4 py-2 border-b"><p class="font-bold text-slate-800 truncate">${esc(App.user.name)}</p><p class="text-xs text-slate-500 truncate">${esc(App.user.email || '')}</p></div>
        <a href="#" onclick="navigate('account'); return false;" class="block px-4 py-2 hover:bg-slate-50"><i class="fas fa-circle-user w-5 text-slate-400"></i>Mon compte</a>
        <div class="px-4 py-2 border-t flex items-center gap-2 sm:hidden"><button onclick="cycleTheme()" class="flex-1 text-xs border rounded-lg px-2 py-1.5"><i class="fas ${typeof themeIcon === 'function' ? themeIcon() : 'fa-sun'} mr-1"></i>Thème</button><button onclick="toggleDir()" class="flex-1 text-xs border rounded-lg px-2 py-1.5">${typeof UIPREF !== 'undefined' && UIPREF.dir === 'rtl' ? 'Français ←' : 'عربي ←'}</button></div>
        ${App.years.length ? `<div class="px-4 py-2 border-t"><label class="text-[10px] uppercase tracking-widest text-slate-400 block mb-1">Année scolaire</label><select onchange="setSchoolYear(this.value)" class="w-full border rounded-lg px-2 py-1 text-xs ${isReadOnlyYear() ? 'border-amber-400 text-amber-700' : ''}">${App.years.map(y => `<option value="${y.label}" ${y.label === App.year ? 'selected' : ''}>${y.label}${y.is_current ? ' · en cours' : ' · clôturée'}</option>`).join('')}</select></div>` : ''}
        <button onclick="logout()" class="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 border-t"><i class="fas fa-right-from-bracket w-5"></i>Déconnexion</button>
      </div></div>
  </header>`;
}
function mobileTabsHtml(routes) {
  const tabs = activeMobileTabs().filter(r => routes[r]).slice(0, 5);
  return `<nav id="mobile-tabs" class="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-${tabs.length} pb-[env(safe-area-inset-bottom)]" id="mobile-tabs" aria-label="Navigation principale">
    ${tabs.map(r => `<a href="#" onclick="navigate('${r}');return false;" class="flex flex-col items-center justify-center h-14 text-[10px] font-semibold ${App.route === r ? 'text-blue-700' : 'text-slate-500'}" aria-label="${esc(navLabel(r, routes[r].label))}"><span class="relative text-lg mb-0.5">${navIcon(r, routes[r].icon)}${r === 'notifications' ? '<span id="notif-badge-t" class="notif-badge hidden">0</span>' : ''}</span>${esc(tabLabel(r, routes[r].label))}</a>`).join('')}
  </nav>`;
}

// F61 perf : rendu coalescé (plusieurs appels rapprochés = un seul rendu) et coquille réutilisée quand seule la vue change
let _renderQueued = false, _renderRunning = false, _renderAgain = false, _shellKey = '';
function render() { if (_renderQueued) return; _renderQueued = true; requestAnimationFrame(() => { _renderQueued = false; _doRender(); }); }
async function _doRender() {
  if (_renderRunning) { _renderAgain = true; return; }
  _renderRunning = true;
  try { await _renderOnce(); } finally { _renderRunning = false; try { document.dispatchEvent(new CustomEvent('app:rendered')); } catch {} if (_renderAgain) { _renderAgain = false; render(); } }
}
async function _renderOnce() {
  const app = document.getElementById('app');
  if (!App.user) { _shellKey = ''; renderPublic(app); return; }
  // F89 : densité du portail (classe sur <body>). Idempotent, sans effet hors portail.
  if (typeof window.SP !== 'undefined' && window.SP.applyBody) window.SP.applyBody();
  const routesList = Object.entries(ROUTES).filter(([k,v]) => v.roles.includes(App.user.role) && routeEnabled(k));
  const routes = Object.fromEntries(routesList);
  if (!ROUTES[App.route] || !ROUTES[App.route].roles.includes(App.user.role) || !routeEnabled(App.route)) App.route = roleLanding(App.user.role);
  const envTest = App.appEnv && App.appEnv !== 'production';
  const sidebarInner = `
      <div class="${UI.collapsed ? 'p-3 justify-center' : 'p-5'} border-b border-blue-800 flex items-center gap-3">
        <img src="${esc(brandLogo())}" alt="Logo ${esc(brandName())}" class="w-11 h-11 object-contain drop-shadow flex-shrink-0">
        ${UI.collapsed ? '' : `<div class="min-w-0"><h1 class="text-lg font-bold leading-tight truncate" title="${esc(brandName())}">${brandNameHtml()}</h1><p class="text-[10px] text-blue-300 tracking-widest uppercase truncate">${esc(BRAND.tagline || 'Plateforme scolaire')}</p></div>`}
      </div>
      <nav class="flex-1 py-3 overflow-y-auto" id="main-nav">${activeNavGroups().map(g => navGroupHtml(g, routes)).join('')}</nav>
      ${UI.collapsed ? `<div class="p-2 border-t border-blue-800 text-center"><button onclick="logout()" class="icon-btn text-blue-200 hover:text-white" aria-label="Déconnexion"><i class="fas fa-right-from-bracket"></i></button></div>` : `<div class="p-4 border-t border-blue-800 text-xs">
        <div class="flex items-center gap-2 mb-2"><div class="w-8 h-8 rounded-full bg-amber-400 text-blue-900 flex items-center justify-center font-bold">${esc(App.user.name[0]||'?')}</div><div class="min-w-0"><div class="font-semibold truncate">${esc(App.user.name)}</div><div class="text-blue-300">${roleLabel(App.user.role)}${App.year ? ' · ' + esc(App.year) : ''}</div></div></div>
        <button onclick="logout()" class="w-full text-left text-blue-200 hover:text-white"><i class="fas fa-right-from-bracket mr-1"></i> Déconnexion</button></div>`}`;
  const shellKey = JSON.stringify([App.user.id, App.user.role, App.year, UI.collapsed, envTest, isReadOnlyYear(), routesList.map(r => r[0]).join(','), brandName(), brandLogo()]);
  const mainEl = document.getElementById('main-content');
  if (shellKey === _shellKey && mainEl && document.getElementById('topbar')) {
    // Coquille identique : mise à jour légère (liens actifs, topbar, onglets mobiles) puis vue
    document.querySelectorAll('.sidebar-link').forEach(a => { const m = (a.getAttribute('onclick') || '').match(/navigate\('([a-z]+)'\)/); a.classList.toggle('active', !!m && m[1] === App.route); });
    document.querySelectorAll('[data-nav-group]').forEach(g => { if (g.querySelector('.sidebar-link.active')) { g.classList.remove('hidden'); const k = g.dataset.navGroup; document.querySelectorAll(`[data-nav-chev="${k}"]`).forEach(c => c.classList.remove('rotate-180')); } });
    document.getElementById('topbar').outerHTML = topbarHtml(routes);
    const tabs = document.getElementById('mobile-tabs'); if (tabs) tabs.outerHTML = mobileTabsHtml(routes);
    mainEl.innerHTML = skeletonPage(); mainEl.scrollTop = 0; window.scrollTo(0, 0);
    await _renderView();
    return;
  }
  _shellKey = shellKey;
  app.innerHTML = `
  ${envTest ? `<div class="fixed top-0 left-0 right-0 z-[70] bg-amber-400 text-amber-950 text-center text-xs font-bold py-1 tracking-wide" id="env-banner"><i class="fas fa-flask mr-1"></i>ENVIRONNEMENT DE TEST (${esc(App.appEnv.toUpperCase())}) — données fictives, aucun impact sur la production</div>` : ''}
  <div class="flex min-h-screen bg-slate-50 ${envTest ? 'pt-6' : ''}">
    <aside class="${UI.collapsed ? 'w-16' : 'w-64'} text-white flex-shrink-0 hidden md:flex brand-sidebar flex-col sticky top-0 h-screen transition-all" id="sidebar">${sidebarInner}</aside>
    <div class="fixed inset-0 z-50 md:hidden hidden" id="mobile-drawer" role="dialog" aria-modal="true" aria-label="Menu"><div class="absolute inset-0 bg-black/50" onclick="closeDrawer()"></div><aside class="absolute inset-y-0 left-0 w-72 max-w-[85vw] brand-sidebar text-white flex flex-col shadow-2xl drawer-panel" id="mobile-drawer-panel">${sidebarInner.replace(/UI\.collapsed/g, 'false')}</aside></div>
    <div class="flex-1 flex flex-col min-w-0">
      ${topbarHtml(routes)}
      ${isReadOnlyYear() ? `<div class="bg-amber-100 border-b border-amber-300 text-amber-900 text-sm px-4 py-2 flex items-center justify-between gap-3" id="readonly-banner"><span><i class="fas fa-lock mr-2"></i>Vous consultez l'année <b>${esc(App.year)}</b> (clôturée) — <b>lecture seule</b>. Les saisies sont désactivées.</span><button onclick="setSchoolYear(App.currentYear)" class="btn btn-sm bg-amber-500 text-white hover:bg-amber-600">Revenir à ${esc(App.currentYear)}</button></div>` : ''}
      <main class="flex-1 p-4 md:p-6 overflow-x-auto pb-20 md:pb-6" id="main-content">${skeletonPage()}</main>
    </div>
    ${mobileTabsHtml(routes)}
  </div>`;

  await _renderView();
}
async function _renderView() {
  refreshNotifBadge();
  if (typeof refreshHwBadge === 'function') refreshHwBadge();
  const view = VIEWS[App.route];
  if (view) {
    try { await view(document.getElementById('main-content')); }
    catch (e) {
      console.error(e);
      document.getElementById('main-content').innerHTML = `<div class="bg-rose-50 border border-rose-200 rounded-xl p-6 text-rose-800"><p class="font-bold"><i class="fas fa-circle-exclamation mr-2"></i>Impossible d'afficher cette page</p><p class="text-sm mt-1">${esc(friendlyError(e))}</p><button onclick="render()" class="${btnSecondary} mt-3"><i class="fas fa-rotate mr-1"></i>Réessayer</button></div>`;
    }
  }
}

// ---------------- Badge de notifications non lues (cloche) ----------------
let _notifTimer = null;
async function refreshNotifBadge() {
  if (!App.user) return;
  try {
    const r = await api.get('/notifications/unread-count');
    const n = Number(r.data?.unread || 0);
    App.cache.unreadNotifs = n;
    [...document.querySelectorAll('.js-notif-badge'), ...['notif-badge-m', 'notif-badge-t'].map(id => document.getElementById(id))].forEach(el => {
      if (!el) return;
      el.textContent = n > 99 ? '99+' : n;
      el.classList.toggle('hidden', n === 0);
    });
    if (n > 0 && App.cache.lastUnreadShown !== undefined && n > App.cache.lastUnreadShown) {
      toast(`<i class="fas fa-bell mr-1"></i> ${n - App.cache.lastUnreadShown} nouvelle(s) notification(s)`, 'info');
    }
    App.cache.lastUnreadShown = n;
  } catch (e) { /* silencieux */ }
  clearInterval(_notifTimer);
  _notifTimer = setInterval(() => { if (App.user) refreshNotifBadge(); else clearInterval(_notifTimer); }, 60000);
}

function roleLabel(r) { return { admin:'Administration', teacher:'Enseignant', parent:'Parent', student:'Élève' }[r] || r; }

function pageHeader(title, icon, actionsHtml='') {
  return `<div class="flex flex-wrap items-center justify-between gap-3 mb-6">
    <h2 class="text-2xl font-bold text-gray-800"><i class="fas ${icon} mr-2 text-blue-600"></i>${title}</h2>
    <div class="flex gap-2 flex-wrap">${actionsHtml}</div>
  </div>`;
}

const VIEWS = {};

// ---------------- PWA : installation de l'application ----------------
let deferredInstallPrompt = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(err => console.warn('SW non enregistré:', err));
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  // F70 : sur la page de l'application Rafiq, pas de bandeau générique —
  // l'invite d'installation est proposée explicitement dans le module (enseignants).
  if (window.__APP_START__ === 'rafiq') { try { document.dispatchEvent(new CustomEvent('rafiq:installable')); } catch {} return; }
  showInstallBanner();
});

function showInstallBanner() {
  if (document.getElementById('pwa-install-banner')) return;
  if (localStorage.getItem('edu_install_dismissed')) return;
  const banner = document.createElement('div');
  banner.id = 'pwa-install-banner';
  banner.className = 'fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-blue-900 text-white rounded-xl shadow-2xl px-5 py-3 flex items-center gap-4 max-w-md w-[calc(100%-2rem)]';
  banner.innerHTML = `
    <i class="fas fa-mobile-screen-button text-2xl text-amber-400"></i>
    <div class="flex-1">
      <p class="font-bold text-sm">Installer ${esc(brandName())}</p>
      <p class="text-xs text-blue-200">Accès rapide depuis votre écran d'accueil</p>
    </div>
    <button onclick="installPWA()" class="px-3 py-1.5 rounded-lg bg-amber-400 text-blue-900 text-xs font-bold hover:bg-amber-300">Installer</button>
    <button onclick="dismissInstallBanner()" class="text-blue-300 hover:text-white"><i class="fas fa-times"></i></button>`;
  document.body.appendChild(banner);
}

async function installPWA() {
  if (!deferredInstallPrompt) {
    toast("Utilisez le menu du navigateur : « Ajouter à l'écran d'accueil »", 'info');
    return;
  }
  deferredInstallPrompt.prompt();
  const { outcome } = await deferredInstallPrompt.userChoice;
  if (outcome === 'accepted') toast('Application installée !', 'success');
  deferredInstallPrompt = null;
  dismissInstallBanner(false);
}

function dismissInstallBanner(remember = true) {
  document.getElementById('pwa-install-banner')?.remove();
  if (remember) localStorage.setItem('edu_install_dismissed', '1');
}

window.addEventListener('appinstalled', () => {
  dismissInstallBanner(false);
  deferredInstallPrompt = null;
  try { localStorage.setItem('rafiq_installed', '1'); } catch {}
});

// ============ F70 : installation de l'application séparée « رفيق المعلم » ============
// Sur la page /rafiq (ou /e/<slug>/rafiq) le manifeste servi est /manifest-rafiq.json :
// l'invite beforeinstallprompt correspond donc à l'application Rafiq, pas à l'application
// établissement. Les deux applications coexistent sur l'écran d'accueil (id et scope distincts).
function rafiqAppUrl() {
  if (window.__APP_START__ === 'rafiq') return location.pathname;
  const t = (typeof TENANT !== 'undefined' && TENANT && TENANT.slug) ? TENANT.slug : 'rahma';
  const isDefault = !!(window.__BRAND__ && window.__BRAND__.tenant_default);
  return (!isDefault && t !== 'rahma') ? `/e/${t}/rafiq` : '/rafiq';
}
function rafiqIsStandalone() {
  try { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch { return false; }
}
function rafiqInstallReady() { return !!deferredInstallPrompt; }
function rafiqInstallHint() {
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) return "Sur iPhone / iPad : bouton Partager → « Sur l'écran d'accueil »";
  return "Menu du navigateur (⋮) → « Installer l'application »";
}
async function rafiqInstall() {
  if (rafiqIsStandalone()) { toast('رفيق المعلم déjà installé sur cet appareil ✓', 'info'); return; }
  if (deferredInstallPrompt) {
    const p = deferredInstallPrompt;
    p.prompt();
    let outcome = 'dismissed';
    try { outcome = (await p.userChoice).outcome; } catch {}
    deferredInstallPrompt = null;
    if (outcome === 'accepted') { try { localStorage.setItem('rafiq_installed', '1'); } catch {} toast('رفيق المعلم installé ! Cherchez l\'icône turquoise sur votre écran d\'accueil.', 'success'); render(); }
    return;
  }
  if (window.__APP_START__ === 'rafiq') { toast(rafiqInstallHint(), 'info'); return; }
  // Depuis l'application établissement : ouvrir la page Rafiq, seul moyen d'installer
  // la seconde application (son manifeste n'est servi que là).
  location.href = rafiqAppUrl();
}

// ---------------- Boot (après chargement de tous les scripts) ----------------
document.addEventListener('click', (e) => { const m = document.getElementById('user-menu'); if (m && !m.classList.contains('hidden') && !e.target.closest('#user-menu') && !e.target.closest('[aria-haspopup]')) m.classList.add('hidden'); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && UI.menuOpen) closeDrawer(); });
window.addEventListener('DOMContentLoaded', async () => {
  applyBrandTheme();
  if (typeof handleGoogleReturn === 'function' && await handleGoogleReturn()) { render(); return; }
  await tryRestoreSession();
  // F70 : lancement depuis l'application séparée « رفيق المعلم » (/rafiq, /e/<slug>/rafiq)
  // → on ouvre directement le module, et seulement pour un enseignant / administrateur.
  const rafiqBoot = window.__APP_START__ === 'rafiq';
  if (rafiqBoot && App.cache.rafiqStart === undefined) { App.cache.rafiqStart = true; App.route = 'rafiq'; }
  const qs = new URLSearchParams(location.search).get('s');
  if (rafiqBoot && qs) { App.cache.rafiqScreen = qs; }
  // Deep-link vers un cours interactif partagé : /#ic-<id>
  const m = (location.hash || '').match(/^#ic-(\d+)$/);
  if (m && App.user) { App.route = 'interactive'; App.cache.icOpenId = Number(m[1]); }
  else if (m) { App.cache.icPendingId = Number(m[1]); } // ouvert après connexion
  render();
});
