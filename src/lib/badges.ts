// F84 — badges d'EFFORT (purement symboliques).
//
// PRINCIPE DE CONCEPTION — à lire avant de modifier un seuil
// Un badge ne récompense JAMAIS un niveau absolu (« 16/20 en maths »). Il récompense
// un COMPORTEMENT : venir, rendre, essayer, recommencer, progresser. Trois raisons :
//   1. un badge de niveau humilie les élèves faibles et ne dit rien du travail fourni ;
//   2. il pousserait à la comparaison entre élèves — exactement ce qu'on a refusé ;
//   3. il transformerait l'école en course au classement.
// Corollaire : aucune fonction de ce fichier ne retourne un rang, un total de points
// ou une moyenne servant à classer. `badgeProgress` dit « 7 sur 10 exercices »,
// jamais « 3e de la classe ». Si un futur besoin de classement apparaît, il devra
// être écrit AILLEURS — pas ici.
//
// Deuxième conséquence : ces fonctions sont PURES (aucun accès réseau ni base).
// C'est ce qui permet de les tester et de garantir que la règle d'attribution ne
// dépend ni d'un fuseau horaire, ni d'un ordre d'arrivée des lignes SQL.

// ---------------------------------------------------------------- signaux

/** Tout ce dont le calcul a besoin, déjà agrégé par la route (aucune requête ici). */
export type BadgeSignals = {
  /** Nombre total de traces d'activité (notes + présences + dépôts + exercices terminés). */
  activityTotal: number
  /** Meilleure série de jours d'école consécutifs avec présence (retard inclus). */
  bestPresentStreak: number
  /** Nombre de mois calendaires terminés sans aucune absence ni retard. */
  cleanMonths: number
  /** Exercices / situations terminés (items de progression avec un score > 0). */
  exerciseItemsDone: number
  /** Devoirs rendus avant l'échéance. */
  onTimeSubmissions: number
  /** Reprises réussies : un même exercice retenté au moins 3 fois, réussi à 60 % ou plus. */
  retryRecoveries: number
  /** Paires de notes consécutives (même matière) en hausse d'au moins 10 points de %. */
  improvedPairs: number
  /** Nombre de matières distinctes où l'élève a au moins une note. */
  distinctSubjectsGraded: number
}

export function emptySignals(): BadgeSignals {
  return {
    activityTotal: 0, bestPresentStreak: 0, cleanMonths: 0, exerciseItemsDone: 0,
    onTimeSubmissions: 0, retryRecoveries: 0, improvedPairs: 0, distinctSubjectsGraded: 0
  }
}

// ---------------------------------------------------------------- catalogue

export const BADGE_CODES = [
  'premier_pas', 'serie_presence', 'assidu_mois', 'curieux',
  'applique', 'perseverant', 'progression', 'explorateur'
] as const
export type BadgeCode = typeof BADGE_CODES[number]

export type BadgeDef = {
  code: BadgeCode
  label: string
  icon: string          // emoji : lisible sans police d'icônes, et imprimable
  family: 'assiduite' | 'travail' | 'entrainement' | 'progression'
  /** Ce que l'élève doit FAIRE — jamais un niveau à atteindre. */
  hint: string
  signal: keyof BadgeSignals
  target: number
  unit: string          // « jours », « exercices », « devoirs », « mois », « matières »
}

// Seuils volontairement BAS : un badge inaccessible ne motive personne. Ils sont
// exprès « atteignables en quelques semaines » — un élève doit pouvoir en gagner un
// dans son premier mois, sans quoi le dispositif est mort à l'usage.
export const BADGE_CATALOG: Record<BadgeCode, BadgeDef> = {
  premier_pas: {
    code: 'premier_pas', label: 'Premier pas', icon: '🌱', family: 'travail',
    hint: 'Une première trace de travail : une note, une présence, un devoir ou un exercice.',
    signal: 'activityTotal', target: 1, unit: 'activité'
  },
  serie_presence: {
    code: 'serie_presence', label: 'Série de présence', icon: '🔥', family: 'assiduite',
    hint: 'Venir 5 jours d’école de suite sans manquer.',
    signal: 'bestPresentStreak', target: 5, unit: 'jours'
  },
  assidu_mois: {
    code: 'assidu_mois', label: 'Assidu du mois', icon: '🎯', family: 'assiduite',
    hint: 'Un mois entier sans une seule absence ni un seul retard.',
    signal: 'cleanMonths', target: 1, unit: 'mois'
  },
  curieux: {
    code: 'curieux', label: 'Curieux', icon: '📚', family: 'entrainement',
    hint: 'Terminer 10 exercices ou situations d’entraînement.',
    signal: 'exerciseItemsDone', target: 10, unit: 'exercices'
  },
  applique: {
    code: 'applique', label: 'Appliqué', icon: '✍️', family: 'travail',
    hint: 'Rendre 5 devoirs avant la date limite.',
    signal: 'onTimeSubmissions', target: 5, unit: 'devoirs'
  },
  perseverant: {
    code: 'perseverant', label: 'Persévérant', icon: '🏅', family: 'entrainement',
    hint: 'Reprendre un exercice difficile jusqu’à le réussir.',
    signal: 'retryRecoveries', target: 1, unit: 'reprise'
  },
  progression: {
    code: 'progression', label: 'En progrès', icon: '📈', family: 'progression',
    hint: 'Faire mieux que la fois précédente, deux fois de suite.',
    signal: 'improvedPairs', target: 2, unit: 'progrès'
  },
  explorateur: {
    code: 'explorateur', label: 'Explorateur', icon: '🧭', family: 'progression',
    hint: 'Travailler dans 4 matières différentes.',
    signal: 'distinctSubjectsGraded', target: 4, unit: 'matières'
  }
}

// ---------------------------------------------------------------- évaluation

export type BadgeStatus = {
  code: BadgeCode
  label: string
  icon: string
  family: BadgeDef['family']
  hint: string
  earned: boolean
  current: number       // valeur atteinte, plafonnée à `target`
  target: number
  unit: string
  /** 0 → 100, pour la barre de progression. */
  percent: number
}

/** Statut de chaque badge pour un jeu de signaux. Aucun classement, aucun total de points. */
export function badgeProgress(s: BadgeSignals): BadgeStatus[] {
  return BADGE_CODES.map((code) => {
    const d = BADGE_CATALOG[code]
    const raw = Math.max(0, Number(s[d.signal]) || 0)
    const current = Math.min(raw, d.target)
    return {
      code, label: d.label, icon: d.icon, family: d.family, hint: d.hint,
      earned: raw >= d.target,
      current,
      target: d.target,
      unit: d.unit,
      percent: d.target > 0 ? Math.min(100, Math.round((current / d.target) * 100)) : 0
    }
  })
}

/** Codes mérités — sert à la synchronisation en base. */
export function earnedCodes(s: BadgeSignals): BadgeCode[] {
  return badgeProgress(s).filter((b) => b.earned).map((b) => b.code)
}

export function badgeCount(s: BadgeSignals): { earned: number; total: number } {
  const all = badgeProgress(s)
  return { earned: all.filter((b) => b.earned).length, total: all.length }
}

/** Le code est-il connu ? (défense contre une valeur bricolée côté client) */
export function isBadgeCode(v: any): v is BadgeCode {
  return typeof v === 'string' && (BADGE_CODES as readonly string[]).includes(v)
}

// ---------------------------------------------------------------- calculs élémentaires
// Chaque fonction est isolée pour être testée seule : une erreur sur la série de
// présence ne doit pas exiger de simuler toute la route.

/** Jour de la semaine ISO : 1 = lundi … 7 = dimanche. */
function isoDay(d: Date): number { return d.getUTCDay() === 0 ? 7 : d.getUTCDay() }

function parseDay(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''))
  if (!m) return null
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
  return isNaN(d.getTime()) ? null : d
}

const dayKey = (d: Date) => d.toISOString().slice(0, 10)

/**
 * Meilleure série de jours d'école consécutifs.
 *
 * Règle : on ne considère que les jours où l'élève a un ENREGISTREMENT de présence.
 * Un jour ouvré sans enregistrement ROMPT la série (on ne suppose pas la présence).
 * Le week-end est neutre : il ne rompt pas la série et ne l'allonge pas.
 *
 * Pourquoi ne pas compter en jours calendaires : un élève présent vendredi et lundi
 * a une série continue ; compter en calendaire la casserait artificiellement.
 */
export function bestPresentStreak(presentDates: string[]): number {
  const set = new Set<string>()
  for (const raw of presentDates || []) { const d = parseDay(raw); if (d) set.add(dayKey(d)) }
  if (!set.size) return 0

  const days = [...set].sort()
  let best = 0
  let run = 0
  let prev: Date | null = null

  for (const key of days) {
    const cur = parseDay(key)!
    if (!prev) { run = 1; best = 1; prev = cur; continue }
    const gap = Math.round((cur.getTime() - prev.getTime()) / 86400000)
    // Continuité directe (gap = 1), ou gap franchi uniquement par des jours de week-end.
    // Le contrôle porte sur les jours INTERMÉDIAIRES, pas sur leurs extrémités :
    // jeudi → dimanche (gap 3) traverse le vendredi, jour d'école, donc la série est
    // rompue ; vendredi → lundi (gap 3) ne traverse que samedi et dimanche, donc elle
    // continue. Une première version testait la position de départ et validait à tort
    // jeudi → dimanche — c'est exactement le genre d'erreur qu'un test doit attraper.
    let onlyWeekend = gap > 1 && gap <= 3
    for (let i = 1; i < gap && onlyWeekend; i++) {
      const d = isoDay(new Date(prev.getTime() + i * 86400000))
      if (d !== 6 && d !== 7) onlyWeekend = false
    }
    if (gap === 1 || onlyWeekend) run += 1
    else run = 1 // trou ouvré : la série repart à 1 (ce jour compte déjà)
    if (run > best) best = run
    prev = cur
  }
  return best
}

/**
 * Nombre de mois calendaires TERMINÉS sans absence ni retard.
 *
 * Un mois n'est retenu que s'il est fini (on ne félicite pas le 3 du mois) et qu'il
 * contient au moins 8 enregistrements — sinon un mois de vacances, ou un mois où
 * l'appel n'a pas été fait, offrirait le badge pour rien.
 */
export function cleanMonths(rows: Array<{ date: string; status: string }>, today = new Date()): number {
  const byMonth = new Map<string, { total: number; dirty: number }>()
  for (const r of rows || []) {
    const d = parseDay(r?.date)
    if (!d) continue
    const key = dayKey(d).slice(0, 7)
    const acc = byMonth.get(key) || { total: 0, dirty: 0 }
    acc.total += 1
    if (r.status === 'absent' || r.status === 'retard') acc.dirty += 1
    byMonth.set(key, acc)
  }
  const curMonth = dayKey(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))).slice(0, 7)
  let n = 0
  for (const [key, acc] of byMonth) {
    if (key >= curMonth) continue          // mois en cours : pas encore jugé
    if (acc.total >= 8 && acc.dirty === 0) n += 1
  }
  return n
}

/**
 * Paires consécutives de notes en hausse dans une même matière.
 * Une « hausse » = au moins 10 points de pourcentage (2/20), pour ignorer le bruit
 * d'un 12,5 qui devient 12,75.
 */
export function improvedPairs(grades: Array<{ subject_id: any; score: any; max_score: any; created_at?: string }>): number {
  const bySubject = new Map<string, number[]>()
  const sorted = [...(grades || [])].sort((a, b) => String(a?.created_at || '').localeCompare(String(b?.created_at || '')))
  for (const g of sorted) {
    // max_score absent (NULL) ⇒ barème par défaut sur 20. max_score explicitement
    // nul ou négatif ⇒ ligne inexploitable, on l'ignore. Un `|| 20` ferait passer
    // un 0 pour un 20 et transformerait 99/0 en 495 % — le genre de note corrompue
    // qui décrocherait un badge de « progrès » totalement faux.
    const rawMax = g?.max_score
    const max = (rawMax === undefined || rawMax === null || rawMax === '') ? 20 : Number(rawMax)
    const score = Number(g?.score)
    if (!isFinite(score) || !isFinite(max) || max <= 0) continue
    const key = String(g?.subject_id ?? '∅')
    const arr = bySubject.get(key) || []
    arr.push(Math.round((score / max) * 1000) / 10) // en %
    bySubject.set(key, arr)
  }
  let pairs = 0
  for (const arr of bySubject.values()) {
    for (let i = 1; i < arr.length; i++) if (arr[i] - arr[i - 1] >= 10) pairs += 1
  }
  return pairs
}

/**
 * Exercices terminés + reprises réussies, à partir des trois cartes de progression
 * stockées dans `settings` (situations, math6, exercices AR).
 *
 * Formes acceptées : { score, max, stars, attempts } (situations),
 * { best, max, stars, attempts } (math6), { best, max, stars, attempts } (exercices).
 * On accepte `score` ou `best` : les trois écrans n'ont jamais eu la même forme, et
 * un badge qui ne compterait que l'un des trois serait invisible pour deux matières.
 */
export function progressStats(maps: any[]): { done: number; retryRecoveries: number } {
  let done = 0
  let retryRecoveries = 0
  for (const map of maps || []) {
    if (!map || typeof map !== 'object') continue
    for (const entry of Object.values(map)) {
      const e = entry as any
      if (!e || typeof e !== 'object') continue
      const best = Number(e.best ?? e.score) || 0
      const max = Number(e.max) || 0
      if (max <= 0) continue
      const ratio = best / max
      if (best > 0) done += 1
      // Reprise réussie : plusieurs tentatives, et le meilleur essai atteint 60 %.
      if (Number(e.attempts) >= 3 && ratio >= 0.6) retryRecoveries += 1
    }
  }
  return { done, retryRecoveries }
}

/** Devoirs rendus à temps. Un dépôt marqué en retard ne compte pas. */
export function onTimeCount(submissions: Array<{ is_late?: any; submitted_at?: string }>): number {
  return (submissions || []).filter((s) => s && !s.is_late && s.submitted_at).length
}

/** Assemble les signaux. Point d'entrée unique utilisé par la route — et par les tests. */
export function computeSignals(input: {
  grades?: Array<any>
  attendance?: Array<{ date: string; status: string }>
  submissions?: Array<{ is_late?: any; submitted_at?: string }>
  progressMaps?: any[]
  today?: Date
}): BadgeSignals {
  const grades = input.grades || []
  const attendance = input.attendance || []
  const submissions = input.submissions || []
  const progress = progressStats(input.progressMaps || [])

  const presentDates = attendance.filter((a) => a?.status === 'present' || a?.status === 'retard').map((a) => a.date)
  const subjects = new Set(grades.map((g) => String(g?.subject_id ?? '')).filter(Boolean))

  return {
    activityTotal: grades.length + attendance.length + submissions.length + progress.done,
    bestPresentStreak: bestPresentStreak(presentDates),
    cleanMonths: cleanMonths(attendance, input.today || new Date()),
    exerciseItemsDone: progress.done,
    onTimeSubmissions: onTimeCount(submissions),
    retryRecoveries: progress.retryRecoveries,
    improvedPairs: improvedPairs(grades),
    distinctSubjectsGraded: subjects.size
  }
}
