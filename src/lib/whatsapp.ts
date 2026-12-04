// Canal WhatsApp PAR ÉTABLISSEMENT — mode « configuration à saisir » (F83).
//
// POURQUOI CE MODE. WhatsApp Cloud API exige un compte Meta Business vérifié, un numéro
// dédié et un jeton permanent. Je ne peux pas les créer à votre place, et je ne dois
// surtout pas en inventer. La plateforme est donc conçue pour que CHAQUE établissement
// saisisse les siens depuis son écran d'administration — sans intervention de l'éditeur,
// sans redéploiement, et sans qu'aucun jeton n'apparaisse côté navigateur.
//
// MODÈLE DE SÉCURITÉ (identique à celui de F82 pour Telegram, volontairement) :
//   • Les identifiants vivent dans `settings.key='whatsapp'` de la base DE L'ÉTABLISSEMENT
//     (un projet Supabase par établissement : l'isolation est structurelle).
//   • Le jeton est CHIFFRÉ (AES-GCM 256, clé dérivée de TENANT_SECRET) : une copie de la
//     base ne suffit pas à l'extraire.
//   • L'API ne renvoie JAMAIS le jeton : uniquement un indicateur, les 4 derniers
//     caractères et l'identifiant du numéro, qui ne sont pas des secrets.
//   • Le webhook entrant est signé par Meta (X-Hub-Signature-256, HMAC-SHA256 avec
//     l'App Secret). Sans cette vérification, n'importe qui pourrait injecter de faux
//     messages entrants. Elle est donc appliquée dès que l'App Secret est renseigné, et
//     l'écran d'administration signale explicitement l'absence de vérification.
//   • Repli sur des variables d'environnement globales si un établissement n'a rien saisi
//     (aucune régression pour l'existant).
import { decryptSecret, encryptSecret } from './tenant'
import { getSettings, sb } from './supabase'
import { normPhone } from './utils'
import type { Bindings } from '../types/bindings'

const SETTINGS_KEY = 'whatsapp'
/** Version de l'API Graph. Figée ici : une montée de version se décide, ne s'improvise pas. */
export const GRAPH_VERSION = 'v21.0'
export const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`

export type WhatsAppCfg = {
  token: string
  phoneNumberId: string
  wabaId: string
  verifyToken: string
  appSecret: string
  displayPhone: string
  verifiedName: string
  source: 'tenant' | 'global' | 'none'
}

export const waApi = (path: string) => `${GRAPH_BASE}/${path}`

/** Jeton de vérification du webhook : 32 octets aléatoires en base64url.
 *  Ce n'est pas un secret de connexion — il prouve seulement à Meta que l'URL lui
 *  appartient — mais il évite qu'un tiers s'abonne à notre webhook. */
export function newVerifyToken(): string {
  const b = crypto.getRandomValues(new Uint8Array(32))
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Configuration utilisable pour l'établissement courant. Ne lève jamais : un jeton
 *  indéchiffrable ne doit pas casser l'envoi des autres canaux. */
export async function getWhatsApp(env: Bindings): Promise<WhatsAppCfg> {
  const empty: WhatsAppCfg = {
    token: '', phoneNumberId: '', wabaId: '', verifyToken: '', appSecret: '',
    displayPhone: '', verifiedName: '', source: 'none'
  }
  try {
    const s = await getSettings(env, SETTINGS_KEY)
    if (s && s.token_enc && s.phone_number_id) {
      try {
        const token = await decryptSecret(env, String(s.token_enc))
        if (token) {
          let appSecret = ''
          if (s.app_secret_enc) {
            try { appSecret = await decryptSecret(env, String(s.app_secret_enc)) } catch { appSecret = '' }
          }
          return {
            token,
            phoneNumberId: String(s.phone_number_id),
            wabaId: String(s.waba_id || ''),
            verifyToken: String(s.verify_token || ''),
            appSecret,
            displayPhone: String(s.display_phone || ''),
            verifiedName: String(s.verified_name || ''),
            source: 'tenant'
          }
        }
      } catch (e) {
        // Jeton présent mais illisible (TENANT_SECRET changé) : on ne prétend pas être
        // configuré, on retombe sur la configuration globale.
        console.error('whatsapp token decrypt failed', e)
      }
    }
  } catch {}

  const t = env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID
  if (t) {
    return {
      ...empty,
      token: env.WHATSAPP_TOKEN!,
      phoneNumberId: env.WHATSAPP_PHONE_ID!,
      verifyToken: env.WHATSAPP_VERIFY_TOKEN || '',
      appSecret: env.WHATSAPP_APP_SECRET || '',
      source: 'global'
    }
  }
  return empty
}

/** Enregistre la configuration. Les valeurs ont déjà été validées auprès de Meta. */
export async function saveWhatsApp(env: Bindings, cfg: {
  token: string; phoneNumberId: string; wabaId?: string; verifyToken: string
  appSecret?: string; displayPhone?: string; verifiedName?: string
}): Promise<void> {
  const token_enc = await encryptSecret(env, cfg.token)
  const app_secret_enc = cfg.appSecret ? await encryptSecret(env, cfg.appSecret) : ''
  const value = {
    token_enc,
    phone_number_id: cfg.phoneNumberId,
    waba_id: cfg.wabaId || '',
    verify_token: cfg.verifyToken,
    app_secret_enc,
    display_phone: cfg.displayPhone || '',
    verified_name: cfg.verifiedName || '',
    updated_at: new Date().toISOString()
  }
  await sb(env, 'settings?on_conflict=key', {
    method: 'POST',
    headers: { Prefer: 'return=representation,resolution=merge-duplicates' },
    body: JSON.stringify({ key: SETTINGS_KEY, value })
  })
}

export async function clearWhatsApp(env: Bindings): Promise<void> {
  await sb(env, `settings?key=eq.${SETTINGS_KEY}`, { method: 'DELETE' })
}

/** Vue publique : ne contient AUCUN secret. Le jeton n'est jamais transmis au navigateur,
 *  même partiellement — seuls les 4 derniers caractères sont affichés comme repère visuel
 *  pour que l'administrateur reconnaisse le jeton qu'il a collé. */
export function whatsappPublic(cfg: WhatsAppCfg) {
  return {
    configured: Boolean(cfg.token && cfg.phoneNumberId),
    own: cfg.source === 'tenant',
    source: cfg.source,
    phone_number_id: cfg.phoneNumberId || null,
    display_phone: cfg.displayPhone || null,
    verified_name: cfg.verifiedName || null,
    verify_token_set: Boolean(cfg.verifyToken),
    app_secret_set: Boolean(cfg.appSecret),
    // Un webhook sans App Secret ne peut pas vérifier la signature de Meta : on le dit.
    signature_verified: Boolean(cfg.appSecret)
  }
}

/** Numéro au format international sans « + » ni séparateurs (exigé par Cloud API). */
export function waNumber(raw: string): string {
  const d = String(raw || '').replace(/[^0-9]/g, '')
  if (!d) return ''
  // Un numéro tunisien local (8 chiffres) est complété par l'indicatif 216 : sans cela,
  // Cloud API refuse silencieusement l'envoi et l'administrateur ne comprend pas pourquoi.
  if (d.length === 8) return '216' + d
  return d
}

/** Envoi d'un message texte. `to` = numéro international (avec ou sans « + »). */
export async function sendWhatsApp(env: Bindings, to: string, text: string) {
  const cfg = await getWhatsApp(env)
  const dest = waNumber(to)
  if (!cfg.token || !cfg.phoneNumberId) return { sent: false, reason: 'whatsapp_not_configured' }
  if (!dest) return { sent: false, reason: 'invalid_phone' }
  try {
    const res = await fetch(waApi(`${cfg.phoneNumberId}/messages`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.token}` },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: dest,
        type: 'text',
        // `preview_url: false` : un lien dans une notification scolaire ne doit pas
        // déclencher de requête sortante depuis le téléphone du parent.
        text: { preview_url: false, body: String(text) }
      })
    })
    const data: any = await res.json().catch(() => ({}))
    if (res.ok && data?.messages?.[0]?.id) return { sent: true, id: data.messages[0].id as string }
    return { sent: false, reason: data?.error?.message || `http_${res.status}`, code: data?.error?.code }
  } catch (e: any) {
    return { sent: false, reason: e?.message || 'network_error' }
  }
}

/** Vérification de la signature Meta. Comparaison à temps constant : une comparaison
 *  naïve laisserait fuir le préfixe correct octet par octet. */
export async function verifySignature(appSecret: string, rawBody: string, header: string | undefined): Promise<boolean> {
  if (!appSecret) return false
  const got = String(header || '')
  if (!got.startsWith('sha256=')) return false
  const expected = await hmacSha256Hex(appSecret, rawBody)
  const a = got.slice(7)
  if (a.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i++) diff |= a.charCodeAt(i) ^ expected.charCodeAt(i)
  return diff === 0
}

async function hmacSha256Hex(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body))
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('')
}

// ---------- Modèles de messages pré-approuvés (F83-bis) ----------
//
// POURQUOI DES MODÈLES. WhatsApp Cloud API n'autorise le texte libre que dans une fenêtre
// de 24 h après le dernier message du destinataire. Une notification scolaire (absence,
// note, relance de frais) part le plus souvent HORS de cette fenêtre : Meta refuse alors
// l'envoi avec le code 131047. La seule voie fiable est un MODÈLE pré-approuvé par Meta.
//
// CONSÉQUENCE DE CONCEPTION : le texte n'est plus choisi par la plateforme, il est figé
// chez Meta au moment de l'approbation. On fixe donc un CONTRAT DE PARAMÈTRES stable, et
// l'école soumet ses modèles en conséquence :
//   {{1}} = nom complet de l'élève
//   {{2}} = détail (ex. « Absent le 4 décembre », « Note 14/20 en maths »)
//   {{3}} = nom de l'établissement
// Changer ce contrat casserait tous les modèles déjà approuvés : il ne doit pas bouger.
export const WA_TEMPLATE_KEYS = ['absence', 'frais', 'note', 'info'] as const
export type WaTemplateKey = typeof WA_TEMPLATE_KEYS[number]

/** Catalogue : libellé affiché, exemple de nom, et ce que {{2}} contiendra. */
export const WA_TEMPLATE_CATALOG: Record<WaTemplateKey, { label: string; sample: string; detail: string }> = {
  absence: { label: 'Absence / Retard', sample: 'rahma_absence', detail: '« Absent le 4 décembre » ou « Retard le 4 décembre »' },
  frais:   { label: 'Frais impayés',    sample: 'rahma_frais',   detail: '« Mensualité de décembre en retard »' },
  note:    { label: 'Nouvelle note',    sample: 'rahma_note',    detail: '« 14/20 en mathématiques »' },
  info:    { label: 'Information (cours, examen, événement)', sample: 'rahma_info', detail: 'titre de l’information' }
}

export type WaTemplates = Partial<Record<WaTemplateKey, string>>

const TEMPLATES_KEY = 'whatsapp_templates'

/** Modèles approuvés enregistrés pour l'établissement. Ne lève jamais. */
export async function getWhatsAppTemplates(env: Bindings): Promise<WaTemplates> {
  try {
    const s = await getSettings(env, TEMPLATES_KEY)
    const out: WaTemplates = {}
    if (!s || typeof s !== 'object') return out
    for (const k of WA_TEMPLATE_KEYS) {
      const v = String((s as any)[k] || '').trim()
      if (v) out[k] = v
    }
    return out
  } catch { return {} }
}

/** Enregistre les noms de modèles. Un nom vide retire le modèle de la liste. */
export async function saveWhatsAppTemplates(env: Bindings, tpl: WaTemplates): Promise<void> {
  const clean: Record<string, string> = {}
  for (const k of WA_TEMPLATE_KEYS) {
    const v = String(tpl[k] || '').trim()
    if (v) clean[k] = v
  }
  await sb(env, 'settings?on_conflict=key', {
    method: 'POST',
    headers: { Prefer: 'return=representation,resolution=merge-duplicates' },
    body: JSON.stringify({ key: TEMPLATES_KEY, value: { ...clean, updated_at: new Date().toISOString() } })
  })
}

/** Vue publique : les noms de modèles ne sont pas des secrets, mais on ne renvoie que
 *  ce qui existe — l'écran affiche « non configuré » pour les autres. */
export function templatesPublic(tpl: WaTemplates) {
  const catalog: Record<string, any> = {}
  for (const k of WA_TEMPLATE_KEYS) {
    catalog[k] = { label: WA_TEMPLATE_CATALOG[k].label, sample: WA_TEMPLATE_CATALOG[k].sample, detail: WA_TEMPLATE_CATALOG[k].detail, name: tpl[k] || null }
  }
  return {
    templates: catalog,
    configured_count: Object.keys(tpl).length,
    total: WA_TEMPLATE_KEYS.length,
    param_contract: ['nom de l’élève', 'détail', 'nom de l’établissement']
  }
}

/** Vérifie auprès de Meta qu'un modèle existe et est approuvé.
 *  On ne stocke pas un nom au hasard : un modèle non approuvé ferait échouer chaque envoi
 *  silencieusement, et l'école croirait les parents prévenus. */
export async function verifyTemplate(cfg: WhatsAppCfg, name: string): Promise<{ ok: boolean; status?: string; detail?: string; language?: string }> {
  if (!cfg.token) return { ok: false, detail: 'canal non configuré' }
  if (!cfg.wabaId) return { ok: false, detail: 'WhatsApp Business Account ID manquant (nécessaire pour vérifier un modèle)' }
  try {
    const url = waApi(`${cfg.wabaId}/message_templates?name=${encodeURIComponent(name)}&fields=name,status,language,category`)
    const res = await fetch(url, { headers: { Authorization: `Bearer ${cfg.token}` } })
    const data: any = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, detail: data?.error?.message || `http_${res.status}` }
    const t = (data?.data || []).find((x: any) => String(x.name) === String(name))
    if (!t) return { ok: false, detail: `aucun modèle nommé « ${name} » dans ce compte WhatsApp Business` }
    const approved = String(t.status).toUpperCase() === 'APPROVED'
    return { ok: approved, status: t.status, language: t.language, detail: approved ? undefined : `statut « ${t.status} » — Meta doit encore l’approuver` }
  } catch (e: any) {
    return { ok: false, detail: e?.message || 'erreur réseau' }
  }
}

/** Envoi par MODÈLE pré-approuvé. `params` suit le contrat : [élève, détail, établissement]. */
export async function sendWhatsAppTemplate(env: Bindings, to: string, key: WaTemplateKey, params: string[]) {
  const cfg = await getWhatsApp(env)
  if (!cfg.token || !cfg.phoneNumberId) return { sent: false, reason: 'whatsapp_not_configured' as string }
  const dest = waNumber(to)
  if (!dest) return { sent: false, reason: 'invalid_phone' }
  const tpl = await getWhatsAppTemplates(env)
  const name = tpl[key]
  // Pas de repli en texte libre : hors de la fenêtre de 24 h Meta le refuserait, et
  // l'école croirait à tort le parent prévenu. On dit clairement que le modèle manque.
  if (!name) return { sent: false, reason: 'template_missing' as string }
  try {
    const res = await fetch(waApi(`${cfg.phoneNumberId}/messages`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.token}` },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: dest,
        type: 'template',
        template: {
          name,
          language: { code: 'fr' },
          components: [{ type: 'body', parameters: params.slice(0, 3).map(p => ({ type: 'text', text: String(p ?? '') })) }]
        }
      })
    })
    const data: any = await res.json().catch(() => ({}))
    if (res.ok && data?.messages?.[0]?.id) return { sent: true, id: data.messages[0].id as string }
    const code = data?.error?.code
    // 131047 : hors fenêtre de 24 h sans modèle valide. 132000/132001 : paramètres ou
    // modèle non conforme. On les nomme pour que l'administrateur sache quoi corriger.
    const hint = code === 131047 ? 'hors fenêtre de 24 h — le modèle doit être approuvé'
      : (code === 132000 || code === 132001) ? 'modèle non approuvé ou paramètres non conformes'
      : data?.error?.message || `http_${res.status}`
    return { sent: false, reason: hint, code }
  } catch (e: any) {
    return { sent: false, reason: e?.message || 'network_error' }
  }
}

/** Liaisons numéro → conversation, mémorisées dans la base de l'établissement.
 *  Contrairement à Telegram, WhatsApp n'a pas besoin d'un identifiant de discussion :
 *  le numéro suffit. On garde donc la table pour l'historique et les désabonnements. */
export async function getWhatsAppChats(env: Bindings): Promise<Record<string, { name?: string; at?: string; optout?: boolean }>> {
  const r = await sb(env, `settings?key=eq.whatsapp_chats&select=value`)
  return r.data?.[0]?.value || {}
}

export async function saveWhatsAppChats(env: Bindings, chats: Record<string, any>): Promise<void> {
  await sb(env, 'settings?on_conflict=key', {
    method: 'POST',
    headers: { Prefer: 'return=representation,resolution=merge-duplicates' },
    body: JSON.stringify({ key: 'whatsapp_chats', value: chats })
  })
}

export { normPhone }
