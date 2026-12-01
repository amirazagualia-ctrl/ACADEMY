// F80 : textes juridiques et preuve d'acceptation.
//
// Ce que ces tests protègent, et pourquoi ce sont des garanties et non des détails :
//   (a) AUCUN jeton @@…@@ ne doit subsister dans une page rendue — un jeton visible
//       (« @@ENTITY@@ ») donnerait une clause incohérente, donc inopposable ;
//   (b) le régime d'édition est NON COMMERCIAL (personne physique / association) :
//       aucun RNE, capital ou matricule fiscal ne doit apparaître, et il ne faut
//       jamais en inventer ;
//   (c) un compte ne peut pas être créé sans acceptation explicite — sinon les CGU
//       sont inopposables ;
//   (d) la version acceptée est enregistrée, ce qui permet de prouver QUOI a été accepté.
import { describe, it, expect, vi } from 'vitest'

// Base simulée minimale : les routes testées ici refusent AVANT toute lecture en base.
vi.mock('../src/lib/supabase', () => ({
  sb: () => Promise.resolve({ ok: true, status: 200, data: [] }),
  getSettings: () => Promise.resolve({})
}))

import { LEGAL_DOCS, LEGAL_VERSION, editorCtx, renderDoc, renderDocAr } from '../src/lib/legal'
import { LEGAL_DOCS_EXTRA } from '../src/lib/legal-docs'
import { LEGAL_DOCS_AR } from '../src/lib/legal-ar'
import type { EditorCtx } from '../src/lib/legal'

const ALL = [...LEGAL_DOCS, ...LEGAL_DOCS_EXTRA]

const ENV = {
  SUPABASE_URL: 'https://exemple.test', SUPABASE_SERVICE_KEY: 'cle', JWT_SECRET: 'j'.repeat(40),
  GOOGLE_CLIENT_ID: 'cid.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'sec'
}

const ctxOf = (over: Record<string, any> = {}): EditorCtx => editorCtx({ ...ENV, ...over } as any)

describe('F80 — intégrité du rendu', () => {
  it('aucun jeton non remplacé dans aucun document', () => {
    const ctx = ctxOf()
    for (const doc of ALL) {
      const html = renderDoc(doc, ctx).html
      const leftover = html.match(/@@[A-Z_]+@@/g)
      expect(leftover, `${doc.slug} contient des jetons non remplacés : ${leftover}`).toBeNull()
    }
  })

  it('aucun tableau/balise non fermée grossière (équilibre ul/ol)', () => {
    const ctx = ctxOf()
    for (const doc of ALL) {
      const html = renderDoc(doc, ctx).html
      const open = (html.match(/<(ul|ol)\b/g) || []).length
      const close = (html.match(/<\/(ul|ol)>/g) || []).length
      expect(open, `${doc.slug} : ${open} listes ouvertes / ${close} fermées`).toBe(close)
    }
  })

  it('chaque document porte un identifiant unique et un résumé', () => {
    const slugs = ALL.map(d => d.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const d of ALL) expect(d.summary.length).toBeGreaterThan(10)
  })

  it('les sections ont des ancres uniques dans un document', () => {
    for (const d of ALL) {
      const ids = d.sections.map(s => s.id)
      expect(new Set(ids).size, `${d.slug} : ancres dupliquées`).toBe(ids.length)
    }
  })
})

describe('F80 — régime d’édition non commercial', () => {
  it('personne physique : mention explicite, aucun numéro d’immatriculation', () => {
    const ctx = ctxOf()
    expect(ctx.status).toBe('personal')
    expect(ctx.commercial).toBe(false)
    const html = renderDoc(ALL.find(d => d.slug === 'mentions-legales')!, ctx).html
    expect(html).toMatch(/personne physique/i)
    expect(html).toMatch(/non commercial/i)
    // Aucune REVENDICATION d'immatriculation d'entreprise ne doit apparaître (on n'en
    // invente pas). On vise la forme « <b>Libellé :</b> valeur », pas la simple mention :
    // le texte explique justement qu'aucun RNE n'existe (« aucun numéro de registre… »),
    // ce qui est la formulation correcte pour une édition à titre personnel.
    expect(html).not.toMatch(/<b>Registre national des entreprises[^<]*<\/b>/i)
    expect(html).not.toMatch(/<b>Capital social[^<]*<\/b>/i)
    expect(html).not.toMatch(/<b>Matricule fiscal[^<]*<\/b>/i)
    expect(html).toMatch(/aucun numéro de registre national des entreprises/i)
  })

  it('association : forme déclarative et récépissé, sans capital ni RNE', () => {
    const ctx = ctxOf({ LEGAL_STATUS: 'association', LEGAL_ASSOC: 'Association Rahma', LEGAL_RECEIPT: '2026-1234' })
    expect(ctx.status).toBe('association')
    const html = renderDoc(ALL.find(d => d.slug === 'mentions-legales')!, ctx).html
    expect(html).toMatch(/association/i)
    expect(html).toMatch(/2011-88/)
    expect(html).toMatch(/2026-1234/)
    expect(html).not.toMatch(/Capital social/i)
  })

  it('les conditions de mise à disposition ne prévoient ni prix ni abonnement', () => {
    const ctx = ctxOf()
    const doc = ALL.find(d => d.slug === 'cgv')!
    const html = renderDoc(doc, ctx).html
    expect(doc.title).toMatch(/mise à disposition/i)
    expect(doc.title).not.toMatch(/vente/i)
    expect(html).toMatch(/gratuit/i)
    // Toute mention de « prix » doit être une NÉGATION (« ni prix »), jamais un tarif.
    expect(html).not.toMatch(/\bTVA\b/)
    expect(html).not.toMatch(/\d+\s*(DT|TND|€)/)
    expect(html).not.toMatch(/devis/i)
  })

  it('les coordonnées de contact viennent de la configuration, sans valeur inventée', () => {
    const ctx = ctxOf({ LEGAL_EMAIL: 'contact@ecole.tn', LEGAL_DPO: 'dpo@ecole.tn' })
    expect(ctx.email).toBe('contact@ecole.tn')
    expect(ctx.dpo).toBe('dpo@ecole.tn')
    // La politique de confidentialité renvoie au délégué (DPO) ; l'adresse de contact
    // générale figure dans les mentions légales et la page sécurité.
    expect(renderDoc(ALL.find(d => d.slug === 'confidentialite')!, ctx).html).toContain('dpo@ecole.tn')
    expect(renderDoc(ALL.find(d => d.slug === 'mentions-legales')!, ctx).html).toContain('contact@ecole.tn')
    expect(renderDoc(ALL.find(d => d.slug === 'securite')!, ctx).html).toContain('contact@ecole.tn')
  })

  it('une information manquante est signalée, jamais inventée', () => {
    const ctx = ctxOf({ LEGAL_OWNER: '', LEGAL_ADDRESS: '' })
    const html = renderDoc(ALL.find(d => d.slug === 'mentions-legales')!, ctx).html
    expect(html).toMatch(/à compléter/i)
  })
})

describe('F80 — cohérence du contenu juridique', () => {
  it('la ville compétente et le droit applicable sont indiqués', () => {
    const html = renderDoc(ALL.find(d => d.slug === 'conditions')!, ctxOf()).html
    expect(html).toMatch(/droit tunisien/i)
    expect(html).toMatch(/tribunaux de Tunis/i)
  })

  it('la confidentialité distingue responsable de traitement et sous-traitant', () => {
    const html = renderDoc(ALL.find(d => d.slug === 'confidentialite')!, ctxOf()).html
    expect(html).toMatch(/responsable du traitement/i)
    expect(html).toMatch(/sous-traitant/i)
  })

  it('les mineurs et le consentement parental sont traités', () => {
    const html = renderDoc(ALL.find(d => d.slug === 'confidentialite')!, ctxOf()).html
    expect(html).toMatch(/mineur/i)
    expect(html).toMatch(/représentant légal/i)
  })

  it('les droits et la voie de réclamation sont décrits', () => {
    const html = renderDoc(ALL.find(d => d.slug === 'confidentialite')!, ctxOf()).html
    for (const droit of ['Accès', 'Rectification', 'Effacement', 'Portabilité']) {
      expect(html, `droit manquant : ${droit}`).toContain(droit)
    }
    expect(html).toMatch(/INPDP/)
  })

  it('les cookies listés correspondent à ceux réellement posés', () => {
    const html = renderDoc(ALL.find(d => d.slug === 'cookies')!, ctxOf()).html
    for (const c of ['rahma_sess', 'rahma_refresh', 'rahma_csrf', 'tenant']) expect(html).toContain(c)
    expect(html).toMatch(/aucun traceur publicitaire/i)
  })

  it('le journal d’audit et la durée de 30 jours de corbeille sont exacts', () => {
    const html = renderDoc(ALL.find(d => d.slug === 'confidentialite')!, ctxOf()).html
    expect(html).toMatch(/30 jours/)
    expect(html).toMatch(/7 jours/)
  })
})

// ============================================================================
// F81 — version arabe
// ----------------------------------------------------------------------------
// Ces tests protègent une chose précise : qu'une traduction ne PUISSE PAS être
// partielle sans que la suite échoue. Une page arabe à moitié traduite, ou dont le
// contenu arabe diffère du français sur la substance, donnerait deux régimes
// juridiques selon la langue — pire que pas de traduction du tout.
// ============================================================================
describe('F81 — traduction arabe', () => {
  it('les huit documents juridiques ont une traduction arabe', () => {
    for (const d of ALL) {
      expect(LEGAL_DOCS_AR[d.slug], `${d.slug} : aucune traduction arabe`).toBeTruthy()
      expect(LEGAL_DOCS_AR[d.slug].sections.length, `${d.slug} : sections arabes vides`).toBeGreaterThan(0)
    }
  })

  it('le nombre de sections arabes égale le nombre de sections françaises', () => {
    for (const d of ALL) {
      const ar = LEGAL_DOCS_AR[d.slug]
      expect(ar.sections.length, `${d.slug} : ${ar.sections.length} sections AR / ${d.sections.length} FR`).toBe(d.sections.length)
    }
  })

  it('les ancres arabes sont identiques aux ancres françaises, dans le même ordre', () => {
    for (const d of ALL) {
      expect(LEGAL_DOCS_AR[d.slug].sections.map(s => s.id), `${d.slug} : ancres divergentes`)
        .toEqual(d.sections.map(s => s.id))
    }
  })

  it('le rendu arabe ne laisse aucun jeton non remplacé', () => {
    const ctx = ctxOf()
    for (const d of ALL) {
      const html = renderDocAr(d, ctx)!.html
      const leftover = html.match(/@@[A-Z_]+@@/g)
      expect(leftover, `${d.slug} (ar) : jetons non remplacés ${leftover}`).toBeNull()
    }
  })

  it('le texte arabe est réellement arabe, pas du français recopié', () => {
    for (const d of ALL) {
      const ar = LEGAL_DOCS_AR[d.slug]
      expect(ar.title, `${d.slug} : titre arabe absent`).toMatch(/[\u0600-\u06FF]/)
      for (const s of ar.sections) {
        // Chaque titre de section doit contenir des caractères arabes : c'est le signe
        // minimal qu'une section n'a pas été laissée en français par mégarde.
        expect(s.title, `${d.slug} / ${s.id} : titre non arabe`).toMatch(/[\u0600-\u06FF]/)
        expect(s.html.length, `${d.slug} / ${s.id} : corps arabe vide`).toBeGreaterThan(50)
      }
    }
  })

  it('les listes arabes sont équilibrées (ul/ol)', () => {
    const ctx = ctxOf()
    for (const d of ALL) {
      const html = renderDocAr(d, ctx)!.html
      const open = (html.match(/<(ul|ol)\b/g) || []).length
      const close = (html.match(/<\/(ul|ol)>/g) || []).length
      expect(open, `${d.slug} (ar) : ${open} ouvertes / ${close} fermées`).toBe(close)
    }
  })

  it('aucune revendication d’immatriculation d’entreprise en arabe non plus', () => {
    const html = renderDocAr(ALL.find(d => d.slug === 'mentions-legales')!, ctxOf())!.html
    // Le texte doit EXPLIQUER l'absence de ces numéros, jamais les afficher comme s'ils existaient.
    expect(html).toMatch(/سجل وطني للمؤسسات/)
    expect(html).not.toMatch(/<b>[^<]*سجل وطني للمؤسسات[^<]*<\/b>\s*:/)
  })

  it('la gratuité est affirmée en arabe, sans prix ni taxe', () => {
    const html = renderDocAr(ALL.find(d => d.slug === 'cgv')!, ctxOf())!.html
    expect(html).toMatch(/مجانًا/)
    expect(html).not.toMatch(/\d+\s*(دينار|DT|TND)/)
    expect(html).not.toMatch(/ر\.م\.أ|TVA/)
  })

  it('la date d’effet arabe correspond à la même version', () => {
    const html = renderDocAr(ALL.find(d => d.slug === 'conditions')!, ctxOf())!.html
    expect(html).toContain(LEGAL_VERSION)
  })

  it('une information manquante est signalée en arabe, jamais laissée en français', () => {
    const ctx = ctxOf({ LEGAL_OWNER: '', LEGAL_ADDRESS: '', LEGAL_PHONE: '' })
    const html = renderDocAr(ALL.find(d => d.slug === 'mentions-legales')!, ctx)!.html
    expect(html).toMatch(/غير مذكور/)
    // Le repli français ne doit pas apparaître au milieu des coordonnées arabes.
    expect(html).not.toMatch(/adresse de contact à compléter/)
    expect(html).not.toMatch(/facultatif — non communiqué/)
  })

  it('un document sans traduction renvoie null plutôt qu’un repli trompeur', () => {
    const inconnu = { ...ALL[0], slug: 'document-inexistant' }
    expect(renderDocAr(inconnu as any, ctxOf())).toBeNull()
  })
})

describe('F80 — acceptation exigée pour créer un compte', () => {
  it('la version des textes est datée et non vide', () => {
    expect(LEGAL_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('l’inscription sans acceptation est refusée avec un code explicite', async () => {
    const app: any = (await import('../src/routes/auth')).default
    const r = await app.request('/api/auth/signup', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test', email: 't@t.test', password: 'motdepasse123', role: 'parent' })
    }, ENV)
    expect(r.status).toBe(400)
    const body: any = await r.json()
    expect(body.code).toBe('consent_required')
  })

  it('une acceptation explicite franchit le contrôle (le refus suivant porte sur autre chose)', async () => {
    const app: any = (await import('../src/routes/auth')).default
    const r = await app.request('/api/auth/signup', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      // mot de passe trop court : on vérifie que ce n'est PLUS le consentement qui bloque
      body: JSON.stringify({ name: 'Test', email: 't@t.test', password: 'court', role: 'parent', terms_accepted: true })
    }, ENV)
    const body: any = await r.json()
    expect(body.code).not.toBe('consent_required')
    expect(String(body.error)).toMatch(/8 caractères/)
  })

  it('le départ OAuth transporte l’acceptation dans le state signé', async () => {
    const app: any = (await import('../src/routes/auth')).default
    const { verify } = await import('hono/jwt')
    const start = await app.request('/api/auth/google?role=parent&terms=1', { redirect: 'manual' }, ENV)
    const state = new URL(start.headers.get('Location')!).searchParams.get('state')!
    const st: any = await verify(state, ENV.JWT_SECRET, 'HS256')
    expect(st.terms).toBe(1)
  })

  it('sans acceptation, le state ne prétend pas qu’elle existe', async () => {
    const app: any = (await import('../src/routes/auth')).default
    const { verify } = await import('hono/jwt')
    const start = await app.request('/api/auth/google?role=parent', { redirect: 'manual' }, ENV)
    const state = new URL(start.headers.get('Location')!).searchParams.get('state')!
    const st: any = await verify(state, ENV.JWT_SECRET, 'HS256')
    expect(st.terms).toBe(0)
  })
})
