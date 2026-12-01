// Variables d'environnement / secrets Cloudflare (type Bindings)
// Extrait de src/index.tsx (Palier 2) — comportement et URLs inchangés.
import type { KVLike } from '../monitoring'

export type Bindings = {
  SUPABASE_URL?: string
  SUPABASE_SERVICE_KEY?: string
  JWT_SECRET?: string
  RESEND_API_KEY?: string
  RESEND_FROM?: string       // expéditeur vérifié chez Resend (ex. no-reply@mon-ecole.tn)
  TWILIO_SID?: string
  TWILIO_TOKEN?: string
  TWILIO_FROM?: string
  TELEGRAM_BOT_TOKEN?: string
  TELEGRAM_ADMIN_CHAT_ID?: string
  WHATSAPP_TOKEN?: string
  WHATSAPP_PHONE_ID?: string
  WHATSAPP_VERIFY_TOKEN?: string
  WHATSAPP_APP_SECRET?: string
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  // Origine publique épinglée (ex. https://rahma-academy.pages.dev). Sans elle, l'origine est
  // déduite de l'en-tête Host : l'URI OAuth change alors selon le domaine d'accès et Google
  // refuse la connexion (redirect_uri mismatch).
  PUBLIC_ORIGIN?: string
  // URI de redirection Google déclarée dans la console Google Cloud. Doit être IDENTIQUE
  // au caractère près. Si absente, on compose `${PUBLIC_ORIGIN}/api/auth/google/callback`.
  GOOGLE_REDIRECT_URI?: string
  OPENAI_API_KEY?: string
  OPENAI_BASE_URL?: string
  OPENAI_MODEL?: string
  AI_ALT_API_KEY?: string      // Moteur IA alternatif (compatible OpenAI : Groq, Mistral, Gemini, DeepSeek, Ollama…) — bascule automatique
  AI_ALT_BASE_URL?: string
  AI_ALT_MODEL?: string
  KONNECT_API_KEY?: string
  KONNECT_WALLET_ID?: string
  KONNECT_ENV?: string
  APP_ENV?: string
  TENANT_SECRET?: string      // F63 : clé de chiffrement des accès des établissements (32+ caractères)
  // Observabilité (src/monitoring.ts) — tous facultatifs
  LOG_LEVEL?: string; MONITORING_SAMPLE_RATE?: string; MONITORING_KV?: KVLike
  SLACK_WEBHOOK_URL?: string; ALERT_EMAIL_FROM?: string; ALERT_EMAIL_TO?: string; ALERT_WEBHOOK_URL?: string; ALERT_WEBHOOK_SECRET?: string
  SENTRY_DSN?: string; SENTRY_TRACES_SAMPLE_RATE?: string; SENTRY_RELEASE?: string; LOGS_WEBHOOK_URL?: string
}
