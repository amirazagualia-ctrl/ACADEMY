// F84 — badges : les règles d'attribution, testées sur des cas réels.
//
// Pourquoi ces tests et pas d'autres : la règle d'attribution est la SEULE chose
// qui donne un sens au dispositif. Une erreur ici n'a pas de symptôme visible —
// l'écran afficherait des badges plausibles mais faux, et personne ne s'en
// apercevrait. On teste donc trois familles de risque :
//   (a) la série de présence, où le week-end est le piège (lundi férié, jeudi → dimanche) ;
//   (b) le mois « propre », qui ne doit jamais féliciter un mois en cours ni un mois
//       où l'appel n'a pas été fait ;
//   (c) le contrat de conception : aucun total de points, aucun rang, et un badge
//       de régime qui ne peut pas devenir un classement.
import { describe, it, expect } from 'vitest'
import {
  BADGE_CATALOG, BADGE_CODES, bestPresentStreak, badgeProgress, earnedCodes,
  badgeCount, isBadgeCode, cleanMonths, improvedPairs, progressStats, onTimeCount,
  computeSignals, emptySignals
} from '../src/lib/badges'

describe('F84 — catalogue', () => {
  it('expose 8 badges, sans doublon', () => {
    expect(BADGE_CODES.length).toBe(8)
    expect(new Set(BADGE_CODES).size).toBe(8)
  })

  it('chaque badge a un libellé, une icône, une famille et une consigne non vides', () => {
    for (const code of BADGE_CODES) {
      const d = BADGE_CATALOG[code]
      expect(d.code).toBe(code)
      expect(d.label.length).toBeGreaterThan(2)
      expect(d.icon.length).toBeGreaterThan(0)
      expect(['assiduite', 'travail', 'entrainement', 'progression']).toContain(d.family)
      expect(d.hint.length).toBeGreaterThan(10)
      expect(d.target).toBeGreaterThan(0)
    }
  })

  it('aucun badge ne récompense un NIVEAU de note (contrat de conception)', () => {
    // Un badge dont le signal serait une moyenne ou un score serait un badge de
    // classement déguisé. On vérifie qu'aucune consigne ne promet une note.
    for (const code of BADGE_CODES) {
      const d = BADGE_CATALOG[code]
      expect(d.hint.toLowerCase()).not.toMatch(/\b(16|18|20\/20|moyenne|moyenne générale)\b/)
      expect(['activityTotal', 'bestPresentStreak', 'cleanMonths', 'exerciseItemsDone',
        'onTimeSubmissions', 'retryRecoveries', 'improvedPairs', 'distinctSubjectsGraded'])
        .toContain(d.signal)
    }
  })

  it('isBadgeCode refuse une valeur bricolée', () => {
    expect(isBadgeCode('premier_pas')).toBe(true)
    expect(isBadgeCode('badge_inventé')).toBe(false)
    expect(isBadgeCode('')).toBe(false)
    expect(isBadgeCode(null)).toBe(false)
  })
})

describe('F84 — badgeProgress', () => {
  it('sur des signaux vides : aucun badge, aucune division par zéro', () => {
    const p = badgeProgress(emptySignals())
    expect(p.length).toBe(8)
    expect(p.every((b) => b.earned === false)).toBe(true)
    expect(p.every((b) => b.percent === 0)).toBe(true)
    expect(p.every((b) => b.current === 0)).toBe(true)
  })

  it('plafonne la valeur atteinte à la cible (pas de 47/10)', () => {
    const p = badgeProgress({ ...emptySignals(), exerciseItemsDone: 47 }).find((b) => b.code === 'curieux')!
    expect(p.current).toBe(10)
    expect(p.target).toBe(10)
    expect(p.percent).toBe(100)
    expect(p.earned).toBe(true)
  })

  it('ne retourne jamais de rang ni de total de points', () => {
    const p = badgeProgress({ ...emptySignals(), activityTotal: 3 }) as any[]
    for (const b of p) {
      expect(b.rank).toBeUndefined()
      expect(b.points).toBeUndefined()
      expect(b.score).toBeUndefined()
      expect(b.leaderboard).toBeUndefined()
    }
  })

  it('earnedCodes et badgeCount sont cohérents entre eux', () => {
    const s = { ...emptySignals(), activityTotal: 1, bestPresentStreak: 5 }
    expect(earnedCodes(s).sort()).toEqual(['premier_pas', 'serie_presence'].sort())
    expect(badgeCount(s)).toEqual({ earned: 2, total: 8 })
  })
})

describe('F84 — série de présence (le week-end est le piège)', () => {
  it('cinq jours ouvrables consécutifs = série de 5', () => {
    expect(bestPresentStreak(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'])).toBe(5)
  })

  it('vendredi → lundi est continu (le week-end ne casse pas la série)', () => {
    // Vendredi 11/12, lundi 14/12, mardi 15/12.
    expect(bestPresentStreak(['2026-12-11', '2026-12-14', '2026-12-15'])).toBe(3)
  })

  it('jeudi → dimanche est ROMPU (le vendredi est un jour d’école non enregistré)', () => {
    // Régression : une première version validait ce cas à tort en testant la
    // position du jour de départ au lieu des jours traversés.
    expect(bestPresentStreak(['2026-12-10', '2026-12-13'])).toBe(1)
  })

  it('un jour ouvré manquant rompt la série', () => {
    expect(bestPresentStreak(['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-11'])).toBe(2)
  })

  it('une série longue entourée de trous garde la MEILLEURE valeur', () => {
    expect(bestPresentStreak([
      '2026-11-02', '2026-11-03',
      '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19'
    ])).toBe(4)
  })

  it('accepte les horodatages complets (Supabase renvoie parfois date + heure)', () => {
    expect(bestPresentStreak(['2026-12-07T00:00:00+01:00', '2026-12-08 00:00:00'])).toBe(2)
  })

  it('ignore les entrées illisibles au lieu de planter', () => {
    expect(bestPresentStreak(['pas-une-date', '', null as any, '2026-12-07'])).toBe(1)
    expect(bestPresentStreak([])).toBe(0)
  })

  it('les doublons ne gonflent pas la série', () => {
    expect(bestPresentStreak(['2026-12-07', '2026-12-07', '2026-12-08'])).toBe(2)
  })
})

describe('F84 — mois sans absence', () => {
  it('un mois terminé avec 12 présences et zéro absence compte', () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ date: `2026-01-${String(i + 5).padStart(2, '0')}`, status: 'present' }))
    expect(cleanMonths(rows, new Date('2026-12-05T00:00:00Z'))).toBe(1)
  })

  it('un mois en cours n’est jamais compté (on ne félicite pas le 3 du mois)', () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, '0')}`, status: 'present' }))
    expect(cleanMonths(rows, new Date('2026-12-15T00:00:00Z'))).toBe(0)
  })

  it('un mois avec appel incomplet (moins de 8 lignes) ne compte pas', () => {
    const rows = Array.from({ length: 5 }, (_, i) => ({ date: `2026-01-${String(i + 5).padStart(2, '0')}`, status: 'present' }))
    expect(cleanMonths(rows, new Date('2026-12-05T00:00:00Z'))).toBe(0)
  })

  it('un seul retard suffit à disqualifier le mois', () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ date: `2026-01-${String(i + 5).padStart(2, '0')}`, status: 'present' }))
    rows[3] = { date: '2026-01-09', status: 'retard' }
    expect(cleanMonths(rows, new Date('2026-12-05T00:00:00Z'))).toBe(0)
  })

  it('additionne plusieurs mois propres', () => {
    const mk = (m: string) => Array.from({ length: 10 }, (_, i) => ({ date: `${m}-${String(i + 2).padStart(2, '0')}`, status: 'present' }))
    expect(cleanMonths([...mk('2026-01'), ...mk('2026-02')], new Date('2026-12-05T00:00:00Z'))).toBe(2)
  })
})

describe('F84 — notes : progrès et matières', () => {
  const g = (subject_id: any, score: number, at: string, max_score = 20) => ({ subject_id, score, max_score, created_at: at })

  it('une hausse de 10 points de pourcentage compte, 2 points non', () => {
    expect(improvedPairs([g(1, 10, '2026-01-01'), g(1, 12, '2026-02-01')])).toBe(1)
    expect(improvedPairs([g(1, 10, '2026-01-01'), g(1, 11, '2026-02-01')])).toBe(0)
  })

  it('une baisse n’est pas un progrès', () => {
    expect(improvedPairs([g(1, 15, '2026-01-01'), g(1, 8, '2026-02-01')])).toBe(0)
  })

  it('ne compare pas des matières différentes entre elles', () => {
    expect(improvedPairs([g(1, 8, '2026-01-01'), g(2, 16, '2026-02-01')])).toBe(0)
  })

  it('respecte l’ordre chronologique, même si les lignes arrivent en désordre', () => {
    // 10 (janv) → 12 (févr) = progrès ; 12 → 15 (mars) = encore un progrès ⇒ 2.
    expect(improvedPairs([g(1, 15, '2026-03-01'), g(1, 10, '2026-01-01'), g(1, 12, '2026-02-01')])).toBe(2)
  })

  it('normalise sur max_score (une note sur 10 n’est pas une contre-performance)', () => {
    // 5/10 (50 %) puis 12/20 (60 %) : +10 points de pourcentage ⇒ progrès.
    expect(improvedPairs([g(1, 5, '2026-01-01', 10), g(1, 12, '2026-02-01', 20)])).toBe(1)
  })

  it('ignore les notes inexploitables', () => {
    expect(improvedPairs([g(1, NaN as any, '2026-01-01'), g(1, 10, '2026-02-01'), g(1, 99, '2026-03-01', 0)])).toBe(0)
  })
})

describe('F84 — entraînement (progressions stockées dans settings)', () => {
  it('compte les items terminés et les reprises réussies', () => {
    const s = progressStats([
      { a: { score: 8, max: 10, attempts: 1 }, b: { score: 0, max: 10, attempts: 1 } },
      { c: { best: 6, max: 10, attempts: 3 } }
    ])
    expect(s.done).toBe(2)            // a et c (b a un score nul)
    expect(s.retryRecoveries).toBe(1) // c : 3 essais, 60 %
  })

  it('une reprise réussie exige au moins 3 tentatives', () => {
    expect(progressStats([{ x: { best: 9, max: 10, attempts: 2 } }]).retryRecoveries).toBe(0)
  })

  it('une reprise sous 60 % ne compte pas', () => {
    expect(progressStats([{ x: { best: 5, max: 10, attempts: 5 } }]).retryRecoveries).toBe(0)
  })

  it('accepte les trois formes (score / best) et ignore le bruit', () => {
    const s = progressStats([null, undefined, {}, 'nope' as any, { y: { best: 100, max: 100 } }])
    expect(s.done).toBe(1)
  })
})

describe('F84 — devoirs rendus à temps', () => {
  it('exclut les dépôts en retard et les lignes sans date', () => {
    expect(onTimeCount([
      { is_late: false, submitted_at: '2026-01-01' },
      { is_late: true, submitted_at: '2026-01-02' },
      { is_late: false, submitted_at: null as any },
      { is_late: false, submitted_at: '2026-01-03' }
    ])).toBe(2)
  })
})

describe('F84 — computeSignals', () => {
  it('assemble tous les signaux sans accès réseau', () => {
    const s = computeSignals({
      grades: [{ subject_id: 1, score: 10, max_score: 20, created_at: '2026-01-01' },
               { subject_id: 1, score: 14, max_score: 20, created_at: '2026-02-01' },
               { subject_id: 2, score: 12, max_score: 20, created_at: '2026-02-05' }],
      attendance: [{ date: '2026-12-07', status: 'present' }, { date: '2026-12-08', status: 'present' },
                   { date: '2026-12-09', status: 'present' }, { date: '2026-12-10', status: 'present' },
                   { date: '2026-12-11', status: 'present' }],
      submissions: [{ is_late: false, submitted_at: '2026-01-01' }],
      progressMaps: [{ a: { score: 8, max: 10, attempts: 1 } }],
      today: new Date('2026-12-20T00:00:00Z')
    })
    expect(s.bestPresentStreak).toBe(5)
    expect(s.exerciseItemsDone).toBe(1)
    expect(s.onTimeSubmissions).toBe(1)
    expect(s.improvedPairs).toBe(1)
    expect(s.distinctSubjectsGraded).toBe(2)
    expect(s.activityTotal).toBe(3 + 5 + 1 + 1)
  })

  it('survit à des entrées totalement absentes', () => {
    const s = computeSignals({})
    expect(s).toEqual(emptySignals())
  })

  it('les présences en retard comptent comme présence pour la série', () => {
    const s = computeSignals({
      attendance: [{ date: '2026-12-07', status: 'retard' }, { date: '2026-12-08', status: 'present' }]
    })
    expect(s.bestPresentStreak).toBe(2)
  })
})
