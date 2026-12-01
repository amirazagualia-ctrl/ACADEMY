// Bot Telegram PAR ÉTABLISSEMENT (F82).
//
// PROBLÈME RÉSOLU. Jusqu'ici, `TELEGRAM_BOT_TOKEN` était un secret d'environnement
// GLOBAL : un seul bot pour toute la plateforme. Deux établissements partageaient donc
// le même bot, et les parents de l'un pouvaient se retrouver dans les conversations de
// l'autre. Ce n'est pas un défaut d'affichage : c'est une fuite entre établissements.
//
// CHOIX D'ARCHITECTURE.
//   • Le jeton est stocké dans `settings.key='telegram_bot'` de la base DE L'ÉTABLISSEMENT
//     (chaque établissement a sa propre base Supabase, l'isolation est donc structurelle).
//   • Il y est CHIFFRÉ (AES-GCM 256, clé dérivée de TENANT_SECRET) : une copie de la base
//     ne suffit pas à récupérer le jeton. Le même mécanisme protège déjà `db_key_enc`.
//   • Il n'est JAMAIS renvoyé au client. L'API ne rend que le nom d'utilisateur du bot,
//     l'origine du jeton et un indicateur « configuré ».
//   • Repli : si un établissement n'a pas encore configuré son bot, on retombe sur le
//     jeton global (comportement historique préservé — aucune régression au déploiement).
//   • Webhook : une seule URL `/api/telegram/webhook?t=<slug>`. Le paramètre `t` désigne
//     l'établissement, ce qui permet à chaque bot d'avoir son propre webhook sans
//     multiplier les routes. Il est doublé d'un `secret_token` vérifié à chaque appel :
//     sans ce contrôle, n'importe qui pourrait poster de faux messages et lier son
//     compte au téléphone d'un parent.
import { decryptSecret, encryptSecret } from './tenant'
import { getSettings, sb } from './supabase'
import type { Bindings } from '../types/bindings'

export type TenantBot = {
  token: string
  username: string
  secret: string
  source: 'tenant' | 'global' | 'none'
}

/** Jeton de webhook : 32 octets aléatoires en base64url. Ce n'est pas un secret de
 *  connexion (il ne permet que de poster des mises à jour), mais il empêche l'injection. */
export function newWebhookSecret(): string {
  const b = crypto.getRandomValues(new Uint8Array(32))
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export const tgApi = (token: string, method: string) => `https://api.telegram.org/bot${token}/${method}`

const SETTINGS_KEY = 'telegram_bot'

/** Bot utilisable pour l'établissement courant. Ne lève jamais : un jeton illisible
 *  (clé de chiffrement changée) ne doit pas casser l'envoi des autres notifications. */
export async function getTenantBot(env: Bindings): Promise<TenantBot> {
  try {
    const s = await getSettings(env, SETTINGS_KEY)
    if (s && s.token_enc) {
      try {
        const token = await decryptSecret(env, String(s.token_enc))
        if (token) return { token, username: String(s.bot_username || ''), secret: String(s.secret || ''), source: 'tenant' }
      } catch (e) {
        // Jeton présent mais indéchiffrable : on ne fait pas semblant d'être configuré,
        // on retombe sur le bot global et l'écran d'administration le signalera.
        console.error('telegram bot decrypt failed', e)
      }
    }
  } catch {}
  if (env.TELEGRAM_BOT_TOKEN) return { token: env.TELEGRAM_BOT_TOKEN, username: '', secret: '', source: 'global' }
  return { token: '', username: '', secret: '', source: 'none' }
}

/** Enregistre le bot de l'établissement. `token` doit déjà avoir été validé par getMe. */
export async function saveTenantBot(
  env: Bindings, token: string, username: string, secret: string
): Promise<void> {
  const token_enc = await encryptSecret(env, token)
  const body = { key: SETTINGS_KEY, value: { token_enc, bot_username: username, secret, updated_at: new Date().toISOString() } }
  await sb(env, 'settings?on_conflict=key', {
    method: 'POST',
    headers: { Prefer: 'return=representation,resolution=merge-duplicates' },
    body: JSON.stringify(body)
  })
}

/** Supprime le bot de l'établissement : on revient au comportement global. */
export async function clearTenantBot(env: Bindings): Promise<void> {
  await sb(env, `settings?key=eq.${SETTINGS_KEY}`, { method: 'DELETE' })
}

/** Réponse publique du bot : jamais le jeton. */
export function botPublic(b: TenantBot) {
  return {
    configured: Boolean(b.token),
    source: b.source,
    bot: b.username || null,
    // « propre » = l'établissement a bien son bot à lui ; « global » = bot partagé.
    own: b.source === 'tenant',
    webhook_secret_set: Boolean(b.secret)
  }
}
