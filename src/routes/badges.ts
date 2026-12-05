// F84 — badges d'effort : routes de lecture et de synchronisation.
//
// DEUX PRINCIPES QUI EXPLIQUENT LA FORME DE CE FICHIER
//
// 1) Rien n'est saisi, tout est CALCULÉ. Il n'existe aucune route « décerner un
//    badge » : un badge ne peut pas être offert à la main, ni par un enseignant
//    bienveillant, ni par un administrateur pressé. C'est ce qui garantit qu'un
//    badge dit toujours quelque chose de vrai sur le travail de l'élève.
//
// 2) Un élève ne voit QUE ses badges. `GET /api/badges/mine` résout l'élève à
//    partir de la session (jamais d'un identifiant fourni par le client), et
//    `GET /api/badges/student/:id` vérifie l'appartenance avant de répondre.
//    Sans ce second contrôle, n'importe quel compte élève pourrait lire le
//    parcours d'un camarade — donnée personnelle, et matière à comparaison.
import { Hono } from 'hono'
import { getUser, linkedIds, teacherAssignedIds } from '../lib/auth'
import { badgeCount, badgeProgress, computeSignals, earnedCodes, isBadgeCode, BADGE_CATALOG, BADGE_CODES } from '../lib/badges'
import { getSettings, sb } from '../lib/supabase'
import type { Bindings } from '../types/bindings'

const app = new Hono<{ Bindings: Bindings }>()

// Les trois cartes de progression vivent dans `settings`, indexées par user_accounts.id
// (et non par student_id) : il faut donc retrouver les comptes rattachés à l'élève.
// Un élève peut avoir plusieurs comptes (le sien + ceux de ses parents).
async function linkedAccountIds(env: Bindings, studentId: number): Promise<number[]> {
  const direct = await sb(env, `user_accounts?or=(linked_student_id.eq.${studentId},linked_student_ids.cs.[${studentId}])&select=id`)
  if (direct.ok) return (direct.data || []).map((a: any) => Number(a.id)).filter(Boolean)
  // Repli (PostgREST ancien, opérateur cs indisponible) : filtrage côté Worker.
  const all = await sb(env, `user_accounts?role=in.(student,parent)&select=id,linked_student_id,linked_student_ids`)
  return (all.data || [])
    .filter((a: any) => Number(a.linked_student_id) === studentId || (Array.isArray(a.linked_student_ids) && a.linked_student_ids.map(Number).includes(studentId)))
    .map((a: any) => Number(a.id))
}

// Lit les données existantes et en déduit les signaux. Aucune écriture ici.
async function signalsForStudent(env: Bindings, studentId: number) {
  const [attendance, grades, subs, accountIds] = await Promise.all([
    sb(env, `attendance?student_id=eq.${studentId}&select=date,status&order=date.desc&limit=500`),
    sb(env, `grades?student_id=eq.${studentId}&select=subject_id,score,max_score,created_at&order=created_at.asc&limit=300`),
    sb(env, `homework_submissions?student_id=eq.${studentId}&select=is_late,submitted_at&limit=300`),
    linkedAccountIds(env, studentId)
  ])

  // Progression : union des cartes de tous les comptes rattachés à l'élève.
  let progressMaps: any[] = []
  if (accountIds.length) {
    const [situations, math6, exercices] = await Promise.all([
      getSettings(env, 'situations_progress'),
      getSettings(env, 'math6_progress'),
      getSettings(env, 'exercices_progress')
    ])
    for (const map of [situations, math6, exercices]) {
      for (const uid of accountIds) if (map && map[uid]) progressMaps.push(map[uid])
    }
  }

  return computeSignals({
    grades: grades.data || [],
    attendance: attendance.data || [],
    submissions: subs.data || [],
    progressMaps
  })
}

// Badges déjà enregistrés. `persisted:false` = migration 0025 non appliquée :
// l'écran fonctionne quand même (badges calculés), seule la date d'obtention manque.
async function storedBadges(env: Bindings, studentId: number) {
  const r = await sb(env, `student_badges?student_id=eq.${studentId}&select=code,earned_at,seen_at&order=earned_at.asc`)
  if (!r.ok) return { persisted: false, rows: [] as any[] }
  return { persisted: true, rows: r.data || [] }
}

/**
 * Enregistre les badges nouvellement mérités.
 * `resolution=ignore-duplicates` rend l'écriture idempotente : un badge déjà présent
 * n'est ni dupliqué, ni redaté (sa date de première obtention est préservée).
 */
async function persistEarned(env: Bindings, studentId: number, codes: string[]) {
  if (!codes.length) return { persisted: false as const, inserted: 0 }
  const r = await sb(env, 'student_badges?on_conflict=student_id,code', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
    body: JSON.stringify(codes.map((code) => ({ student_id: studentId, code })))
  })
  if (!r.ok) return { persisted: false as const, inserted: 0 }
  return { persisted: true as const, inserted: Array.isArray(r.data) ? r.data.length : 0 }
}

// Charge un élève et fusionne badges calculés + badges enregistrés.
async function badgesPayload(env: Bindings, studentId: number, opts: { sync?: boolean } = {}) {
  const [signals, stored, student] = await Promise.all([
    signalsForStudent(env, studentId),
    storedBadges(env, studentId),
    sb(env, `students?id=eq.${studentId}&select=id,first_name,last_name,level,class_name`)
  ])

  const computed = badgeProgress(signals)
  const earned = earnedCodes(signals)

  let persisted = stored.persisted
  if (opts.sync) {
    const res = await persistEarned(env, studentId, earned)
    if (res.persisted) persisted = true
    // Relecture pour obtenir les dates réelles d'obtention des badges tout juste créés.
    if (res.inserted > 0) { const again = await storedBadges(env, studentId); if (again.persisted) stored.rows = again.rows }
  }

  const byCode = new Map<string, { code: string; earned_at?: string | null; seen_at?: string | null }>(
    (stored.rows as any[]).map((r: any) => [String(r.code), r])
  )
  const today = new Date().toISOString()

  const items = computed.map((b) => {
    const row = byCode.get(b.code)
    return {
      ...b,
      earned_at: row?.earned_at || (b.earned ? today : null),
      seen_at: row?.seen_at || null,
      is_new: !!b.earned && !row?.seen_at
    }
  })

  const s = student.data?.[0]
  return {
    student: s ? { id: s.id, name: `${s.first_name} ${s.last_name}`.trim(), level: s.level, class_name: s.class_name } : null,
    badges: items,
    counts: { ...badgeCount(signals), unseen: items.filter((b) => b.is_new).length },
    // `persisted:false` est remonté volontairement : l'écran peut afficher une note
    // discrète plutôt que de laisser croire que les dates sont fiables.
    persisted,
    // Rappel explicite du contrat, affiché en bas de l'écran élève.
    symbolic: true
  }
}

// ---------- Mes badges (élève ou parent) ----------
// L'élève visé est celui de la session. Un parent sans enfant rattaché reçoit une
// liste vide explicite plutôt qu'une erreur : ce n'est pas une panne.
app.get('/api/badges/mine', async (c) => {
  const user = await getUser(c)
  if (!user) return c.json({ error: 'Non authentifié' }, 401)
  const ids = linkedIds(user)
  const requested = Number(c.req.query('student_id')) || null
  if (requested && !ids.includes(requested)) return c.json({ error: 'Accès refusé' }, 403)
  const studentId = requested || ids[0]
  if (!studentId) return c.json({ supported: true, student: null, badges: [], counts: { earned: 0, total: BADGE_CODES.length, unseen: 0 }, persisted: false, symbolic: true, message: 'Aucun élève rattaché à ce compte.' })
  const payload = await badgesPayload(c.env, studentId, { sync: true })
  return c.json({ supported: true, ...payload, students: ids })
})

// ---------- Badges d'un élève précis (staff, ou parent dûment rattaché) ----------
app.get('/api/badges/student/:id', async (c) => {
  const user = await getUser(c)
  if (!user) return c.json({ error: 'Non authentifié' }, 401)
  const studentId = Number(c.req.param('id'))
  if (!studentId) return c.json({ error: 'Identifiant invalide' }, 400)

  if (user.role === 'teacher') {
    // Un enseignant ne voit que les élèves qu'il a en charge (même règle que les devoirs).
    const assigned = await teacherAssignedIds(c.env, user)
    if (assigned !== null && !assigned.includes(studentId)) return c.json({ error: 'Accès refusé' }, 403)
  } else if (user.role !== 'admin') {
    if (!linkedIds(user).includes(studentId)) return c.json({ error: 'Accès refusé' }, 403)
  }

  const payload = await badgesPayload(c.env, studentId, { sync: user.role !== 'admin' })
  return c.json({ supported: true, ...payload })
})

// ---------- Catalogue (libellés, pas de secret) ----------
// Utilisé par l'écran pour afficher aussi les badges NON obtenus (le but à atteindre).
app.get('/api/badges/catalog', async (c) => {
  const user = await getUser(c)
  if (!user) return c.json({ error: 'Non authentifié' }, 401)
  return c.json({
    symbolic: true,
    items: BADGE_CODES.map((code) => {
      const d = BADGE_CATALOG[code]
      return { code, label: d.label, icon: d.icon, family: d.family, hint: d.hint, target: d.target, unit: d.unit }
    })
  })
})

// ---------- Marquer comme vus (efface la pastille « nouveau ») ----------
// Corps optionnel : { codes: [...] }. Sans `codes`, tous les badges non vus sont marqués.
app.post('/api/badges/seen', async (c) => {
  const user = await getUser(c)
  if (!user) return c.json({ error: 'Non authentifié' }, 401)
  const body = await c.req.json().catch(() => ({} as any))
  const ids = linkedIds(user)
  const studentId = Number(body?.student_id) || ids[0]
  if (!studentId) return c.json({ ok: false, reason: 'no_student' }, 200)
  if (!ids.includes(studentId) && user.role !== 'admin') return c.json({ error: 'Accès refusé' }, 403)

  const codes = Array.isArray(body?.codes) ? body.codes.filter(isBadgeCode) : []
  let q = `student_badges?student_id=eq.${studentId}&seen_at=is.null`
  if (codes.length) q += `&code=in.(${codes.join(',')})`
  const r = await sb(c.env, q, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ seen_at: new Date().toISOString() }) })
  // Table absente : rien à marquer, et ce n'est pas une erreur pour l'utilisateur.
  if (!r.ok) return c.json({ ok: false, persisted: false, updated: 0 })
  return c.json({ ok: true, persisted: true, updated: Array.isArray(r.data) ? r.data.length : 0 })
})

export default app
