// Routes du canal WhatsApp (F83) — mode « configuration à saisir ».
//
// Aucun identifiant n'est fourni par l'éditeur : l'établissement saisit les siens, ils sont
// validés auprès de Meta puis stockés chiffrés dans SA base. Le webhook est public (Meta
// appelle depuis l'extérieur) mais protégé par la signature HMAC de Meta.
import { Hono } from 'hono'
import { audit, getUser } from '../lib/auth'
import { getBrand } from '../lib/brand'
import {
  clearWhatsApp, getWhatsApp, getWhatsAppChats, newVerifyToken, saveWhatsApp,
  saveWhatsAppChats, sendWhatsApp, verifySignature, waApi, waNumber, whatsappPublic
} from '../lib/whatsapp'
import { normPhone } from '../lib/utils'
import { sb } from '../lib/supabase'
import type { Bindings } from '../types/bindings'

const app = new Hono<{ Bindings: Bindings }>()

// ---------- État et configuration (admin) ----------

// État : jamais de secret dans la réponse.
app.get('/api/whatsapp/status', async (c) => {
  const user = await getUser(c)
  if (!user || !['admin', 'teacher'].includes(user.role)) return c.json({ error: 'Accès refusé' }, 403)
  const cfg = await getWhatsApp(c.env)
  const chats = await getWhatsAppChats(c.env)
  return c.json({ ...whatsappPublic(cfg), linked: Object.keys(chats).length })
})

// Enregistre la configuration après l'avoir VALIDÉE auprès de Meta.
// Enregistrer sans vérifier produirait un écran « configuré » alors qu'aucun message ne
// partirait — la panne la plus difficile à diagnostiquer pour un administrateur.
app.post('/api/whatsapp/config', async (c) => {
  const user = await getUser(c)
  if (user?.role !== 'admin') return c.json({ error: 'Accès refusé' }, 403)
  const b = await c.req.json().catch(() => ({}))
  const token = String(b.token || '').trim()
  const phoneNumberId = String(b.phone_number_id || '').trim()
  if (!token) return c.json({ error: 'Jeton d’accès requis (Meta → WhatsApp → API Setup).' }, 400)
  if (!/^\d{6,}$/.test(phoneNumberId)) {
    return c.json({ error: 'L’identifiant du numéro (Phone number ID) est une suite de chiffres, visible dans Meta → WhatsApp → API Setup.' }, 400)
  }

  // Vérification réelle : on interroge le numéro chez Meta avec le jeton fourni.
  let meta: any = {}
  try {
    const res = await fetch(waApi(`${phoneNumberId}?fields=display_phone_number,verified_name,quality_rating`), {
      headers: { Authorization: `Bearer ${token}` }
    })
    meta = await res.json().catch(() => ({}))
    if (!res.ok || meta?.error) {
      const msg = meta?.error?.message || `HTTP ${res.status}`
      return c.json({
        error: `Meta refuse ces identifiants (${msg}). Causes fréquentes : jeton temporaire de 24 h expiré, jeton d’un autre compte, ou identifiant de numéro erroné.`
      }, 400)
    }
  } catch (e: any) {
    return c.json({ error: `Impossible de joindre Meta (${e?.message || 'réseau'}). Réessayez dans un instant.` }, 502)
  }

  // Le jeton de vérification du webhook est CONSERVÉ s'il existe déjà : le changer
  // couperait la liaison tant que Meta n'a pas revalidé l'URL.
  const current = await getWhatsApp(c.env)
  const verifyToken = current.verifyToken || newVerifyToken()
  const appSecret = String(b.app_secret || '').trim() || current.appSecret

  try {
    await saveWhatsApp(c.env, {
      token,
      phoneNumberId,
      wabaId: String(b.waba_id || '').trim() || current.wabaId,
      verifyToken,
      appSecret,
      displayPhone: String(meta.display_phone_number || ''),
      verifiedName: String(meta.verified_name || '')
    })
  } catch (e: any) {
    return c.json({ error: `Enregistrement impossible : ${e?.message || 'chiffrement indisponible'}. Vérifiez que TENANT_SECRET est défini.` }, 500)
  }

  await audit(c.env, c, user, 'update', 'settings', 'whatsapp', null, { phone_number_id: phoneNumberId, own: true })
  const u = new URL(c.req.url)
  return c.json({
    ok: true,
    display_phone: String(meta.display_phone_number || ''),
    verified_name: String(meta.verified_name || ''),
    // Le jeton de vérification est le seul élément que l'administrateur doit recopier
    // dans Meta : il n'est pas secret (il ne sert qu'à prouver que l'URL est la nôtre).
    webhook_url: `https://${u.host}/api/whatsapp/webhook`,
    verify_token: verifyToken,
    signature_verified: Boolean(appSecret)
  })
})

// Supprime la configuration (retour au canal global, s'il existe).
app.delete('/api/whatsapp/config', async (c) => {
  const user = await getUser(c)
  if (user?.role !== 'admin') return c.json({ error: 'Accès refusé' }, 403)
  const before = await getWhatsApp(c.env)
  await clearWhatsApp(c.env)
  await audit(c.env, c, user, 'delete', 'settings', 'whatsapp', { phone_number_id: before.phoneNumberId }, null)
  return c.json({ ok: true, source: (await getWhatsApp(c.env)).source })
})

// Envoi d'un message de test : prouve que le canal fonctionne de bout en bout.
app.post('/api/whatsapp/test', async (c) => {
  const user = await getUser(c)
  if (!user || !['admin', 'teacher'].includes(user.role)) return c.json({ error: 'Accès refusé' }, 403)
  const b = await c.req.json().catch(() => ({}))
  const to = String(b.to || '').trim()
  if (!to) return c.json({ error: 'Numéro de destination requis.' }, 400)
  const cfg = await getWhatsApp(c.env)
  if (!whatsappPublic(cfg).configured) return c.json({ error: 'Aucune configuration WhatsApp enregistrée.' }, 400)
  const brand = await getBrand(c.env)
  const r = await sendWhatsApp(c.env, to, `✅ ${brand.name} — test du canal WhatsApp.\nSi vous recevez ce message, les notifications aux familles fonctionneront.`)
  if (!r.sent) {
    // Traduction des erreurs Meta en action concrète : une erreur brute ne dit pas quoi faire.
    const why = String(r.reason || '')
    let hint = why
    if (/24|expired|session/i.test(why)) hint = 'Le jeton a expiré (les jetons temporaires de Meta durent 24 h). Générez un jeton permanent dans Meta → Configuration du système.'
    else if (/not registered|unverified|not a valid/i.test(why)) hint = 'Le numéro de destination doit être un numéro de test autorisé, ou le compte Meta doit être en production.'
    else if (/permission|OAuth/i.test(why)) hint = 'Le jeton n’a pas la permission whatsapp_business_messaging.'
    return c.json({ ok: false, error: hint, detail: why, code: r.code }, 400)
  }
  return c.json({ ok: true, id: r.id })
})

// ---------- Webhook Meta (public) ----------

// Vérification d'abonnement : Meta appelle cette URL avec un défi à renvoyer tel quel.
app.get('/api/whatsapp/webhook', async (c) => {
  const mode = c.req.query('hub.mode')
  const token = c.req.query('hub.verify_token')
  const challenge = c.req.query('hub.challenge') || ''
  const cfg = await getWhatsApp(c.env)
  // Sans jeton configuré, on refuse : accepter n'importe qui inscrirait notre URL à un
  // compte Meta tiers, et nous recevrions ses messages.
  if (!cfg.verifyToken) return c.text('not configured', 503)
  if (mode === 'subscribe' && token === cfg.verifyToken) return c.text(challenge, 200)
  return c.text('forbidden', 403)
})

// Réception des messages. Meta exige un 200 rapide : on répond tout de suite et on traite.
app.post('/api/whatsapp/webhook', async (c) => {
  const cfg = await getWhatsApp(c.env)
  const raw = await c.req.text()

  // SIGNATURE. Sans ce contrôle, n'importe qui pourrait injecter de faux messages et
  // lier son compte au numéro de téléphone d'un parent — donc recevoir ses alertes.
  if (cfg.appSecret) {
    const ok = await verifySignature(cfg.appSecret, raw, c.req.header('X-Hub-Signature-256'))
    if (!ok) return c.json({ ok: false, error: 'signature invalide' }, 401)
  }

  let body: any = {}
  try { body = JSON.parse(raw) } catch { return c.json({ ok: true }) }

  // Traitement : ici, la liaison d'un parent par son numéro de téléphone, sur le modèle
  // du bot Telegram. Une erreur de traitement ne doit jamais provoquer de renvoi en boucle
  // par Meta : on attrape tout et on répond 200.
  try {
    for (const entry of body?.entry || []) {
      for (const change of entry?.changes || []) {
        for (const msg of change?.value?.messages || []) {
          if (msg?.type !== 'text') continue
          const from = String(msg.from || '')
          const text = String(msg.text?.body || '').trim()
          if (!from) continue

          // STOP : désabonnement, obligation de respecter une demande explicite.
          if (/^(stop|arret|arrêt|إلغاء)$/i.test(text)) {
            const chats = await getWhatsAppChats(c.env)
            chats[normPhone(from)] = { ...(chats[normPhone(from)] || {}), optout: true, at: new Date().toISOString() }
            await saveWhatsAppChats(c.env, chats)
            await sendWhatsApp(c.env, from, 'Vous ne recevrez plus de messages. Envoyez « START » pour les réactiver.')
            continue
          }

          const chats = await getWhatsAppChats(c.env)
          const key = normPhone(from)
          if (/^(start|دémarrage|بدء)$/i.test(text) || !chats[key]?.optout) {
            // Un parent qui écrit au numéro de l'école est un parent joignable : on le note.
            // On ne crée AUCUNE liaison automatique avec un élève ici — cela reste une
            // opération d'administration, pour éviter qu'un numéro usurpé reçoive un dossier.
            chats[key] = { ...(chats[key] || {}), optout: false, at: new Date().toISOString(), name: String(change?.value?.contacts?.[0]?.profile?.name || chats[key]?.name || '') }
            await saveWhatsAppChats(c.env, chats)
          }
        }
      }
    }
  } catch (e) {
    console.error('whatsapp webhook processing', e)
  }
  return c.json({ ok: true })
})

export default app
