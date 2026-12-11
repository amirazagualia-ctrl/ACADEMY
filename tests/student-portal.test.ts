// F89 — Portail élève adaptatif. Ces tests protègent les propriétés qui, si elles
// cassaient, ne produiraient AUCUNE erreur visible dans le navigateur :
//
// (1) ROUTES FANTÔMES
//     Un groupe de menu qui cite une route inexistante (faute de frappe) ne fait pas
//     planter l'application : `navGroupHtml` filtre les routes absentes de `routes` et
//     l'entrée disparaît silencieusement du menu. L'élève perd un écran sans le savoir.
//
// (2) REPLI DES ÉTABLISSEMENTS HORS TUNISIE
//     Le portail ne doit s'activer que pour le référentiel tunisien. Si la garde
//     sautait, un établissement marocain ou un centre de langues verrait son menu
//     traduit en vocabulaire enfantin — régression invisible mais réelle.
//
// (3) DENSITÉ ET GROS BOUTONS
//     Le primaire doit avoir des tuiles ; les cycles supérieurs ne doivent PAS en
//     avoir (un lycéen n'a pas besoin de gros boutons illustrés).
//
// (4) ÉTANCHÉITÉ DU CSS
//     La feuille est chargée sur toute la coquille. Toutes ses règles doivent être
//     préfixées par `body.sp-portal` (ou être des classes `.sp-*` propres), sinon
//     elle repeint les écrans adulte et, potentiellement, la page /pub.
//
// (5) ZÉRO GESTIONNAIRE INLINE
//     Le cliquet des 899 attributs `on*=` est exactement au plafond : ce fichier doit
//     passer par `data-act` uniquement.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import vm from 'node:vm'

const ROOT = join(__dirname, '..')
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8')

/** Charge student-portal.js dans un contexte simulé et renvoie window.SP. */
function loadPortal(globals: Record<string, any> = {}) {
  const win: any = { act: () => {} }
  const sandbox: any = {
    window: win,
    document: { body: { classList: { add() {}, remove() {} }, setAttribute() {} } },
    console,
    ...globals
  }
  sandbox.window.act = sandbox.window.act || (() => {})
  vm.runInNewContext(read('public/static/student-portal.js'), sandbox)
  return sandbox.window.SP
}

const TUNISIE = {
  preset: 'tunisie',
  cycles: [
    { key: 'primaire', label: 'Primaire' },
    { key: 'base', label: 'Base (Collège)' },
    { key: 'secondaire', label: 'Secondaire (Lycée)' }
  ],
  levels: [
    { code: '1AP', label: '1ère année primaire', cycle: 'primaire' },
    { code: '6AP', label: '6ème année primaire', cycle: 'primaire' },
    { code: '7AB', label: '7ème année de base', cycle: 'base' },
    { code: '4AS', label: '4ème année secondaire', cycle: 'secondaire' }
  ]
}

/** Extrait ROUTES d'app.js : { route: [roles] }. */
function appRoutes(): Record<string, string[]> {
  const src = read('public/static/app.js')
  const block = /const ROUTES = \{([\s\S]*?)\n\};/.exec(src)?.[1] || ''
  const out: Record<string, string[]> = {}
  for (const line of block.split('\n')) {
    const m = /^\s*([a-z]+):\s*\{[^}]*roles:\[([^\]]*)\]/.exec(line)
    if (m) out[m[1]] = m[2].split(',').map(s => s.trim().replace(/'/g, '')).filter(Boolean)
  }
  return out
}

describe('F89 — le portail ne cite que des routes réelles', () => {
  const SP: any = loadPortal({ SCHEME: TUNISIE })
  const routes = appRoutes()

  it('les trois cycles sont définis', () => {
    expect(Object.keys(SP.CYCLE_DEFS).sort()).toEqual(['base', 'primaire', 'secondaire'])
  })

  for (const cycle of ['primaire', 'base', 'secondaire']) {
    it(`${cycle} : chaque route existe et autorise le rôle student`, () => {
      const groups = SP.CYCLE_DEFS[cycle].groups
      const bad: string[] = []
      for (const g of groups) {
        for (const r of g.routes) {
          if (!routes[r]) bad.push(`${r} (inexistante)`)
          else if (!routes[r].includes('student')) bad.push(`${r} (n'autorise pas student)`)
        }
      }
      expect(bad, `routes invalides : ${bad.join(', ')}`).toEqual([])
    })

    it(`${cycle} : la barre mobile ne cite que des routes student`, () => {
      const bad = SP.CYCLE_DEFS[cycle].mobileTabs.filter((r: string) => !routes[r] || !routes[r].includes('student'))
      expect(bad).toEqual([])
    })

    it(`${cycle} : aucun groupe vide et aucun doublon de route`, () => {
      const seen: string[] = []
      for (const g of SP.CYCLE_DEFS[cycle].groups) {
        expect(g.routes.length, `groupe ${g.key} vide`).toBeGreaterThan(0)
        for (const r of g.routes) {
          expect(seen, `route ${r} présente deux fois`).not.toContain(r)
          seen.push(r)
        }
      }
    })
  }
})

describe('F89 — repli strict : aucun établissement hors Tunisie n\'est modifié', () => {
  it('preset maroc → aucun portail', () => {
    const SP: any = loadPortal({
      SCHEME: { preset: 'maroc', cycles: [{ key: 'primaire', label: 'Primaire' }], levels: [{ code: '1AP', label: 'x', cycle: 'primaire' }] },
      App: { user: { role: 'student', student_level: '1AP', student_cycle: 'primaire' } }
    })
    expect(SP.groups()).toBeNull()
    expect(SP.mobileTabs()).toBeNull()
    expect(SP.hero()).toBe('')
    expect(SP.levelFilter()).toBe('')
  })

  it('rôle adulte → aucun portail', () => {
    for (const role of ['admin', 'teacher', 'parent']) {
      const SP: any = loadPortal({ SCHEME: TUNISIE, App: { user: { role, student_level: '1AP', student_cycle: 'primaire' } } })
      expect(SP.groups(), role).toBeNull()
    }
  })

  it('niveau inconnu → aucun portail (jamais de cycle deviné)', () => {
    const SP: any = loadPortal({ SCHEME: TUNISIE, App: { user: { role: 'student', student_level: 'ZZZ' } } })
    expect(SP.groups()).toBeNull()
    expect(SP.cycle()).toBeNull()
  })

  it('schéma absent → aucun portail', () => {
    const SP: any = loadPortal({ App: { user: { role: 'student', student_level: '1AP' } } })
    expect(SP.groups()).toBeNull()
  })
})

describe('F89 — le cycle vient du niveau réel', () => {
  it('1AP → primaire (déduit du niveau, sans student_cycle)', () => {
    const SP: any = loadPortal({ SCHEME: TUNISIE, App: { user: { role: 'student', student_level: '1AP' } } })
    expect(SP.cycle()).toBe('primaire')
    expect(SP.density()).toBe('simple')
  })

  it('7AB → base', () => {
    const SP: any = loadPortal({ SCHEME: TUNISIE, App: { user: { role: 'student', student_level: '7AB' } } })
    expect(SP.cycle()).toBe('base')
    expect(SP.density()).toBe('medium')
  })

  it('4AS → secondaire', () => {
    const SP: any = loadPortal({ SCHEME: TUNISIE, App: { user: { role: 'student', student_level: '4AS' } } })
    expect(SP.cycle()).toBe('secondaire')
    expect(SP.density()).toBe('structured')
  })
})

describe('F89 — gros boutons illustrés réservés au primaire', () => {
  it('primaire : 4 tuiles, avec les 4 écrans demandés', () => {
    const SP: any = loadPortal({
      SCHEME: TUNISIE,
      LEVEL_LABELS: { '1AP': '1ère année primaire' },
      App: { user: { role: 'student', name: 'Ali Ben Salah', student_level: '1AP' } }
    })
    const html = SP.hero()
    expect(html).toContain('sp-tile')
    expect(html).toContain('Mes cours')
    expect(html).toContain('Mes exercices')
    expect(html).toContain('Mon emploi du temps')
    expect(html).toContain('Mes réussites')
    // data-act, jamais onclick
    expect(html).toContain('data-act="spGo"')
    expect(html).not.toMatch(/\bonclick=/)
  })

  it('base et secondaire : aucune tuile', () => {
    for (const lvl of ['7AB', '4AS']) {
      const SP: any = loadPortal({ SCHEME: TUNISIE, App: { user: { role: 'student', student_level: lvl } } })
      expect(SP.hero(), lvl).toBe('')
    }
  })
})

describe('F89 — filtrage des contenus par niveau', () => {
  it('un élève du portail filtre sur son niveau', () => {
    const SP: any = loadPortal({ SCHEME: TUNISIE, App: { user: { role: 'student', student_level: '6AP' } } })
    expect(SP.levelFilter()).toBe('6AP')
  })
  it('hors portail, aucun filtre imposé', () => {
    const SP: any = loadPortal({ SCHEME: TUNISIE, App: { user: { role: 'teacher', student_level: '6AP' } } })
    expect(SP.levelFilter()).toBe('')
  })
})

describe('F89 — étanchéité de la feuille de style', () => {
  const css = read('public/static/student-portal.css')
  // On retire commentaires et blocs @media pour n'inspecter que les sélecteurs.
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const selectors = stripped
    .split('}')
    .map(b => b.split('{')[0].trim())
    .filter(s => s && !s.startsWith('@'))
    .flatMap(s => s.split(',').map(x => x.trim()))
    .filter(Boolean)

  it('toute règle est confinée au portail', () => {
    const leaks = selectors.filter(sel => {
      if (sel.startsWith('body.sp-portal')) return false
      // Classes propres au portail (créées ici, présentes nulle part ailleurs),
      // y compris leurs variantes de teinte et leurs états (`:hover`, `:active`,
      // `:focus-visible`) : ces sélecteurs ne peuvent atteindre aucun autre écran
      // puisque la classe n'existe que dans le HTML produit par ce module.
      if (/^\.sp-[a-z-]+(:[a-z-]+)?$/.test(sel)) return false
      if (/^html\.dark\s+(body\.sp-portal|\.sp-)/.test(sel)) return false
      return true
    })
    expect(leaks, `sélecteurs non confinés : ${leaks.join(' | ')}`).toEqual([])
  })

  it('la densité ne cible que les trois cycles connus', () => {
    const cycles = [...css.matchAll(/body\.sp-portal\.sp-cycle-([a-z]+)/g)].map(m => m[1])
    for (const c of new Set(cycles)) expect(['primaire', 'base', 'secondaire']).toContain(c)
  })
})

describe('F89 — libellés COURTS de la barre du bas', () => {
  // Défaut trouvé au rendu réel : app.js découpait au premier espace
  // (« Cours & Documents » → « Cours »), si bien qu'au primaire « Mes cours » et
  // « Mes exercices » affichaient TOUS LES DEUX « Cours ». Deux onglets identiques :
  // l'enfant ne peut pas savoir lequel ouvrir.
  it('chaque onglet mobile a un libellé court non vide', () => {
    for (const cycle of ['primaire', 'base', 'secondaire']) {
      const level = cycle === 'primaire' ? '1AP' : cycle === 'base' ? '7AB' : '4AS'
      const SP: any = loadPortal({ SCHEME: TUNISIE, App: { user: { role: 'student', student_level: level } } })
      for (const route of SP.CYCLE_DEFS[cycle].mobileTabs) {
        const label = SP.tabLabel(route)
        expect(label, `${cycle} / ${route}`).toBeTruthy()
        expect(String(label).trim(), `${cycle} / ${route}`).not.toBe('')
      }
    }
  })

  it('les libellés courts sont distincts à l\'intérieur d\'un même cycle', () => {
    // C'est exactement la régression observée : deux onglets portaient le même texte.
    for (const cycle of ['primaire', 'base', 'secondaire']) {
      const level = cycle === 'primaire' ? '1AP' : cycle === 'base' ? '7AB' : '4AS'
      const SP: any = loadPortal({ SCHEME: TUNISIE, App: { user: { role: 'student', student_level: level } } })
      const labels = SP.CYCLE_DEFS[cycle].mobileTabs.map((r: string) => SP.tabLabel(r))
      expect(new Set(labels).size, `${cycle} : ${labels.join(' | ')}`).toBe(labels.length)
    }
  })

  it('un onglet très court reste lisible (pas de troncature par découpage)', () => {
    // Aucun libellé court ne doit contenir d'espace : la barre du bas n'a pas la place.
    for (const cycle of ['primaire', 'base', 'secondaire']) {
      const level = cycle === 'primaire' ? '1AP' : cycle === 'base' ? '7AB' : '4AS'
      const SP: any = loadPortal({ SCHEME: TUNISIE, App: { user: { role: 'student', student_level: level } } })
      for (const route of SP.CYCLE_DEFS[cycle].mobileTabs) {
        expect(SP.tabLabel(route)).not.toMatch(/\s/)
      }
    }
  })

  it('hors portail, aucun libellé court n\'est imposé (repli inchangé)', () => {
    const SP: any = loadPortal({
      SCHEME: { ...TUNISIE, preset: 'maroc' },
      App: { user: { role: 'student', student_level: '1AP' } }
    })
    expect(SP.tabLabel('courses')).toBe('')
    expect(SP.tabLabel('dashboard')).toBe('')
  })
})

describe('F89 — le fil d\'Ariane n\'est pas redondant', () => {
  // Défaut trouvé au rendu réel : l'accueil affichait « Mon espace / Mon espace »,
  // car le libellé du groupe et celui de la page étaient identiques.
  const src = read('public/static/app.js')

  it('le groupe n\'est affiché que s\'il diffère du libellé de la page', () => {
    expect(src).toMatch(/function crumbsHtml\(g, r\)/)
    expect(src).toMatch(/if \(!group \|\| group === here\) return ''/)
  })

  it('le fil d\'Ariane passe bien par crumbsHtml', () => {
    expect(src).toMatch(/\$\{crumbsHtml\(g, r\)\}/)
  })
})

describe('F89 — surface d\'injection', () => {
  it('aucun gestionnaire inline dans le module', () => {
    const src = read('public/static/student-portal.js')
    const inline = src.match(/\bon(?:click|change|input|submit|keydown|error|load)\s*=\s*["']/g) || []
    expect(inline).toEqual([])
  })
})
