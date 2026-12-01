// Routes des pages juridiques publiques (F80).
//
// Accessibles SANS compte : c'est une obligation, pas un confort. Une clause
// d'acceptation n'est opposable que si son contenu était consultable avant
// l'acceptation (art. 1228 du Code des obligations et des contrats tunisien ;
// art. 7 du RGPD pour le consentement éclairé).
//
// Aucune de ces routes ne touche aux données d'un élève : elles ne lisent que la
// configuration de l'établissement (nom, logo, couleurs) pour l'habillage.
import { Hono } from 'hono'
import { getBrand } from '../lib/brand'
import { resolveTenant, tenantCtx } from '../lib/tenant'
import { escapeHtml } from '../lib/utils'
import { LEGAL_DOCS, LEGAL_EFFECTIVE_DATE, LEGAL_EFFECTIVE_DATE_AR, LEGAL_VERSION, docTitleAr, editorCtx, renderDoc, renderDocAr } from '../lib/legal'
import type { LegalDoc } from '../lib/legal'
import { LEGAL_DOCS_EXTRA } from '../lib/legal-docs'
import type { Bindings } from '../types/bindings'

const app = new Hono<{ Bindings: Bindings }>()

const ALL: LegalDoc[] = [...LEGAL_DOCS, ...LEGAL_DOCS_EXTRA]

// Libellés de navigation dans les deux langues. Une page arabe dont le menu resterait en
// français serait une page à moitié traduite : le lecteur arabophone ne pourrait pas s'y
// repérer, même si le corps du texte est correct.
const GROUPS: Array<{ label: string; labelAr: string; slugs: string[] }> = [
  { label: 'Informations légales', labelAr: 'المعلومات القانونية', slugs: ['mentions-legales', 'conditions', 'cgv'] },
  { label: 'Données personnelles', labelAr: 'المعطيات الشخصية', slugs: ['confidentialite', 'cookies', 'sous-traitance', 'securite'] },
  { label: 'Usages', labelAr: 'الاستعمالات', slugs: ['charte-ia'] }
]

// Traductions des en-têtes fixes de l'habillage (pas du contenu juridique lui-même).
const T = {
  fr: {
    title: 'Informations légales', sub: 'Informations légales &amp; protection des données',
    app: 'Application', version: 'Version', nav: 'Documents juridiques', toc: 'Sommaire',
    updated: 'Textes applicables à l\'utilisation de la plateforme, à jour au',
    intro: `Ces textes distinguent deux rôles : votre <b>établissement</b> est responsable des données scolaires, l'<b>éditeur</b> en est le sous-traitant. Voir le <a href="/confidentialite">§ 1 de la politique de confidentialité</a>.`,
    footer: 'La version française fait foi.', langSwitch: 'العربية', missing: ''
  },
  ar: {
    title: 'المعلومات القانونية', sub: 'المعلومات القانونية وحماية المعطيات',
    app: 'التطبيق', version: 'النسخة', nav: 'الوثائق القانونية', toc: 'الفهرس',
    updated: 'النصوص المطبَّقة على استعمال المنصة، محيَّنة في',
    intro: `تُميّز هذه النصوص بين دورين: <b>مؤسستك</b> مسؤولة عن المعطيات المدرسية، و<b>الناشر</b> متعاقد من الباطن. انظر <a href="/ar/confidentialite">البند 1 من سياسة الخصوصية</a>.`,
    footer: 'النسخة الفرنسية هي المرجع المعتمد في صورة الخلاف.',
    langSwitch: 'Français', missing: 'هذه الوثيقة غير متوفرة بالعربية بعد. النسخة الفرنسية هي المرجع.'
  }
} as const

const bySlug = (slug: string) => ALL.find(d => d.slug === slug)

function shell(opts: { brand: any; title: string; body: string; activeSlug?: string; lang: 'fr' | 'ar' }) {
  const b = opts.brand || {}
  const L = opts.lang
  const t = T[L]
  const isAr = L === 'ar'
  const name = escapeHtml(b.name || 'Rahma Academy')
  const logo = escapeHtml(b.logo_url || '/static/logo-rahma.png')
  const primary = escapeHtml(b.color_primary || '#1d4ed8')

  // Lien vers la même page dans l'autre langue : on ne renvoie pas à l'accueil, sinon le
  // lecteur perd le paragraphe qu'il était en train de lire.
  const base = opts.activeSlug ? `/${opts.activeSlug}` : '/legal'
  const otherHref = isAr ? base : `/ar${base === '/legal' ? '' : base}`
  const selfHref = isAr ? `/ar${base === '/legal' ? '' : base}` : base

  const nav = GROUPS.map(g => {
    const items = g.slugs.map(s => bySlug(s)).filter(Boolean) as LegalDoc[]
    if (!items.length) return ''
    return `<div class="nav-group"><p class="nav-label">${escapeHtml(isAr ? g.labelAr : g.label)}</p><ul>${items.map(d =>
      `<li><a href="${isAr ? '/ar' : ''}/${d.slug}"${d.slug === opts.activeSlug ? ' class="active" aria-current="page"' : ''}>${escapeHtml(isAr ? (d.titleAr || d.title) : d.title)}</a></li>`
    ).join('')}</ul></div>`
  }).join('')

  return `<!DOCTYPE html>
<html lang="${L}"${isAr ? ' dir="rtl"' : ''}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(opts.title)} — ${name}</title>
<meta name="description" content="${isAr ? `شروط الاستعمال وسياسة الخصوصية وملفات تعريف الارتباط والسلامة — ${name}.` : `Conditions d'utilisation, politique de confidentialité, cookies et sécurité — ${name}.`}">
<link rel="alternate" hreflang="${isAr ? 'fr' : 'ar'}" href="${otherHref}">
<link rel="icon" type="image/png" href="${logo}">
<script src="https://cdn.tailwindcss.com"></script>
<link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
<style>
  :root{--p:${primary}}
  .legal-prose{line-height:${isAr ? '1.9' : '1.75'};font-size:.95rem;color:#334155}
  .legal-prose h2{font-size:1.15rem;font-weight:800;color:#0f172a;margin:2rem 0 .75rem;padding-bottom:.4rem;border-bottom:2px solid #e2e8f0;scroll-margin-top:1rem}
  .legal-prose h3{font-size:1rem;font-weight:700;color:#0f172a;margin:1.25rem 0 .5rem}
  .legal-prose p{margin:.6rem 0}
  .legal-prose ul,.legal-prose ol{margin:.6rem 0 .6rem ${isAr ? '0 1.35rem 0' : '1.35rem'}}
  .legal-prose ul{list-style:disc}.legal-prose ol{list-style:decimal}
  .legal-prose li{margin:.35rem 0}
  .legal-prose li::marker{color:var(--p)}
  .legal-prose a{color:var(--p);text-decoration:underline;text-underline-offset:2px}
  .legal-prose strong,.legal-prose b{color:#0f172a}
  .legal-prose code{background:#f1f5f9;border:1px solid #e2e8f0;border-radius:4px;padding:.05rem .3rem;font-size:.85em;direction:ltr;display:inline-block}
  .legal-prose .note{background:#eff6ff;border-${isAr ? 'right' : 'left'}:4px solid #3b82f6;padding:.7rem .85rem;border-radius:${isAr ? '.5rem 0 0 .5rem' : '0 .5rem .5rem 0'};font-size:.9rem}
  .legal-prose .warn{background:#fffbeb;border-${isAr ? 'right' : 'left'}:4px solid #f59e0b;padding:.7rem .85rem;border-radius:${isAr ? '.5rem 0 0 .5rem' : '0 .5rem .5rem 0'};font-size:.9rem}
  .legal-prose .todo{background:#fef2f2;border:1px dashed #f87171;color:#b91c1c;border-radius:4px;padding:.05rem .35rem;font-size:.9em;font-style:italic}
  .legal-prose table{width:100%;border-collapse:collapse;font-size:.85rem;margin:.75rem 0}
  .legal-prose th,.legal-prose td{border:1px solid #e2e8f0;padding:.45rem .6rem;text-align:${isAr ? 'right' : 'left'};vertical-align:top}
  .legal-prose th{background:#f8fafc;font-weight:700;color:#0f172a}
  .legal-prose tbody tr:nth-child(even){background:#fcfdff}
  .nav-label{font-size:.68rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8;margin:.9rem 0 .35rem}
  .nav-group ul{list-style:none;padding:0;margin:0}
  .nav-group li a{display:block;font-size:.82rem;color:#475569;padding:.32rem .6rem;border-radius:.4rem;text-decoration:none}
  .nav-group li a:hover{background:#f1f5f9;color:#0f172a}
  .nav-group li a.active{background:#eff6ff;color:var(--p);font-weight:700}
  @media print{nav,header .noprint{display:none!important}.legal-prose{font-size:10.5pt}main{max-width:100%!important}}
</style>
</head>
<body class="bg-slate-50 min-h-screen">
<header class="bg-white border-b border-slate-200 sticky top-0 z-20 noprint-wrap">
  <div class="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
    <img src="${logo}" alt="" class="w-11 h-11 object-contain flex-shrink-0">
    <div class="min-w-0 flex-1">
      <p class="font-black text-slate-900 leading-tight truncate">${name}</p>
      <p class="text-[11px] text-slate-500">${t.sub}</p>
    </div>
    <a href="${otherHref}" hreflang="${isAr ? 'fr' : 'ar'}" class="noprint text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg px-3 py-2 whitespace-nowrap"><i class="fas fa-language mr-1"></i>${t.langSwitch}</a>
    <a href="/" class="noprint text-sm font-semibold text-white rounded-lg px-3 py-2 whitespace-nowrap" style="background:var(--p)"><i class="fas fa-arrow-${isAr ? 'right' : 'left'} mr-1"></i> ${t.app}</a>
  </div>
</header>
<div class="max-w-5xl mx-auto px-4 py-6 grid md:grid-cols-[230px_1fr] gap-6 items-start">
  <nav class="bg-white rounded-xl border border-slate-200 p-3 md:sticky md:top-20 noprint" aria-label="${escapeHtml(t.nav)}">
    ${nav}
    <p class="text-[10px] text-slate-400 mt-3 px-1">${t.version} ${escapeHtml(LEGAL_VERSION)}</p>
  </nav>
  <main class="bg-white rounded-xl border border-slate-200 p-6 md:p-8 min-w-0">${opts.body}</main>
</div>
<footer class="max-w-5xl mx-auto px-4 pb-10 text-center text-xs text-slate-400">
  <p>${t.version} <b>${escapeHtml(LEGAL_VERSION)}</b> — ${isAr ? 'معمول بها في' : 'en vigueur le'} ${escapeHtml(isAr ? LEGAL_EFFECTIVE_DATE_AR : LEGAL_EFFECTIVE_DATE)}.</p>
  <p class="mt-1">${t.footer}</p>
  <p class="mt-1"><a href="${selfHref}" class="underline">${isAr ? 'النسخة العربية' : 'Version arabe'}</a></p>
</footer>
</body>
</html>`
}

/** Habillage commun : résout l'établissement puis rend la page. */
async function page(c: any, slug: string | null, lang: 'fr' | 'ar' = 'fr') {
  return tenantCtx.run(await resolveTenant(c), async () => {
    const B = await getBrand(c.env)
    const t = T[lang]
    const isAr = lang === 'ar'
    const prefix = isAr ? '/ar' : ''
    c.header('Cache-Control', 'public, max-age=600')
    c.header('Content-Language', lang === 'ar' ? 'ar' : 'fr')

    if (!slug) {
      const cards = ALL.map(d => {
        const hasAr = Boolean(renderDocAr(d, editorCtx(c.env as any, B)))
        // Titre arabe : on le lit dans le fichier de traduction, seule source fiable pour
        // les huit documents. `d.titleAr` n'est renseigné que sur deux d'entre eux, et
        // s'en servir levait une exception sur les cinq autres (page 500).
        const title = isAr ? (docTitleAr(d.slug) || d.title) : d.title
        return `<a href="${prefix}/${d.slug}" class="block bg-white rounded-xl border border-slate-200 p-4 hover:border-blue-400 hover:shadow-sm transition"><p class="font-bold text-slate-800 text-sm">${escapeHtml(title)}</p><p class="text-xs text-slate-500 mt-1">${hasAr ? '' : `<span class="todo">${escapeHtml(T.ar.missing)}</span>`}</p></a>`
      }).join('')
      return c.html(shell({
        brand: B, title: t.title, activeSlug: '', lang,
        body: `<h1 class="text-2xl font-black text-slate-900 mb-1">${t.title}</h1>
<p class="text-sm text-slate-500 mb-5">${t.updated} ${escapeHtml(isAr ? LEGAL_EFFECTIVE_DATE_AR : LEGAL_EFFECTIVE_DATE)}.</p>
<div class="grid sm:grid-cols-2 gap-3">${cards}</div>
<p class="legal-prose mt-6"><span class="note">${t.intro}</span></p>`
      }))
    }

    const doc = bySlug(slug)
    if (!doc) return c.notFound()
    const ctx = editorCtx(c.env as any, B)

    if (isAr) {
      const ar = renderDocAr(doc, ctx)
      // Pas de traduction ⇒ 404 explicite plutôt qu'un repli silencieux en français :
      // une page annoncée en arabe et rendue en français trompe le lecteur sur ses droits.
      if (!ar) return c.notFound()
      const toc = ar.sections.map(s => `<li><a href="#${s.id}">${escapeHtml(s.title)}</a></li>`).join('')
      return c.html(shell({
        brand: B, title: ar.title, activeSlug: slug, lang,
        body: `<h1 class="text-2xl font-black text-slate-900">${escapeHtml(ar.title)}</h1>
<p class="text-sm text-slate-500 mt-1 mb-4">${escapeHtml(ar.summary)}</p>
<div class="lg:flex lg:gap-6">
  <div class="legal-prose flex-1 min-w-0">${ar.html}</div>
  <aside class="hidden lg:block w-52 flex-shrink-0 border-s border-slate-100 ps-4">
    <p class="nav-label">${t.toc}</p>
    <ul class="text-[11px] space-y-1 text-slate-500 list-none p-0">${toc}</ul>
  </aside>
</div>
<p class="legal-prose mt-8"><span class="warn">${escapeHtml(t.footer)}</span></p>`
      }))
    }

    const r = renderDoc(doc, ctx)
    const toc = doc.sections.map(s => `<li><a href="#${s.id}">${escapeHtml(s.title)}</a></li>`).join('')
    const hasAr = Boolean(renderDocAr(doc, ctx))
    return c.html(shell({
      brand: B, title: r.title, activeSlug: slug, lang,
      body: `<h1 class="text-2xl font-black text-slate-900">${escapeHtml(r.title)}</h1>
${hasAr && doc.titleAr ? `<p class="text-base text-slate-500" dir="rtl" lang="ar">${escapeHtml(doc.titleAr)} — <a href="/ar/${doc.slug}" class="underline">النسخة العربية</a></p>` : ''}
<p class="text-sm text-slate-500 mt-1 mb-4">${escapeHtml(doc.summary)}</p>
<div class="lg:flex lg:gap-6">
  <div class="legal-prose flex-1 min-w-0">${r.html}</div>
  <aside class="hidden lg:block w-52 flex-shrink-0 border-l border-slate-100 pl-4">
    <p class="nav-label">Sommaire</p>
    <ul class="text-[11px] space-y-1 text-slate-500 list-none pl-0">${toc}</ul>
  </aside>
</div>`
    }))
  })
}

// Index
app.get('/legal', (c) => page(c, null, 'fr'))

// Routes explicites : chacune apparaît dans le snapshot de routes (pas de joker glouton
// qui avalerait /aide, /verifier ou /quittance).
app.get('/mentions-legales', (c) => page(c, 'mentions-legales', 'fr'))
app.get('/conditions', (c) => page(c, 'conditions', 'fr'))
app.get('/confidentialite', (c) => page(c, 'confidentialite', 'fr'))
app.get('/cookies', (c) => page(c, 'cookies', 'fr'))
app.get('/securite', (c) => page(c, 'securite', 'fr'))
app.get('/sous-traitance', (c) => page(c, 'sous-traitance', 'fr'))
app.get('/cgv', (c) => page(c, 'cgv', 'fr'))
app.get('/charte-ia', (c) => page(c, 'charte-ia', 'fr'))

// Versions arabes (F81) — mêmes ancres, mêmes slugs, préfixe /ar.
app.get('/ar', (c) => page(c, null, 'ar'))
app.get('/ar/mentions-legales', (c) => page(c, 'mentions-legales', 'ar'))
app.get('/ar/conditions', (c) => page(c, 'conditions', 'ar'))
app.get('/ar/confidentialite', (c) => page(c, 'confidentialite', 'ar'))
app.get('/ar/cookies', (c) => page(c, 'cookies', 'ar'))
app.get('/ar/securite', (c) => page(c, 'securite', 'ar'))
app.get('/ar/sous-traitance', (c) => page(c, 'sous-traitance', 'ar'))
app.get('/ar/cgv', (c) => page(c, 'cgv', 'ar'))
app.get('/ar/charte-ia', (c) => page(c, 'charte-ia', 'ar'))

export default app
