// Routes telegram
// Extrait de src/index.tsx (Palier 2) — comportement et URLs inchangés.
import { Hono } from 'hono'
import { audit, getUser } from '../lib/auth'
import { getBrand } from '../lib/brand'
import { adminTelegramChats, getTelegramChats, healthNotify, refreshAdminChatsCache } from '../lib/notify'
import { getSettings, sb } from '../lib/supabase'
import { botPublic, clearTenantBot, getTenantBot, newWebhookSecret, saveTenantBot, tgApi } from '../lib/telegram-bot'
import { loadTenant, tenantCtx, tenantSlug } from '../lib/tenant'
import { normPhone } from '../lib/utils'
import type { Bindings } from '../types/bindings'

const app = new Hono<{ Bindings: Bindings }>()

// ---------- Telegram : webhook + configuration ----------
// Webhook appelé par Telegram quand un parent écrit au bot.
// F82 : avec un bot PAR établissement, Telegram appelle une URL par bot. L'établissement
// est donc désigné par `?t=<slug>` et le contexte est ouvert ici : la route est publique,
// aucun cookie ne peut le faire à notre place.
async function handleWebhook(c: any) {
  const bot = await getTenantBot(c.env)
  if (!bot.token) return c.json({ ok: true })

  // SECRET DE WEBHOOK. Sans ce contrôle, n'importe qui pourrait poster de fausses mises
  // à jour et lier son propre compte au numéro de téléphone d'un parent — donc recevoir
  // les alertes de ses enfants. Telegram renvoie le secret fourni à setWebhook.
  if (bot.secret) {
    const got = c.req.header('X-Telegram-Bot-Api-Secret-Token') || ''
    if (got !== bot.secret) return c.json({ ok: false, error: 'secret invalide' }, 403)
  }

  const update = await c.req.json().catch(() => ({}))
  const msg = update.message
  if (!msg?.chat?.id || !msg.text) return c.json({ ok: true })
  const chatId = String(msg.chat.id)
  const text = String(msg.text).trim()
  const reply = (t: string) => fetch(tgApi(bot.token, 'sendMessage'), {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: t, parse_mode: 'HTML' })
  })

  // /start → message d'accueil
  if (text.startsWith('/start')) {
    await reply(`🏫 <b>Bienvenue sur les notifications de ${(await getBrand(c.env)).name} !</b>\n\nPour recevoir les alertes concernant votre enfant (absences, notes, frais), envoyez simplement votre <b>numéro de téléphone</b> tel qu'enregistré à l'école.\n\nExemple : <code>52517581</code>`)
    return c.json({ ok: true })
  }

  // Sinon : on cherche le numéro dans les élèves
  const phone = normPhone(text)
  if (phone.length < 8) {
    await reply('❌ Numéro invalide. Envoyez votre numéro de téléphone (8 chiffres), exemple : <code>52517581</code>')
    return c.json({ ok: true })
  }
  const st = await sb(c.env, `students?select=id,first_name,last_name,parent_phone,parent_name&status=eq.actif`)
  const matches = (st.data || []).filter((s: any) => normPhone(s.parent_phone) === phone)
  if (!matches.length) {
    await reply("❌ Aucun élève trouvé avec ce numéro. Vérifiez que c'est bien le numéro communiqué à l'école, ou contactez l'administration : +216 52 517 581")
    return c.json({ ok: true })
  }
  // Enregistrer la liaison téléphone → chat Telegram (dans la base DE CET établissement)
  const chats = await getTelegramChats(c.env)
  chats[phone] = chatId
  await sb(c.env, 'settings', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify({ key: 'telegram_chats', value: chats }) })
  const names = matches.map((s: any) => `${s.first_name} ${s.last_name}`).join(', ')
  await reply(`✅ <b>Liaison réussie !</b>\n\nVous recevrez désormais les notifications concernant : <b>${names}</b>\n\n(absences, retards, notes, rappels de frais)`)
  return c.json({ ok: true })
}

app.post('/api/telegram/webhook', async (c) => {
  const slug = String(c.req.query('t') || '').trim().toLowerCase()
  if (!/^[a-z0-9-]{2,31}$/.test(slug)) return handleWebhook(c)
  // Slug inconnu : on répond 200 sans rien faire. Renvoyer 404 révélerait à un tiers
  // quels établissements existent.
  const t = await loadTenant(c.env, slug)
  if (!t) return c.json({ ok: true })
  if (tenantSlug() === t.slug) return handleWebhook(c)
  return tenantCtx.run(t, async () => handleWebhook(c))
})

// Configurer le webhook Telegram (admin) : enregistre l'URL actuelle auprès de Telegram
app.post('/api/telegram/setup', async (c) => {
  const user = await getUser(c)
  if (user?.role !== 'admin') return c.json({ error: 'Accès refusé' }, 403)
  const bot = await getTenantBot(c.env)
  if (!bot.token) return c.json({ error: "Aucun bot Telegram configuré. Renseignez le jeton de votre bot dans Paramètres → Notifications (ou ajoutez TELEGRAM_BOT_TOKEN dans les secrets)." }, 400)
  const u = new URL(c.req.url)
  const origin = `https://${u.host}` // Telegram exige HTTPS (derrière proxy, le protocole détecté peut être http)
  // F82 : URL propre à l'établissement. Un bot partagé garde l'URL sans paramètre.
  const hook = bot.source === 'tenant' ? `${origin}/api/telegram/webhook?t=${tenantSlug()}` : `${origin}/api/telegram/webhook`
  const payload: Record<string, any> = { url: hook }
  // Le secret n'est posé que pour un bot d'établissement : il bloque l'injection de fausses
  // mises à jour. On le CRÉE s'il n'existe pas encore et on le conserve pour les appels suivants.
  let secret = bot.secret
  if (bot.source === 'tenant') {
    if (!secret) secret = newWebhookSecret()
    payload.secret_token = secret
  }
  const res = await fetch(tgApi(bot.token, 'setWebhook'), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  })
  const data: any = await res.json().catch(() => ({}))
  if (data.ok && bot.source === 'tenant' && secret !== bot.secret) {
    // On ne réenregistre qu'après succès : un échec de setWebhook ne doit pas laisser un
    // secret stocké que Telegram n'applique pas (le webhook refuserait alors tout).
    await saveTenantBot(c.env, bot.token, bot.username, secret)
  }
  const me: any = await fetch(tgApi(bot.token, 'getMe')).then(r => r.json()).catch(() => ({} as any))
  return c.json({ ok: data.ok === true, webhook: hook, bot: (me as any).result?.username || null, own: bot.source === 'tenant', detail: data.description || null })
})

// Statut Telegram : bot + nombre de parents liés
app.get('/api/telegram/status', async (c) => {
  const user = await getUser(c)
  if (!user || !['admin', 'teacher'].includes(user.role)) return c.json({ error: 'Accès refusé' }, 403)
  const bot = await getTenantBot(c.env)
  if (!bot.token) return c.json({ ...botPublic(bot), linked: 0 })
  const chats = await getTelegramChats(c.env)
  const me: any = await fetch(tgApi(bot.token, 'getMe')).then(r => r.json()).catch(() => ({}))
  return c.json({ ...botPublic(bot), linked: Object.keys(chats).length, bot_live: me.result?.username || bot.username || null })
})

// ---------- F82 : jeton du bot propre à l'établissement (admin) ----------
// Le jeton est validé auprès de Telegram AVANT d'être stocké : enregistrer un jeton
// invalide rendrait l'écran « configuré » alors qu'aucun message ne partirait.
app.post('/api/telegram/bot', async (c) => {
  const user = await getUser(c)
  if (user?.role !== 'admin') return c.json({ error: 'Accès refusé' }, 403)
  const b = await c.req.json().catch(() => ({}))
  const token = String(b.token || '').trim()
  if (!token) return c.json({ error: 'Jeton requis' }, 400)
  // Forme attendue : <identifiant>:<secret>. Un jeton mal copié (espace, guillemets) est
  // la cause la plus fréquente d'échec ; on refuse tôt avec un message actionnable.
  if (!/^\d{6,}:[A-Za-z0-9_-]{30,}$/.test(token)) {
    return c.json({ error: "Ce jeton n'a pas la forme attendue. Il ressemble à « 123456789:AAE… » — copiez-le tel quel depuis @BotFather, sans espace ni guillemets." }, 400)
  }
  const me: any = await fetch(tgApi(token, 'getMe')).then(r => r.json()).catch(() => ({}))
  if (!me?.ok || !me.result?.username) {
    return c.json({ error: `Telegram refuse ce jeton${me?.description ? ` (${me.description})` : ''}. Vérifiez qu'il n'a pas été révoqué dans @BotFather.` }, 400)
  }
  const secret = newWebhookSecret()
  try {
    await saveTenantBot(c.env, token, me.result.username, secret)
  } catch (e: any) {
    return c.json({ error: `Enregistrement impossible : ${e?.message || 'chiffrement indisponible'}. Vérifiez que TENANT_SECRET est défini.` }, 500)
  }
  await audit(c.env, c, user, 'update', 'settings', 'telegram_bot', null, { bot: me.result.username, own: true })
  const u = new URL(c.req.url)
  const hook = `https://${u.host}/api/telegram/webhook?t=${tenantSlug()}`
  // On configure le webhook tout de suite : c'est l'étape que les administrateurs oublient,
  // et un bot sans webhook reçoit les messages mais ne lie aucun parent.
  const res = await fetch(tgApi(token, 'setWebhook'), {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: hook, secret_token: secret })
  })
  const data: any = await res.json().catch(() => ({}))
  return c.json({
    ok: true, bot: me.result.username, own: true, webhook: hook, webhook_ok: data.ok === true,
    webhook_detail: data.ok ? null : (data.description || 'échec de setWebhook — relancez « Vérifier » depuis l\'écran')
  })
})

// Supprimer le bot de l'établissement : retour au bot global, s'il existe encore.
app.delete('/api/telegram/bot', async (c) => {
  const user = await getUser(c)
  if (user?.role !== 'admin') return c.json({ error: 'Accès refusé' }, 403)
  const before = await getTenantBot(c.env)
  // On retire le webhook AVANT d'oublier le jeton : après suppression, nous n'aurions plus
  // de quoi appeler deleteWebhook, et le bot continuerait de poster vers une URL inactive.
  if (before.source === 'tenant' && before.token) {
    await fetch(tgApi(before.token, 'deleteWebhook')).catch(() => {})
  }
  await clearTenantBot(c.env)
  await audit(c.env, c, user, 'delete', 'settings', 'telegram_bot', { bot: before.username }, null)
  return c.json({ ok: true, source: (await getTenantBot(c.env)).source })
})

// ---------- Canal d'annonces Telegram ----------
// Publier une annonce sur le canal Telegram de l'école (le bot doit être admin du canal)
// Normalise l'identifiant d'un canal : @nom, nom, -100xxxx ou lien t.me/nom
function normalizeChannel(v: string): string {
  let t = String(v || '').trim().replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '')
  if (/^-?\d+$/.test(t)) return t
  t = t.replace(/^@/, '')
  return t ? '@' + t : ''
}
// Test d'alerte monitoring (admin) : envoie un message Telegram de test aux destinataires d'alerte
app.post('/api/admin/health/test-alert', async (c) => {
  const user = await getUser(c)
  if (!user || user.role !== 'admin') return c.json({ error: 'Accès refusé' }, 403)
  await refreshAdminChatsCache(c.env)
  const chats = await adminTelegramChats(c.env)
  const bot = await getTenantBot(c.env)
  if (!bot.token) return c.json({ ok: false, reason: 'Aucun bot Telegram configuré (ni jeton d’établissement, ni TELEGRAM_BOT_TOKEN)' })
  if (!chats.length) return c.json({ ok: false, reason: 'Aucun destinataire : liez le téléphone d\u2019un compte admin au bot Telegram, ou définissez TELEGRAM_ADMIN_CHAT_ID' })
  await healthNotify(c.env, `🔔 <b>${(await getBrand(c.env)).name} — test d\u2019alerte monitoring</b>\nCe compte recevra les alertes si la base de données devient inaccessible.`)
  return c.json({ ok: true, recipients: chats.length })
})
app.post('/api/telegram/channel/verify', async (c) => {
  const user = await getUser(c)
  if (user?.role !== 'admin') return c.json({ error: 'Accès refusé' }, 403)
  const bot = await getTenantBot(c.env)
  if (!bot.token) return c.json({ error: 'Aucun bot Telegram configuré. Renseignez le jeton de votre bot dans Paramètres → Notifications.' }, 400)
  const b = await c.req.json()
  const target = normalizeChannel(b.channel)
  if (!target) return c.json({ error: 'Nom de canal vide' }, 400)
  const api = `https://api.telegram.org/bot${bot.token}`
  const me: any = await fetch(`${api}/getMe`).then(r => r.json()).catch(() => ({}))
  const botUser = me.result?.username || ''
  if (botUser && target.toLowerCase() === '@' + botUser.toLowerCase()) {
    return c.json({ error: `« ${target} » est le nom du BOT, pas d'un canal. Créez un canal Telegram (ex : @RahmaAcademyTN), ajoutez le bot @${botUser} comme administrateur, puis saisissez le nom de ce canal.` }, 400)
  }
  const chat: any = await fetch(`${api}/getChat?chat_id=${encodeURIComponent(target)}`).then(r => r.json()).catch(() => ({}))
  if (!chat.ok) return c.json({ error: `Canal introuvable (${chat.description || 'chat not found'}). Vérifiez le nom exact du canal public, ou son identifiant numérique (-100…) pour un canal privé.` }, 404)
  if (!['channel', 'supergroup', 'group'].includes(chat.result?.type)) {
    return c.json({ error: `« ${target} » est un ${chat.result?.type === 'private' ? 'compte utilisateur/bot' : chat.result?.type}, pas un canal.` }, 400)
  }
  const member: any = await fetch(`${api}/getChatMember?chat_id=${encodeURIComponent(target)}&user_id=${me.result?.id}`).then(r => r.json()).catch(() => ({}))
  if (!member.ok && /member list is inaccessible/i.test(member.description || '')) {
    return c.json({ error: `Le canal « ${chat.result.title || target} » existe ✅ mais le bot @${botUser} n'en est pas encore administrateur. Dans Telegram : ouvrez le canal → (nom du canal) → Administrateurs → Ajouter un administrateur → cherchez @${botUser} → cochez « Publier des messages » → Enregistrer. Puis recliquez sur Vérifier.`, step: 'add_admin', title: chat.result.title }, 400)
  }
  const st = member.result?.status
  const canPost = st === 'creator' || (st === 'administrator' && member.result?.can_post_messages !== false)
  if (!canPost) return c.json({ error: `Le bot @${botUser} n'est pas administrateur du canal ${chat.result.title || target} (statut : ${st || 'inconnu'}). Dans Telegram : canal → Administrateurs → Ajouter → @${botUser} → autoriser « Publier des messages ».` }, 400)
  return c.json({ ok: true, chat_id: String(chat.result.id), username: chat.result.username ? '@' + chat.result.username : target, title: chat.result.title, type: chat.result.type, members: chat.result.members_count })
})

app.post('/api/telegram/announce', async (c) => {
  const user = await getUser(c)
  if (!user || !['admin', 'teacher'].includes(user.role)) return c.json({ error: 'Accès refusé' }, 403)
  const bot = await getTenantBot(c.env)
  if (!bot.token) return c.json({ error: 'Aucun bot Telegram configuré. Renseignez le jeton de votre bot dans Paramètres → Notifications.' }, 400)
  const b = await c.req.json()
  if (!b.message) return c.json({ error: 'Message requis' }, 400)
  const chan = await getSettings(c.env, 'telegram_channel')
  const target = normalizeChannel(chan.chat_id || chan.username || '')
  if (!target) return c.json({ error: "Aucun canal configuré. Enregistrez le nom du canal dans Paramètres → Notifications → Canal d'annonces Telegram." }, 400)
  const text = `📢 <b>${b.title || 'Annonce'}</b>\n\n${b.message}\n\n— ${(await getBrand(c.env)).name}`
  const res = await fetch(`https://api.telegram.org/bot${bot.token}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: target, text, parse_mode: 'HTML' })
  })
  const data: any = await res.json().catch(() => ({}))
  if (data.ok) {
    try { await sb(c.env, 'notifications', { method: 'POST', body: JSON.stringify({ student_id: null, type: 'info', title: `📢 ${b.title || 'Annonce'}`, message: b.message, recipient: 'Canal Telegram', sent_via: 'telegram', status: 'sent' }) }) } catch (e) {}
    await audit(c.env, c, user, 'announce', 'telegram_channel', target, null, { title: b.title, message: String(b.message).slice(0, 200) })
    return c.json({ ok: true })
  }
  // Messages d'erreur Telegram traduits en actions concrètes
  const d = String(data.description || '')
  let hint = d
  if (/can't send messages to the bot/i.test(d)) hint = "Le canal configuré est le nom du BOT lui-même. Saisissez le nom d'un vrai canal Telegram dans Paramètres → Notifications."
  else if (/chat not found/i.test(d)) hint = 'Canal introuvable : vérifiez le nom exact (canal public) ou utilisez son identifiant numérique (canal privé).'
  else if (/not enough rights|CHAT_WRITE_FORBIDDEN|need administrator rights/i.test(d)) hint = "Le bot n'est pas administrateur du canal ou n'a pas le droit « Publier des messages »."
  else if (/member list is inaccessible|bot is not a member|not a member/i.test(d)) hint = "Le bot n'est pas (encore) administrateur du canal. Dans Telegram : ouvrez le canal → Administrateurs → Ajouter un administrateur → @RahmaEcoleBot → cochez « Publier des messages »."
  else if (/bot was kicked/i.test(d)) hint = 'Le bot a été retiré du canal : ajoutez-le de nouveau comme administrateur.'
  return c.json({ ok: false, error: hint, detail: d }, 400)
})

export default app
