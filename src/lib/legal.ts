// Textes juridiques de la plateforme (F80).
//
// ARCHITECTURE JURIDIQUE — c'est elle qui commande tout le reste :
//   • L'ÉTABLISSEMENT est RESPONSABLE DU TRAITEMENT des données scolaires (identité,
//     notes, absences, frais, documents) : c'est lui qui décide pourquoi et comment
//     elles sont traitées. Loi organique tunisienne n° 2004-63 du 27 juillet 2004,
//     art. 3 ; RGPD (UE) 2016/679, art. 4-7 et 28.
//   • RAHMA ACADEMY est SOUS-TRAITANT : elle héberge et fait fonctionner le service
//     pour le compte de l'établissement, sur instruction documentée (annexe DPA).
//   • Pour les données de COMPTE et de NAVIGATION (courriel, mot de passe haché,
//     journal de connexion, cookies de session) qu'elle collecte pour elle-même,
//     Rahma Academy est responsable de traitement.
// Ce n'est pas une nuance de rédaction : cela détermine à qui l'on adresse une demande
// d'accès, qui notifie une violation à l'autorité, et qui répond d'une erreur de note.
//
// Les identifiants légaux (RNE, matricule fiscal, capital) ne sont JAMAIS inventés :
// ils viennent des secrets d'environnement et, à défaut, s'affichent explicitement
// comme « à compléter ». Publier un faux numéro RNE serait une fausse déclaration.
import type { Bindings } from '../types/bindings'
import { escapeHtml } from './utils'

/** Version des textes. À INCRÉMENTER à chaque modification de fond : c'est la preuve
 *  d'acceptation qui est conservée avec le compte (colonnes terms_version / terms_accepted_at). */
export const LEGAL_VERSION = '2026-11-28'
export const LEGAL_EFFECTIVE_DATE = '28 novembre 2026'

export type EditorCtx = {
  name: string; entity: string; legalForm: string; capital: string; rne: string;
  mf: string; address: string; email: string; phone: string; website: string;
  publisher: string; country: string; hostName: string; hostAddress: string;
  dpo: string; dataRegion: string
}

const val = (v: any) => String(v ?? '').trim()
const orTodo = (v: string, fallback = 'à compléter') => (v ? escapeHtml(v) : `<span class="todo">${fallback}</span>`)

/** Coordonnées de l'éditeur, tirées de la configuration d'environnement puis du défaut. */
export function editorCtx(env: Bindings & Record<string, any>, brand?: any): EditorCtx {
  const name = val(env.LEGAL_ENTITY) || val(brand?.name) || 'Rahma Academy'
  return {
    name,
    entity: name,
    legalForm: val(env.LEGAL_FORM),
    capital: val(env.LEGAL_CAPITAL),
    rne: val(env.LEGAL_RNE),
    mf: val(env.LEGAL_MF),
    address: val(env.LEGAL_ADDRESS) || val(brand?.address),
    email: val(env.LEGAL_EMAIL) || val(brand?.email) || 'contact@rahma-academy.tn',
    phone: val(env.LEGAL_PHONE) || val(brand?.phone),
    website: val(env.LEGAL_WEBSITE) || 'https://rahma-academy.pages.dev',
    publisher: val(env.LEGAL_PUBLISHER),
    country: val(env.LEGAL_COUNTRY) || 'Tunisie',
    hostName: 'Cloudflare, Inc.',
    hostAddress: '101 Townsend Street, San Francisco, CA 94107, États-Unis',
    dpo: val(env.LEGAL_DPO) || val(env.LEGAL_EMAIL) || 'dpo@rahma-academy.tn',
    dataRegion: val(env.SUPABASE_REGION) || 'Union européenne (Francfort)'
  }
}

/** Remplace les jetons @@X@@ par leur valeur échappée. Aucun HTML utilisateur n'entre ici. */
function interpolate(html: string, ctx: EditorCtx): string {
  const map: Record<string, string> = {
    '@@ENTITY@@': escapeHtml(ctx.entity),
    '@@LEGAL_FORM@@': orTodo(ctx.legalForm, 'forme juridique à compléter'),
    '@@CAPITAL@@': orTodo(ctx.capital, 'capital social à compléter'),
    '@@RNE@@': orTodo(ctx.rne, 'n° RNE à compléter'),
    '@@MF@@': orTodo(ctx.mf, 'matricule fiscal à compléter'),
    '@@ADDRESS@@': orTodo(ctx.address, 'siège social à compléter'),
    '@@EMAIL@@': escapeHtml(ctx.email),
    '@@PHONE@@': orTodo(ctx.phone, 'téléphone à compléter'),
    '@@WEBSITE@@': escapeHtml(ctx.website),
    '@@PUBLISHER@@': orTodo(ctx.publisher, 'directeur de la publication à compléter'),
    '@@COUNTRY@@': escapeHtml(ctx.country),
    '@@HOST@@': escapeHtml(ctx.hostName),
    '@@HOST_ADDRESS@@': escapeHtml(ctx.hostAddress),
    '@@DPO@@': escapeHtml(ctx.dpo),
    '@@REGION@@': escapeHtml(ctx.dataRegion),
    '@@VERSION@@': escapeHtml(LEGAL_VERSION),
    '@@DATE@@': escapeHtml(LEGAL_EFFECTIVE_DATE)
  }
  return html.replace(/@@[A-Z_]+@@/g, (m) => map[m] ?? m)
}

export type LegalSection = { id: string; title: string; html: string }
export type LegalDoc = {
  slug: string; title: string; titleAr?: string; summary: string;
  audience: 'etablissements' | 'utilisateurs' | 'tous';
  sections: LegalSection[]
}

// ============================================================================
// 1) MENTIONS LÉGALES
// ============================================================================
const mentionsLegales: LegalDoc = {
  slug: 'mentions-legales',
  title: 'Mentions légales',
  titleAr: 'المعلومات القانونية',
  summary: "Identification de l'éditeur, de l'hébergeur et des responsabilités éditoriales.",
  audience: 'tous',
  sections: [
    {
      id: 'editeur',
      title: '1. Éditeur de la plateforme',
      html: `<p>La plateforme <b>@@ENTITY@@</b> (ci-après « la Plateforme »), service de gestion scolaire en ligne, est éditée par :</p>
<ul>
  <li><b>Dénomination :</b> @@ENTITY@@</li>
  <li><b>Forme juridique :</b> @@LEGAL_FORM@@</li>
  <li><b>Capital social :</b> @@CAPITAL@@</li>
  <li><b>Registre national des entreprises (RNE) :</b> @@RNE@@</li>
  <li><b>Matricule fiscal :</b> @@MF@@</li>
  <li><b>Siège social :</b> @@ADDRESS@@, @@COUNTRY@@</li>
  <li><b>Courriel :</b> <a href="mailto:@@EMAIL@@">@@EMAIL@@</a> — <b>Téléphone :</b> @@PHONE@@</li>
  <li><b>Site :</b> <a href="@@WEBSITE@@" rel="noopener">@@WEBSITE@@</a></li>
  <li><b>Directeur de la publication :</b> @@PUBLISHER@@</li>
</ul>
<p class="note">Les mentions RNE, matricule fiscal et capital social sont publiées telles que déclarées par l'éditeur, conformément à la loi n° 2000-83 du 9 août 2000 relative aux échanges électroniques et au commerce électronique.</p>`
    },
    {
      id: 'hebergeur',
      title: '2. Hébergement et infrastructure',
      html: `<p>La Plateforme est hébergée par <b>@@HOST@@</b>, @@HOST_ADDRESS@@ (réseau de diffusion de contenu et fonctions de calcul en périphérie).</p>
<p>Les données scolaires sont stockées dans des bases de données PostgreSQL hébergées par <b>Supabase, Inc.</b>, dans la région <b>@@REGION@@</b>. Chaque établissement dispose d'une base distincte et isolée : aucune donnée scolaire n'est partagée entre établissements.</p>
<p>L'acheminement des courriels est assuré par <b>Resend</b>, l'envoi de messages courts et de messages instantanés par <b>Twilio</b> et <b>Telegram</b>, selon la configuration retenue par chaque établissement. La liste à jour des sous-traitants figure dans la <a href="/sous-traitance">politique de sous-traitance</a>.</p>`
    },
    {
      id: 'propriete',
      title: '3. Propriété intellectuelle',
      html: `<p>La structure générale de la Plateforme, les textes, les interfaces, les bases de données, les logos et les éléments graphiques sont la propriété exclusive de l'éditeur ou font l'objet d'une licence. Ils sont protégés par le Code de la propriété littéraire et artistique tunisien (loi n° 94-36 du 24 février 1994) et, le cas échéant, par le droit d'auteur applicable dans l'Union européenne.</p>
<p>Il est interdit de reproduire, représenter, adapter ou exploiter tout ou partie de la Plateforme sans autorisation écrite préalable, sous réserve des exceptions légales (courte citation, usage privé, interopérabilité).</p>
<p class="warn"><b>Contenus pédagogiques :</b> les supports, exercices, images et documents déposés par les enseignants ou les établissements restent la propriété de leurs auteurs. L'éditeur ne les réutilise pas à des fins commerciales et ne les diffuse pas auprès d'autres établissements.</p>`
    },
    {
      id: 'liens',
      title: '4. Liens et services tiers',
      html: `<p>La Plateforme peut contenir des liens vers des sites tiers (par exemple un service de paiement en ligne). L'éditeur n'exerce aucun contrôle sur ces sites et décline toute responsabilité quant à leur contenu, leurs conditions d'utilisation ou leurs pratiques en matière de données personnelles.</p>
<p>Les polices de caractères, bibliothèques d'interface et outils de rendu de documents sont chargés depuis des réseaux de diffusion publics ; aucune donnée scolaire n'y est transmise.</p>`
    },
    {
      id: 'signalement',
      title: '5. Signalement de contenu illicite',
      html: `<p>Tout contenu manifestement illicite (diffamation, atteinte à la vie privée, contenu portant atteinte à un mineur, contenu haineux) peut être signalé à <a href="mailto:@@EMAIL@@">@@EMAIL@@</a>, avec l'adresse de la page concernée et les motifs du signalement. Le signalement est traité dans un délai de sept (7) jours ouvrés.</p>`
    }
  ]
}

// ============================================================================
// 2) CONDITIONS GÉNÉRALES D'UTILISATION
// ============================================================================
const conditions: LegalDoc = {
  slug: 'conditions',
  title: "Conditions générales d'utilisation",
  titleAr: 'شروط الاستخدام',
  summary: "Règles d'accès au service, obligations des utilisateurs, responsabilités et résiliation.",
  audience: 'utilisateurs',
  sections: [
    {
      id: 'objet',
      title: '1. Objet et acceptation',
      html: `<p>Les présentes conditions régissent l'accès et l'utilisation de la Plateforme, service de gestion scolaire permettant de tenir les dossiers des élèves, les présences, les notes, les bulletins, les frais de scolarité, les documents administratifs et la communication entre l'établissement et les familles.</p>
<p>La Plateforme est mise à disposition par l'établissement scolaire qui vous a remis vos identifiants ou qui a ouvert l'accès à votre enfant. <b>Votre contrat de scolarité vous lie à l'établissement</b>, et non à l'éditeur : l'établissement décide de l'ouverture et de la fermeture des accès, des données publiées et de leur contenu.</p>
<p>L'acceptation est expresse : la création d'un compte suppose la case « J'accepte les conditions d'utilisation et la politique de confidentialité » cochée, et le serveur refuse la création si elle ne l'est pas.</p>
<p>Deux éléments sont conservés comme preuve : la <b>version</b> des textes acceptée et l'<b>horodatage du serveur</b> (jamais celui du navigateur, qui est modifiable). L'adresse IP de la création de compte figure dans le journal d'audit, avec la même finalité. Aucune donnée supplémentaire n'est collectée à cette seule fin.</p>`
    },
    {
      id: 'compte',
      title: '2. Compte et sécurité des identifiants',
      html: `<ul>
  <li>Un compte est strictement personnel. Le partage des identifiants est interdit : il engage votre responsabilité en cas d'accès non autorisé à des données d'élèves.</li>
  <li>Le mot de passe doit comporter au moins huit (8) caractères. Il est stocké sous forme de condensat (PBKDF2-SHA256, 100 000 itérations) : l'éditeur ne peut jamais le lire.</li>
  <li>Vous devez signaler sans délai toute utilisation non autorisée de votre compte à l'établissement et à <a href="mailto:@@EMAIL@@">@@EMAIL@@</a>.</li>
  <li>La connexion via Google (OAuth 2.0) est facultative. Elle transmet à la Plateforme votre nom, votre adresse électronique et votre photo de profil, avec votre accord au moment du consentement Google.</li>
  <li>Les sessions sont révocables : vous pouvez, à tout moment, déconnecter un appareil à distance depuis les paramètres du compte.</li>
</ul>`
    },
    {
      id: 'roles',
      title: '3. Rôles et périmètres d’accès',
      html: `<p>L'accès aux données est limité par le rôle attribué par l'établissement :</p>
<ul>
  <li><b>Administration :</b> gestion complète de l'établissement, des comptes et des années scolaires.</li>
  <li><b>Enseignant :</b> accès limité à ses matières et aux élèves qui lui sont affectés. Un compte enseignant est créé <b>inactif</b> et n'est activé qu'après vérification par l'administration.</li>
  <li><b>Parent / tuteur :</b> accès aux données de l'enfant rattaché par le code élève remis par l'école, et à lui seul.</li>
  <li><b>Élève :</b> accès à ses propres données.</li>
</ul>
<p>Toute tentative d'accès à des données hors de son périmètre (modification manuelle d'une adresse, d'un identifiant ou d'un paramètre) est une violation des présentes conditions et peut entraîner la suspension immédiate du compte.</p>`
    },
    {
      id: 'mineurs',
      title: '4. Comptes de mineurs et consentement parental',
      html: `<p>La Plateforme traite des données d'élèves mineurs. Leur traitement est fondé sur la mission éducative de l'établissement et non sur un consentement publicitaire.</p>
<ul>
  <li><b>Moins de 16 ans :</b> la création d'un compte élève et le rattachement à un dossier nécessitent l'accord du titulaire de l'autorité parentale, donné à l'établissement lors de l'inscription ou via le compte parent.</li>
  <li><b>Consentement du représentant légal</b> exigé par la loi organique n° 2004-63 pour toute collecte de données concernant un mineur : il est recueilli par l'établissement, qui en conserve la preuve.</li>
  <li><b>Publication d'images :</b> la diffusion de photographies identifiantes d'élèves sur un support public exige une autorisation écrite distincte du représentant légal. Elle peut être retirée à tout moment et sans justification.</li>
</ul>`
    },
    {
      id: 'contenus',
      title: '5. Contenus déposés',
      html: `<p>Vous restez propriétaire des contenus que vous déposez (devoirs, supports de cours, justificatifs, photographies). Vous accordez à l'établissement et à l'éditeur une licence non exclusive, limitée à la durée d'utilisation du service et aux seuls besoins de son fonctionnement : stockage, affichage aux personnes autorisées, génération de documents et sauvegarde.</p>
<p>Vous garantissez détenir les droits nécessaires sur les contenus déposés et vous engagez à ne pas y faire figurer de données de tiers sans leur accord.</p>`
    },
    {
      id: 'acceptable',
      title: '6. Usage acceptable',
      html: `<p>Sont notamment interdits :</p>
<ul>
  <li>l'extraction massive ou la revente de données d'élèves ou d'enseignants ;</li>
  <li>l'usurpation d'identité, la création de comptes fictifs ou l'utilisation de données d'autrui ;</li>
  <li>la diffusion de contenus diffamatoires, haineux, violents ou portant atteinte à la dignité d'un élève ou d'un membre du personnel ;</li>
  <li>toute tentative de contournement des mesures de sécurité (injection, force brute, exploitation d'une faille) ;</li>
  <li>l'introduction de logiciels malveillants ou l'envoi massif de messages non sollicités ;</li>
  <li>l'usage de la Plateforme à des fins de surveillance abusive ou de harcèlement.</li>
</ul>
<p><b>Signalement et sanctions.</b> Une violation peut entraîner la suspension du compte, sa suppression et, le cas échéant, une plainte auprès des autorités compétentes, notamment sur le fondement de la législation relative à la lutte contre la cybercriminalité.</p>`
    },
    {
      id: 'ia',
      title: '7. Fonctions d’intelligence artificielle',
      html: `<p>Certaines fonctions assistent l'enseignant (préparation de séquences, reformulation, génération d'exercices, aide à la rédaction). Leur usage est encadré par la <a href="/charte-ia">charte d'usage de l'intelligence artificielle</a> :</p>
<ul>
  <li>aucune décision administrative ou pédagogique défavorable n'est prise de façon automatisée à l'égard d'un élève ;</li>
  <li>les contenus générés sont des propositions soumises à la relecture d'un professionnel ;</li>
  <li>les données des élèves ne servent pas à entraîner des modèles.</li>
</ul>`
    },
    {
      id: 'disponibilite',
      title: '8. Disponibilité et maintenance',
      html: `<p>L'éditeur s'efforce d'assurer la disponibilité du service, sans garantie d'absence d'interruption. Les opérations de maintenance sont, dans la mesure du possible, planifiées hors des périodes de forte activité (saisie des notes, publication des bulletins).</p>
<p>Une interruption temporaire ne peut donner lieu à indemnité, sauf faute lourde ou dolosive, ou accord contractuel contraire conclu avec l'établissement.</p>`
    },
    {
      id: 'responsabilite',
      title: '9. Responsabilité',
      html: `<p>L'éditeur répond de la fourniture du service dans les conditions du contrat conclu avec l'établissement. Il ne répond pas :</p>
<ul>
  <li>de l'exactitude des données saisies par l'établissement, les enseignants ou les familles ;</li>
  <li>d'une décision pédagogique, disciplinaire ou administrative prise par l'établissement ;</li>
  <li>d'un dommage résultant d'un partage d'identifiants par l'utilisateur ou d'une négligence de sa part ;</li>
  <li>d'un cas de force majeure, d'une attaque informatique d'une ampleur exceptionnelle ou d'une défaillance d'un réseau de télécommunication.</li>
</ul>
<p>Les présentes clauses ne limitent pas la responsabilité qui ne peut être exclue par la loi, notamment en cas de dommage corporel ou de faute lourde.</p>`
    },
    {
      id: 'resiliation',
      title: '10. Durée, suspension et suppression du compte',
      html: `<p>Le compte est ouvert pour la durée de la scolarité ou de la relation de travail avec l'établissement. Il est désactivé à la demande de l'établissement, à la fin de l'année scolaire pour un compte de personnel, ou à la demande de l'utilisateur.</p>
<p>La suppression d'un compte n'entraîne pas la suppression immédiate du dossier scolaire : celui-ci relève de l'établissement et reste soumis à ses obligations d'archivage. Voir la <a href="/confidentialite">politique de confidentialité</a>, section « Durées de conservation ».</p>`
    },
    {
      id: 'modification',
      title: '11. Modification des conditions',
      html: `<p>Toute modification substantielle est notifiée au moins trente (30) jours avant son entrée en vigueur, par courriel ou par un message affiché dans la Plateforme. En cas de désaccord, vous pouvez demander la fermeture de votre compte avant cette date. La version applicable est identifiée par sa date : <b>@@VERSION@@</b>.</p>`
    },
    {
      id: 'droit',
      title: '12. Droit applicable et règlement des litiges',
      html: `<p>Les présentes conditions sont soumises au <b>droit tunisien</b>. En cas de litige, les parties s'efforcent d'abord d'y trouver une solution amiable dans un délai de trente (30) jours à compter de la notification écrite du désaccord.</p>
<p>À défaut d'accord, compétence est attribuée aux tribunaux de Tunis, sauf disposition légale impérative contraire. Lorsque la personne concernée réside dans l'Union européenne et que le traitement est soumis au RGPD, elle conserve le bénéfice des dispositions protectrices de son pays de résidence, y compris le droit de saisir l'autorité de contrôle de celui-ci.</p>
<p><b>Consommateurs.</b> Si l'utilisateur agit en qualité de consommateur, les clauses du Code de la consommation tunisien qui lui sont plus favorables prévalent sur les présentes conditions.</p>`
    }
  ]
}

export const LEGAL_DOCS: LegalDoc[] = [mentionsLegales, conditions]

export function legalDoc(slug: string): LegalDoc | undefined {
  return LEGAL_DOCS.find(d => d.slug === slug)
}

export function renderDoc(doc: LegalDoc, ctx: EditorCtx): { title: string; html: string } {
  const html = doc.sections
    .map(s => `<section id="${s.id}" class="legal-section"><h2>${escapeHtml(s.title)}</h2>${interpolate(s.html, ctx)}</section>`)
    .join('\n')
  return { title: doc.title, html }
}

export { interpolate }
