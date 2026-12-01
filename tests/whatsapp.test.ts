// F83 — canal WhatsApp : les deux fonctions dont une erreur serait invisible en production.
//
// Pourquoi ces tests, et pas d'autres :
//   (a) `verifySignature` est la SEULE barrière qui empêche un tiers d'injecter de faux
//       messages entrants. Une comparaison naïve (===) laisserait fuir le préfixe correct
//       et permettrait de forger une signature ; une signature acceptée à tort rendrait
//       la vérification décorative.
//   (b) `waNumber` décide du numéro réellement composé. Un numéro tunisien local (8
//       chiffres) envoyé sans indicatif est REFUSÉ par Meta avec un message obscur :
//       l'administrateur voit « échec » sans comprendre, et les familles ne reçoivent rien.
import { describe, it, expect } from 'vitest'
import { verifySignature, waNumber, whatsappPublic, newVerifyToken } from '../src/lib/whatsapp'

// Calcule la signature comme le fait Meta (HMAC-SHA256 hexadécimal).
async function sign(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body))
  return 'sha256=' + [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('')
}

describe('F83 — signature du webhook Meta', () => {
  const SECRET = 'app-secret-de-test'
  const BODY = JSON.stringify({ entry: [{ changes: [{ value: { messages: [{ from: '21652517581', type: 'text', text: { body: 'stop' } }] } }] }] })

  it('accepte une signature calculée avec le bon secret', async () => {
    expect(await verifySignature(SECRET, BODY, await sign(SECRET, BODY))).toBe(true)
  })

  it('refuse une signature calculée avec un autre secret', async () => {
    expect(await verifySignature(SECRET, BODY, await sign('mauvais-secret', BODY))).toBe(false)
  })

  it('refuse un corps modifié après signature (le contenu est bien couvert)', async () => {
    const s = await sign(SECRET, BODY)
    const tampered = BODY.replace('stop', 'start')
    expect(await verifySignature(SECRET, tampered, s)).toBe(false)
  })

  it('refuse une signature absente ou mal préfixée', async () => {
    expect(await verifySignature(SECRET, BODY, undefined)).toBe(false)
    expect(await verifySignature(SECRET, BODY, '')).toBe(false)
    const s = await sign(SECRET, BODY)
    expect(await verifySignature(SECRET, BODY, s.replace('sha256=', ''))).toBe(false)
    expect(await verifySignature(SECRET, BODY, s.replace('sha256=', 'sha1='))).toBe(false)
  })

  it('refuse tout si aucun App Secret n’est configuré', async () => {
    // Sans secret, on ne peut RIEN vérifier : accepter serait pire que refuser.
    expect(await verifySignature('', BODY, await sign(SECRET, BODY))).toBe(false)
  })

  it('refuse une signature de longueur différente sans lever d’exception', async () => {
    expect(await verifySignature(SECRET, BODY, 'sha256=abc')).toBe(false)
  })
})

describe('F83 — normalisation des numéros', () => {
  it('complète un numéro tunisien local avec l’indicatif 216', () => {
    // Sans cette règle, Meta refuse l'envoi et l'erreur ne dit pas pourquoi.
    expect(waNumber('52517581')).toBe('21652517581')
  })

  it('conserve un numéro déjà international', () => {
    expect(waNumber('+216 52 517 581')).toBe('21652517581')
    expect(waNumber('21652517581')).toBe('21652517581')
    expect(waNumber('+33 6 12 34 56 78')).toBe('33612345678')
  })

  it('retire les séparateurs et laisse un numéro vide vide', () => {
    expect(waNumber(' 52 517-581 ')).toBe('21652517581')
    expect(waNumber('')).toBe('')
    expect(waNumber('abc')).toBe('')
  })
})

describe('F83 — vue publique sans secret', () => {
  it('ne contient jamais le jeton ni l’App Secret', () => {
    const pub: any = whatsappPublic({
      token: 'EAAG-secret-tres-long', phoneNumberId: '123456789', wabaId: 'w1',
      verifyToken: 'v', appSecret: 'shh', displayPhone: '+216 52 517 581',
      verifiedName: 'École Test', source: 'tenant'
    })
    const flat = JSON.stringify(pub)
    expect(flat).not.toContain('EAAG-secret-tres-long')
    expect(flat).not.toContain('shh')
    expect(pub.configured).toBe(true)
    expect(pub.own).toBe(true)
    expect(pub.signature_verified).toBe(true)
  })

  it('signale une configuration sans App Secret (signature non vérifiable)', () => {
    const pub = whatsappPublic({
      token: 't', phoneNumberId: '1', wabaId: '', verifyToken: 'v', appSecret: '',
      displayPhone: '', verifiedName: '', source: 'tenant'
    })
    expect(pub.signature_verified).toBe(false)
  })

  it('n’est pas « configuré » s’il manque l’identifiant du numéro', () => {
    const pub = whatsappPublic({
      token: 't', phoneNumberId: '', wabaId: '', verifyToken: '', appSecret: '',
      displayPhone: '', verifiedName: '', source: 'tenant'
    })
    expect(pub.configured).toBe(false)
  })
})

describe('F83 — jeton de vérification du webhook', () => {
  it('produit un jeton long, urlsafe et différent à chaque appel', () => {
    const a = newVerifyToken(), b = newVerifyToken()
    expect(a.length).toBeGreaterThanOrEqual(40)
    expect(a).not.toBe(b)
    // base64url : pas de « + », « / » ni « = », qui casseraient une URL de webhook.
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/)
  })
})
