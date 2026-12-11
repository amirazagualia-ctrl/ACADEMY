// F87 — thème Almourabi : deux propriétés qu'aucun écran ne révélerait.
//
// (1) PARITÉ DES TABLES DE COULEURS
//     Le script anti-flash du <head> doit s'exécuter AVANT la première peinture
//     pour éviter un clignotement bleu → turquoise. Un script inline est le seul
//     moyen d'y parvenir, ce qui oblige à dupliquer les teintes dans
//     src/routes/pages.ts alors que la source qui fait foi est
//     public/static/theme-palettes.js.
//     Sans ce test, la duplication dérive à la première palette ajoutée : la
//     page s'afficherait dans une couleur puis basculerait définitivement dans
//     une autre, sans aucune erreur nulle part.
//
// (2) ÉTANCHÉITÉ DE LA FEUILLE DE THÈME
//     Le fichier fourni par l'établissement redéfinissait `body`, `a`, `h1`,
//     `.btn`, `.card` SANS portée. Copié tel quel, il repeignait toute la
//     plateforme et rendait impossible le retour à la charte de l'école.
//     Le test vérifie que CHAQUE sélecteur de theme-almourabi.css porte
//     `[data-palette="almourabi"]` : c'est ce qui garantit qu'une palette
//     « Rahma Academy » reste intacte et sélectionnable.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(__dirname, '..')
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8')

// ---------- (1) parité des couleurs ----------

/** Table du script anti-flash : `nom:['#prim','#acc','#dark']` */
function inlinePalettes(): Record<string, string[]> {
  const src = read('src/routes/pages.ts')
  const block = src.match(/var PAL=\{([\s\S]*?)\};/)
  if (!block) throw new Error('Table PAL introuvable dans src/routes/pages.ts')
  const out: Record<string, string[]> = {}
  const re = /(\w+):\s*\[\s*'(#[0-9a-fA-F]{6})'\s*,\s*'(#[0-9a-fA-F]{6})'\s*,\s*'(#[0-9a-fA-F]{6})'\s*\]/g
  let m: RegExpExecArray | null
  while ((m = re.exec(block[1])) !== null) out[m[1]] = [m[2], m[3], m[4]].map((c) => c.toLowerCase())
  return out
}

/** Table de référence : `nom: { fr, ar, hint, primary, accent, dark }` */
function canonicalPalettes(): Record<string, string[]> {
  const src = read('public/static/theme-palettes.js')
  const out: Record<string, string[]> = {}
  const re = /(\w+):\s*\{\s*\n\s*fr:\s*'[^']*',\s*ar:\s*'[^']*',\s*hint:\s*'[^']*',\s*\n\s*primary:\s*'(#[0-9a-fA-F]{6})',\s*accent:\s*'(#[0-9a-fA-F]{6})',\s*dark:\s*'(#[0-9a-fA-F]{6})'/g
  let m: RegExpExecArray | null
  while ((m = re.exec(src)) !== null) out[m[1]] = [m[2], m[3], m[4]].map((c) => c.toLowerCase())
  return out
}

describe('F87 — parité des palettes (script anti-flash ↔ theme-palettes.js)', () => {
  it('les deux tables contiennent exactement les mêmes palettes', () => {
    expect(Object.keys(inlinePalettes()).sort()).toEqual(Object.keys(canonicalPalettes()).sort())
  })

  it('chaque palette a les mêmes trois couleurs des deux côtés', () => {
    const a = inlinePalettes()
    const b = canonicalPalettes()
    for (const k of Object.keys(b)) expect({ [k]: a[k] }).toEqual({ [k]: b[k] })
  })

  it('« almourabi » est la première palette proposée et porte les teintes du fichier fourni', () => {
    const b = canonicalPalettes()
    expect(b.almourabi).toEqual(['#0c987b', '#f9c623', '#12353a'])
    // L'ordre compte : c'est celui du sélecteur de palettes dans Réglages.
    expect(Object.keys(b)[0]).toBe('almourabi')
  })

  it('la charte historique reste disponible en palette optionnelle', () => {
    expect(canonicalPalettes().rahma).toEqual(['#1d4ed8', '#f59e0b', '#000612'])
  })
})

// ---------- (2) étanchéité de la feuille de thème ----------

describe('F87 — theme-almourabi.css ne peut pas repeindre l’application hors de son thème', () => {
  const css = read('public/static/theme-almourabi.css')

  /** Sélecteurs de toutes les règles, hors at-rules (@media, @keyframes).
      Analyse par blocs et non ligne par ligne : une règle groupée s'écrit sur
      plusieurs lignes (« sel1, » puis « sel2 { »), et un parseur ligne à ligne
      ne voit alors que le dernier sélecteur du groupe — il validerait donc
      l'étanchéité d'un groupe sans avoir regardé les autres membres. */
  function selectors(): string[] {
    // Commentaires retirés : leur contenu cite des sélecteurs sans portée
    // (« l'original redéfinissait body, a, h1 ») qui fausseraient l'analyse.
    const clean = css.replace(/\/\*[\s\S]*?\*\//g, '')
    const out: string[] = []
    for (const block of clean.split('}')) {
      const i = block.lastIndexOf('{')
      if (i === -1) continue
      const head = block.slice(0, i).trim()
      if (!head || head.startsWith('@')) continue
      for (const sel of head.split(',')) {
        const s = sel.trim()
        if (!s) continue
        if (s.startsWith('from') || s.startsWith('to') || /^\d+%$/.test(s)) continue
        out.push(s)
      }
    }
    return out
  }

  it('contient des règles (le test ne peut pas passer à vide)', () => {
    expect(selectors().length).toBeGreaterThan(50)
  })

  it('chaque sélecteur est porté par html[data-palette="almourabi"]', () => {
    const bad = selectors().filter((s) => !s.includes('[data-palette="almourabi"]'))
    expect(bad).toEqual([])
  })

  it('ne redéfinit jamais body, a ou les titres sans portée', () => {
    // Ces sélecteurs nus, s'ils existaient, écraseraient toute la plateforme
    // et rendraient la charte de l'école inapplicable.
    for (const bare of ['body', 'a', 'h1', 'h2', 'h3', '.btn', '.card', '.input']) {
      expect(selectors()).not.toContain(bare)
    }
  })

  it('décline le mode sombre avec la même portée', () => {
    // html.dark[data-palette="almourabi"] — le thème doit survivre la nuit.
    expect(css).toContain('html.dark[data-palette="almourabi"]')
  })
})
