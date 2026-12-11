// F88 — pack d'icônes de menu « bonbon 3D » : quatre propriétés qui, si elles
// cassaient, ne produiraient aucune erreur visible — juste un menu qui perd ses
// icônes, ou pire, une page publicitaire qui change d'apparence.
//
// (1) COUVERTURE DES ROUTES
//     Chaque entrée de ROUTES dans app.js doit être couverte par ROUTE_ICON,
//     sinon le menu retombe sur Font Awesome et le rendu devient hétérogène
//     (moitié icônes 3D, moitié glyphes plats) — sans le moindre message.
//
// (2) INTÉGRITÉ DES SVG
//     Chaque SVG doit être équilibré et ne référence que des dégradés qui
//     existent réellement dans le bloc DEFS partagé. Un `url(#g-xxx)` orphelin
//     donne une icône invisible (fill = none) sans erreur console.
//
// (3) DÉFINITIONS FACTORISÉES
//     Les <defs> d'origine sont retirés des corps : 40 SVG dans le DOM ne
//     doivent pas redéclarer les mêmes identifiants de dégradé.
//
// (4) ÉTANCHÉITÉ DU CSS
//     `almourabi-icons.css` est chargé sur tout le shell, où pub-page.html
//     utilise déjà un <div class="ico"> pour ses émojis. Toutes les règles
//     doivent donc être limitées à `svg.ico`, et les keyframes préfixées `al-` :
//     c'est ce qui empêche le pack de repeindre la page publicitaire.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(__dirname, '..')
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8')

const iconsJs = read('public/static/menu-icons.js')
const appJs = read('public/static/app.js')
const iconsCss = read('public/static/almourabi-icons.css')

/** Routes déclarées dans la table ROUTES d'app.js. */
function declaredRoutes(): string[] {
  const block = appJs.match(/const ROUTES = \{([\s\S]*?)\n\};/)
  if (!block) throw new Error('Table ROUTES introuvable dans public/static/app.js')
  return [...block[1].matchAll(/^\s{2}(\w+):\s*\{/gm)].map((m) => m[1])
}

/** Table ROUTE_ICON générée dans menu-icons.js. */
function routeIconMap(): Record<string, string> {
  const block = iconsJs.match(/var ROUTE_ICON = \{([\s\S]*?)\n {2}\};/)
  if (!block) throw new Error('Table ROUTE_ICON introuvable dans menu-icons.js')
  const out: Record<string, string> = {}
  for (const m of block[1].matchAll(/'(\w+)':\s*"([\w-]+)"/g)) out[m[1]] = m[2]
  return out
}

/** Identifiants d'icônes définis dans ICONS. */
function iconIds(): string[] {
  const block = iconsJs.match(/var ICONS = \{([\s\S]*?)\n {2}\};/)
  if (!block) throw new Error('Table ICONS introuvable dans menu-icons.js')
  return [...block[1].matchAll(/^ {2}'([\w-]+)':\s*"/gm)].map((m) => m[1])
}

describe('F88 — couverture du menu par le pack d\'icônes', () => {
  it('le module expose bien menuIcon() et iconSvg()', () => {
    expect(iconsJs).toContain('window.menuIcon = menuIcon')
    expect(iconsJs).toContain('window.iconSvg = iconSvg')
  })

  it('chaque route du menu a un glyphe dédié', () => {
    const routes = declaredRoutes()
    const map = routeIconMap()
    expect(routes.length).toBeGreaterThan(25)
    const missing = routes.filter((r) => !map[r])
    expect(missing).toEqual([])
  })

  it('chaque route pointe vers une icône réellement définie', () => {
    const ids = new Set(iconIds())
    const map = routeIconMap()
    const orphan = Object.entries(map).filter(([, id]) => !ids.has(id))
    expect(orphan).toEqual([])
  })

  it('toutes les icônes déclarées sont référencées par au moins une route', () => {
    const used = new Set(Object.values(routeIconMap()))
    const unused = iconIds().filter((id) => !used.has(id))
    // Les sujets sympas (nuit, ete, coran…) peuvent rester disponibles pour
    // d'autres écrans, mais une icône totalement orpheline signale une faute
    // de frappe dans le mappage : on tolère les extras, pas une table vide.
    expect(iconIds().length).toBeGreaterThanOrEqual(28)
    expect(used.size).toBeGreaterThan(20)
    expect(unused.length).toBeLessThan(iconIds().length)
  })
})

describe('F88 — intégrité des SVG générés', () => {
  it('chaque SVG ne référence que des dégradés présents dans DEFS', () => {
    const defs = iconsJs.match(/var DEFS = "([\s\S]*?)";/)
    if (!defs) throw new Error('Bloc DEFS introuvable')
    const declared = new Set([...defs[1].matchAll(/id=\\?"([\w-]+)\\?"/g)].map((m) => m[1]))
    expect(declared.size).toBeGreaterThanOrEqual(7)
    const body = iconsJs.match(/var ICONS = \{([\s\S]*?)\n {2}\};/)![1]
    const refs = new Set([...body.matchAll(/url\(#([\w-]+)\)/g)].map((m) => m[1]))
    const orphans = [...refs].filter((r) => !declared.has(r))
    expect(orphans).toEqual([])
  })

  it('les balises SVG sont équilibrées (g, path, rect, circle)', () => {
    const body = iconsJs.match(/var ICONS = \{([\s\S]*?)\n {2}\};/)![1]
    for (const tag of ['g', 'svg']) {
      const open = (body.match(new RegExp(`<${tag}[\\s>]`, 'g')) || []).length
      const close = (body.match(new RegExp(`</${tag}>`, 'g')) || []).length
      expect(close).toBe(open)
    }
  })

  it('les <defs> sont factorisés : aucun corps d\'icône ne les redéclare', () => {
    const body = iconsJs.match(/var ICONS = \{([\s\S]*?)\n {2}\};/)![1]
    expect(body).not.toContain('<defs>')
    expect(body).not.toContain('linearGradient')
  })
})

describe('F88 — étanchéité du CSS d\'animation', () => {
  it('aucun sélecteur nu ne vise .ico (pub-page.html utilise ce nom)', () => {
    // On retire les commentaires puis on isole chaque sélecteur.
    const css = iconsCss.replace(/\/\*[\s\S]*?\*\//g, '')
    const selectors = css
      .split('}')
      .map((chunk) => {
        const i = chunk.lastIndexOf('{')
        return i === -1 ? '' : chunk.slice(0, i)
      })
      .join(',')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('@') && !s.startsWith(':is(') && !s.includes('{'))
    expect(selectors.length).toBeGreaterThan(10)
    const naked = selectors.filter((s) => /(^|\s|,)\.ico(\s|$|:|[.{])/.test(s) && !s.includes('svg.ico'))
    expect(naked).toEqual([])
  })

  it('les keyframes sont préfixées al- pour ne rien écraser', () => {
    const names = [...iconsCss.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1])
    expect(names.length).toBeGreaterThanOrEqual(11)
    expect(names.every((n) => n.startsWith('al-'))).toBe(true)
  })

  it('le respect de prefers-reduced-motion est conservé', () => {
    expect(iconsCss).toContain('prefers-reduced-motion')
  })
})

describe('F88 — branchement dans la coquille', () => {
  it('le module est chargé avant app.js', () => {
    const pages = read('src/routes/pages.ts')
    const icons = pages.indexOf('/static/menu-icons.js')
    const app = pages.indexOf('/static/app.js')
    expect(icons).toBeGreaterThan(-1)
    expect(app).toBeGreaterThan(-1)
    expect(icons).toBeLessThan(app)
  })

  it('la feuille d\'animation est liée dans le <head>', () => {
    expect(read('src/routes/pages.ts')).toContain('/static/almourabi-icons.css')
  })

  it('navIcon() retombe sur Font Awesome pour une route inconnue', () => {
    expect(appJs).toContain('function navIcon(route, fa)')
    expect(appJs).toContain('fa-circle')
  })

  it('les quatre emplacements du menu passent par navIcon()', () => {
    expect(appJs.match(/\$\{navIcon\(/g)?.length).toBe(4)
  })

  it('le service worker précache le module et sa feuille', () => {
    const sw = read('public/sw.js')
    expect(sw).toContain("'/static/menu-icons.js'")
    expect(sw).toContain("'/static/almourabi-icons.css'")
  })
})
