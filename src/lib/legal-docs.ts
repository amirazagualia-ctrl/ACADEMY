// Documents juridiques de fond (F80) — suite de src/lib/legal.ts.
//
// Ce fichier ne contient QUE du contenu rédactionnel. Aucun identifiant légal n'y est
// inventé : ils arrivent par les jetons @@…@@ remplacés à l'affichage (voir interpolate).
// Les indications purement techniques (durées de session, itérations de hachage, cookies)
// sont, elles, vérifiables dans le code : elles sont exactes et ne doivent pas être
// « embellies », car une politique de confidentialité inexacte est un manquement en soi.
import type { LegalDoc } from './legal'

// ============================================================================
// POLITIQUE DE CONFIDENTIALITÉ — le document central
// ============================================================================
const confidentialite: LegalDoc = {
  slug: 'confidentialite',
  title: 'Politique de confidentialité',
  titleAr: 'سياسة الخصوصية',
  summary: "Qui traite vos données, pour quelles finalités, pendant combien de temps et comment exercer vos droits.",
  audience: 'tous',
  sections: [
    {
      id: 'qui',
      title: '1. Qui est responsable de vos données',
      html: `<p>Deux acteurs interviennent, et leurs rôles sont différents :</p>
<ul>
  <li><b>Votre établissement scolaire est le responsable du traitement.</b> C'est lui qui décide quelles données sont collectées, pourquoi, qui peut les consulter et combien de temps elles sont conservées. Il en répond devant vous et devant l'autorité de contrôle (loi organique n° 2004-63 du 27 juillet 2004 ; article 4, point 7, du RGPD).</li>
  <li><b>@@ENTITY@@ est sous-traitant</b> pour ces données : elle héberge et exploite la plateforme pour le compte de l'établissement, sur ses instructions documentées, et ne les utilise pas pour son propre compte.</li>
  <li><b>@@ENTITY@@ est responsable de traitement</b> pour les données strictement nécessaires à la fourniture du service : votre adresse électronique, votre mot de passe (sous forme hachée), votre journal de connexion et vos préférences.</li>
</ul>
<p class="warn"><b>Conséquence pratique :</b> pour consulter, corriger ou supprimer une note, une absence ou un document scolaire, adressez-vous d'abord à <b>votre établissement</b>. Pour votre compte de connexion, vous pouvez aussi nous écrire à <a href="mailto:@@DPO@@">@@DPO@@</a>.</p>`
    },
    {
      id: 'donnees',
      title: '2. Quelles données sont traitées',
      html: `<p><b>a) Données des élèves</b> — identité et état civil, date de naissance, niveau et classe, coordonnées du représentant légal, présences et absences, notes et évaluations, bulletins, frais de scolarité et paiements, documents déposés, photographie si l'établissement l'ajoute.</p>
<p><b>b) Données des enseignants et du personnel</b> — identité, coordonnées professionnelles, matière enseignée, classes et élèves affectés, journal des actions effectuées dans la plateforme.</p>
<p><b>c) Données de compte</b> — nom, adresse électronique, numéro de téléphone si fourni, mot de passe haché (PBKDF2-SHA256, 100 000 itérations, jamais lisible par nos équipes), identifiant Google si vous utilisez ce mode de connexion, photo de profil Google, date de dernière connexion, adresse IP et appareil utilisé.</p>
<p><b>d) Données de navigation technique</b> — pages consultées, adresse IP, horodatage, identifiant de session. Ces traces servent à la sécurité (détection d'intrusion, blocage après tentatives répétées) et au diagnostic d'incident.</p>
<p class="note">Nous ne collectons <b>aucune</b> donnée de santé, aucune donnée biométrique, aucune opinion politique ou religieuse, et aucune donnée de géolocalisation précise. Si un établissement dépose un document contenant de telles informations, il le fait sous sa propre responsabilité de responsable du traitement.</p>`
    },
    {
      id: 'finalites',
      title: '3. Finalités et bases légales',
      html: `<div class="tbl"><table>
<thead><tr><th>Finalité</th><th>Base légale</th><th>Qui décide</th></tr></thead>
<tbody>
<tr><td>Tenue du dossier scolaire, notes, bulletins, absences</td><td>Mission d'intérêt public / obligation légale de l'établissement</td><td>L'établissement</td></tr>
<tr><td>Gestion des frais de scolarité et des paiements</td><td>Exécution du contrat de scolarité</td><td>L'établissement</td></tr>
<tr><td>Communication école ↔ familles (courriel, SMS, messagerie)</td><td>Exécution du contrat / intérêt légitime de l'établissement</td><td>L'établissement</td></tr>
<tr><td>Création et sécurité du compte de connexion</td><td>Exécution du contrat d'utilisation ; intérêt légitime à sécuriser le service</td><td>@@ENTITY@@</td></tr>
<tr><td>Journal d'audit et lutte contre la fraude</td><td>Intérêt légitime (sécurité des systèmes) ; obligation de sécurité</td><td>Les deux</td></tr>
<tr><td>Assistance par intelligence artificielle à la préparation de cours</td><td>Consentement de l'enseignant, ou intérêt légitime de l'établissement</td><td>L'établissement</td></tr>
</tbody></table></div>
<p>Aucune donnée n'est utilisée pour de la <b>publicité</b>, du <b>profilage commercial</b>, de la <b>vente</b> ou de la <b>réidentification</b>. Aucune décision produisant des effets juridiques à l'égard d'un élève n'est prise de manière entièrement automatisée.</p>`
    },
    {
      id: 'mineurs',
      title: '4. Données des mineurs : une attention particulière',
      html: `<p>La plateforme traite des données d'enfants. Trois règles s'appliquent sans exception :</p>
<ul>
  <li><b>Minimisation.</b> Seules les données utiles à la scolarité sont demandées. Aucun champ facultatif n'est rendu obligatoire par défaut.</li>
  <li><b>Consentement du représentant légal.</b> Il est requis pour la collecte de données d'un mineur (loi n° 2004-63) et pour la création d'un compte élève de moins de 16 ans. Il est recueilli par l'établissement lors de l'inscription, qui en conserve la preuve.</li>
  <li><b>Publication d'images.</b> Aucune photographie identifiante d'un élève n'est publiée sur un support accessible au public sans une autorisation écrite distincte du représentant légal, révocable à tout moment et sans justification.</li>
</ul>
<p>Un compte élève ne donne accès qu'aux données de cet élève. Un compte parent ne donne accès qu'aux enfants rattachés par leur code élève, et ce rattachement exige un code remis par l'école.</p>`
    },
    {
      id: 'destinataires',
      title: '5. Qui peut voir vos données',
      html: `<p><b>a) Au sein de la plateforme.</b> Les accès sont limités par rôle et par périmètre : l'administration voit son établissement ; un enseignant voit ses matières et les élèves qui lui sont affectés ; un parent voit ses enfants ; un élève se voit lui-même. Chaque établissement dispose d'une base de données distincte : aucun personnel d'un établissement ne peut accéder aux données d'un autre.</p>
<p><b>b) Sous-traitants techniques.</b> Pour fonctionner, le service s'appuie sur les prestataires suivants, liés par des engagements de confidentialité et de sécurité :</p>
<ul>
  <li><b>Cloudflare, Inc.</b> (États-Unis) — diffusion du site, calcul en périphérie, protection contre les attaques.</li>
  <li><b>Supabase, Inc.</b> — hébergement des bases de données PostgreSQL, région <b>@@REGION@@</b>.</li>
  <li><b>Resend</b> — acheminement des courriels transactionnels.</li>
  <li><b>Twilio</b> — envoi de messages courts (SMS).</li>
  <li><b>Telegram</b> — envoi de messages instantanés, lorsque l'établissement active ce canal.</li>
  <li><b>Google LLC</b> — uniquement si vous choisissez « Continuer avec Google » : vérification de votre identité.</li>
  <li><b>Prestataire d'intelligence artificielle</b>, lorsque l'établissement active l'assistance IA : traitement des seuls textes soumis par l'enseignant.</li>
</ul>
<p>La liste complète, la localisation et l'objet de chaque transfert figurent dans la <a href="/sous-traitance">politique de sous-traitance</a>.</p>
<p><b>c) Autorités.</b> Une communication n'a lieu que sur réquisition légale d'une autorité judiciaire ou administrative compétente, ou pour constater une infraction, dans les conditions prévues par la loi.</p>
<p><b>d) Aucune revente.</b> Vos données ne sont jamais vendues, louées ou échangées.</p>`
    },
    {
      id: 'transferts',
      title: '6. Transferts hors de Tunisie',
      html: `<p>L'infrastructure est répartie géographiquement. Des données peuvent donc être traitées hors du territoire tunisien, notamment aux États-Unis (Cloudflare) et dans l'Union européenne (<b>@@REGION@@</b> pour les bases de données).</p>
<p>Ces transferts sont encadrés par :</p>
<ul>
  <li>les <b>clauses contractuelles types</b> de la Commission européenne, complétées par des mesures techniques (chiffrement en transit et au repos, isolation par établissement, accès restreint et journalisé) ;</li>
  <li>les engagements de sécurité et de confidentialité de chaque prestataire ;</li>
  <li>le principe de <b>minimisation</b> : un prestataire ne reçoit que les données nécessaires à sa fonction. Un service de courriel ne reçoit pas les notes ; un service de paiement ne reçoit pas le dossier scolaire ; un fournisseur d'IA ne reçoit pas l'identité de l'élève.</li>
</ul>
<p>Conformément au chapitre de la loi n° 2004-63 relatif aux transferts à l'étranger, tout transfert doit être autorisé par l'Instance nationale de protection des données personnelles (INPDP). L'éditeur tient à la disposition des établissements l'état des autorisations obtenues pour chaque prestataire.</p>`
    },
    {
      id: 'durees',
      title: '7. Durées de conservation',
      html: `<div class="tbl"><table>
<thead><tr><th>Catégorie</th><th>Durée</th><th>Fondement</th></tr></thead>
<tbody>
<tr><td>Dossier scolaire (notes, absences, bulletins)</td><td>Durée de la scolarité, puis archivage selon les obligations de l'établissement</td><td>Obligations archivistiques de l'établissement</td></tr>
<tr><td>Documents déposés (supports, justificatifs)</td><td>Durée de leur utilité pédagogique, puis suppression</td><td>Instruction de l'établissement</td></tr>
<tr><td>Éléments supprimés (corbeille)</td><td><b>30 jours</b> — restauration possible, puis effacement</td><td>Intérêt légitime (récupération d'erreur)</td></tr>
<tr><td>Compte utilisateur</td><td>Tant que le compte est actif, puis 12 mois après la dernière connexion</td><td>Intérêt légitime (réactivation)</td></tr>
<tr><td>Session d'accès</td><td><b>7 jours</b> (jeton d'accès), <b>30 jours</b> (jeton de renouvellement)</td><td>Sécurité du service</td></tr>
<tr><td>Journal d'audit (qui a fait quoi)</td><td>12 mois</td><td>Intérêt légitime (traçabilité, sécurité)</td></tr>
<tr><td>Traces de connexion et tentatives échouées</td><td>12 mois</td><td>Sécurité (détection de force brute)</td></tr>
<tr><td>Données de facturation</td><td>10 ans</td><td>Obligations comptables</td></tr>
</tbody></table></div>
<p>À l'expiration de ces durées, les données sont supprimées ou rendues irréversibles. Une demande de suppression anticipée émanant d'un établissement est exécutée dans un délai de trente (30) jours, sous réserve de ses propres obligations d'archivage.</p>`
    },
    {
      id: 'droits',
      title: '8. Vos droits',
      html: `<p>Vous disposez des droits suivants (loi n° 2004-63 ; articles 15 à 22 du RGPD) :</p>
<ul>
  <li><b>Accès</b> — savoir quelles données vous concernent sont traitées et en obtenir copie.</li>
  <li><b>Rectification</b> — faire corriger une donnée inexacte ou incomplète.</li>
  <li><b>Effacement</b> — obtenir la suppression, dans les limites des obligations légales de l'établissement.</li>
  <li><b>Limitation</b> — geler l'usage de vos données le temps d'une vérification.</li>
  <li><b>Opposition</b> — vous opposer à un traitement fondé sur l'intérêt légitime.</li>
  <li><b>Portabilité</b> — recevoir vos données dans un format structuré et lisible.</li>
  <li><b>Retrait du consentement</b> — à tout moment, sans effet rétroactif.</li>
  <li><b>Directives post-mortem</b> — sur le sort de vos données après votre décès.</li>
</ul>
<p><b>Comment exercer ces droits.</b> Écrivez à <a href="mailto:@@DPO@@">@@DPO@@</a> en précisant l'objet de la demande. Une réponse est apportée dans un délai de <b>trente (30) jours</b>, prolongeable de deux mois pour les demandes complexes, avec information motivée. Une pièce justificative d'identité peut être demandée en cas de doute raisonnable — jamais plus que le nécessaire.</p>
<p><b>Si votre demande porte sur un dossier scolaire</b>, l'établissement en est le destinataire légitime : nous lui transmettons la demande et vous accompagnons techniquement. Nous ne modifions pas un dossier scolaire sur demande directe sans son accord.</p>`
    },
    {
      id: 'reclamation',
      title: '9. Réclamation auprès d’une autorité',
      html: `<p>Si la réponse apportée ne vous satisfait pas, vous pouvez saisir :</p>
<ul>
  <li><b>En Tunisie :</b> l'<b>Instance nationale de protection des données personnelles (INPDP)</b>, autorité administrative indépendante créée par la loi n° 2004-63, compétente pour recevoir les plaintes relatives au traitement de données personnelles.</li>
  <li><b>Dans l'Union européenne :</b> l'autorité de contrôle de votre pays de résidence habituelle, de votre lieu de travail ou du lieu de la violation (article 77 du RGPD).</li>
</ul>
<p>Nous vous invitons toutefois à nous contacter d'abord : la plupart des difficultés se règlent en quelques jours.</p>`
    },
    {
      id: 'incident',
      title: '10. En cas de violation de données',
      html: `<p>En cas d'accès non autorisé, de perte ou d'altération de données personnelles, l'éditeur :</p>
<ul>
  <li>informe <b>l'établissement concerné sans délai injustifié</b> et, au plus tard, dans un délai de <b>72 heures</b> après en avoir pris connaissance, avec la nature de l'incident, les catégories de données concernées, les mesures prises et celles recommandées ;</li>
  <li>documente l'incident dans un registre interne ;</li>
  <li>accompagne l'établissement dans sa propre notification à l'autorité de contrôle et, si un risque élevé subsiste, dans l'information des personnes concernées, décision qui lui appartient en tant que responsable du traitement.</li>
</ul>`
    },
    {
      id: 'contact',
      title: '11. Contact',
      html: `<p>Délégué à la protection des données : <a href="mailto:@@DPO@@">@@DPO@@</a><br>
Éditeur : @@ENTITY@@ — @@ADDRESS@@, @@COUNTRY@@<br>
Version de la présente politique : <b>@@VERSION@@</b> (en vigueur le @@DATE@@).</p>`
    }
  ]
}

// ============================================================================
// COOKIES
// ============================================================================
const cookies: LegalDoc = {
  slug: 'cookies',
  title: 'Cookies et traceurs',
  summary: "Les quatre cookies utilisés, leur finalité exacte et l'absence de traceur publicitaire.",
  audience: 'tous',
  sections: [
    {
      id: 'principe',
      title: '1. Principe',
      html: `<p>La plateforme n'utilise <b>aucun traceur publicitaire, aucun pixel de réseau social et aucun outil de mesure d'audience tiers</b>. Les seuls cookies déposés sont strictement nécessaires au fonctionnement du service : sans eux, vous ne pouvez pas rester connecté.</p>
<p>Ces cookies étant indispensables, ils ne requièrent pas de consentement préalable (article 5, paragraphe 3, de la directive ePrivacy). Vous pouvez néanmoins les refuser ou les supprimer dans les réglages de votre navigateur — vous devrez alors vous reconnecter à chaque visite.</p>`
    },
    {
      id: 'liste',
      title: '2. Liste des cookies',
      html: `<div class="tbl"><table>
<thead><tr><th>Nom</th><th>Finalité</th><th>Durée</th><th>Nature</th></tr></thead>
<tbody>
<tr><td><code>rahma_sess</code></td><td>Maintien de votre session connectée. Contient un jeton signé ; <b>inaccessible au JavaScript</b> de la page (HttpOnly).</td><td>7 jours</td><td>Strictement nécessaire</td></tr>
<tr><td><code>rahma_refresh</code></td><td>Renouvellement silencieux de la session sans redemander le mot de passe. Seul le condensat SHA-256 du secret est stocké côté serveur.</td><td>30 jours</td><td>Strictement nécessaire</td></tr>
<tr><td><code>rahma_csrf</code></td><td>Protection contre les requêtes forgées (CSRF). Lisible par le JavaScript par construction : cette valeur n'est pas un secret.</td><td>Session</td><td>Strictement nécessaire</td></tr>
<tr><td><code>tenant</code></td><td>Mémorise l'établissement choisi afin de servir l'identité visuelle et la base de données correspondantes.</td><td>1 an</td><td>Strictement nécessaire / préférence</td></tr>
</tbody></table></div>
<p>Aucun de ces cookies ne permet de vous suivre sur d'autres sites. Aucun n'est partagé avec un tiers.</p>`
    },
    {
      id: 'stockage',
      title: '3. Stockage local du navigateur',
      html: `<p>La plateforme utilise le stockage local du navigateur pour des <b>préférences d'interface</b> : menu replié ou déployé, groupes de navigation ouverts, thème choisi. Ces valeurs restent sur votre appareil, ne sont transmises à personne et ne servent à aucun suivi. Vous pouvez les effacer à tout moment en vidant les données du site.</p>
<p class="note">Le jeton de connexion n'est <b>jamais</b> stocké dans le stockage local : il vit exclusivement dans un cookie HttpOnly, inaccessible au JavaScript. C'est ce qui rend une session révocable et protège contre le vol de jeton par injection de script.</p>`
    },
    {
      id: 'gestion',
      title: '4. Comment les maîtriser',
      html: `<p>Vous pouvez supprimer ou bloquer les cookies depuis les réglages de votre navigateur (Chrome, Firefox, Safari, Edge). Le blocage du cookie <code>tenant</code> entraîne l'affichage de l'établissement par défaut ; le blocage de <code>rahma_sess</code> empêche toute connexion.</p>
<p>Pour révoquer une session sans toucher aux cookies : Paramètres → Mon compte → <b>Sessions actives</b> → déconnecter l'appareil, ou « déconnecter tous les appareils ».</p>`
    }
  ]
}

// ============================================================================
// SÉCURITÉ
// ============================================================================
const securite: LegalDoc = {
  slug: 'securite',
  title: 'Sécurité des données',
  summary: "Mesures techniques et organisationnelles réellement mises en œuvre, et quoi faire en cas d'incident.",
  audience: 'etablissements',
  sections: [
    {
      id: 'approche',
      title: '1. Approche : refus par défaut',
      html: `<p>Chaque route de l'interface de programmation est fermée par défaut. Elle n'est accessible que si elle figure explicitement dans la liste blanche des routes publiques, ou si la requête porte une session valide. Ce choix est délibéré : une route oubliée reste fermée au lieu de devenir une porte ouverte.</p>
<p>Chaque écriture est, en plus, protégée contre les requêtes forgées (double-submit CSRF avec comparaison à temps constant), et une politique de sécurité du contenu (CSP) limite les sources de scripts exécutables.</p>`
    },
    {
      id: 'mesures',
      title: '2. Mesures mises en œuvre',
      html: `<div class="tbl"><table>
<thead><tr><th>Domaine</th><th>Mesure</th></tr></thead>
<tbody>
<tr><td>Mots de passe</td><td>PBKDF2-SHA256, 100 000 itérations, sel aléatoire par compte. Aucun mot de passe en clair n'est stocké ni journalisé.</td></tr>
<tr><td>Sessions</td><td>Cookie HttpOnly + Secure + SameSite=Lax ; jeton signé ; session enregistrée en base et révocable instantanément ; renouvellement séparé (30 jours).</td></tr>
<tr><td>Vol de session</td><td>Un jeton sans session vivante en base est refusé : la révocation est donc effective même si un jeton a été recopié.</td></tr>
<tr><td>Isolation</td><td>Un projet de base de données distinct par établissement. Le cloisonnement est vérifié côté serveur, jamais côté navigateur.</td></tr>
<tr><td>Transit</td><td>HTTPS obligatoire, HSTS, redirection des requêtes non chiffrées.</td></tr>
<tr><td>Clés et secrets</td><td>Stockés dans le gestionnaire de secrets de la plateforme d'hébergement, jamais dans le dépôt de code, jamais dans le navigateur.</td></tr>
<tr><td>Traçabilité</td><td>Journal d'audit horodaté des actions sensibles (création de compte, connexion, modification, suppression), conservé 12 mois.</td></tr>
<tr><td>Force brute</td><td>Blocage progressif après tentatives répétées, par compte et par adresse IP.</td></tr>
<tr><td>Documents</td><td>Filigrane automatique (logo, auteur, mention de copyright) et empreinte SHA-256 enregistrée dans un registre d'authenticité vérifiable publiquement.</td></tr>
<tr><td>Sauvegardes</td><td>Sauvegardes régulières des bases ; restauration testée. Une exportation complète reste possible à tout moment par l'établissement.</td></tr>
<tr><td>Cloisonnement des rôles</td><td>Un enseignant n'accède qu'à ses matières et à ses élèves affectés ; un enseignant nouvellement inscrit est créé inactif jusqu'à validation par l'administration.</td></tr>
</tbody></table></div>`
    },
    {
      id: 'limites',
      title: '3. Ce que la technique ne peut pas remplacer',
      html: `<p>Aucune mesure technique ne protège contre un identifiant partagé, un mot de passe communiqué par message, ou un poste de travail laissé ouvert. Trois réflexes réduisent l'essentiel du risque :</p>
<ul>
  <li>un compte par personne, jamais un compte partagé entre collègues ;</li>
  <li>un mot de passe long et unique, différent de celui d'une messagerie personnelle ;</li>
  <li>la déconnexion des postes partagés (salle des professeurs, secrétariat) et la vérification régulière des « Sessions actives ».</li>
</ul>`
    },
    {
      id: 'incident',
      title: '4. Signaler un incident de sécurité',
      html: `<p>Toute faille suspectée, tout accès anormal ou toute fuite présumée doit être signalée sans délai à <a href="mailto:@@EMAIL@@">@@EMAIL@@</a>, avec la page concernée, l'heure et, si possible, une capture d'écran.</p>
<p class="warn"><b>Divulgation responsable.</b> Si vous êtes chercheur en sécurité et découvrez une vulnérabilité, ne testez pas sur des données réelles d'élèves, n'extrayez pas de données et ne publiez rien avant notre réponse. Nous nous engageons à accuser réception sous 48 heures et à ne pas engager de poursuite contre une divulgation faite de bonne foi, dans ces conditions.</p>`
    }
  ]
}

// ============================================================================
// SOUS-TRAITANCE (DPA)
// ============================================================================
const sousTraitance: LegalDoc = {
  slug: 'sous-traitance',
  title: 'Sous-traitance et registre des prestataires',
  summary: "Annexe de traitement des données : engagements de l'éditeur envers l'établissement et liste des prestataires.",
  audience: 'etablissements',
  sections: [
    {
      id: 'objet',
      title: '1. Objet et rôle des parties',
      html: `<p>La présente annexe s'applique à tout établissement utilisant la plateforme. Elle constitue l'<b>accord de sous-traitance</b> prévu à l'article 28 du RGPD et par la loi n° 2004-63.</p>
<ul>
  <li>L'<b>établissement</b> est responsable du traitement des données scolaires.</li>
  <li><b>@@ENTITY@@</b> est sous-traitant : elle traite ces données uniquement pour fournir le service, sur instruction documentée de l'établissement, et pour la durée du contrat.</li>
</ul>`
    },
    {
      id: 'engagements',
      title: '2. Engagements de l’éditeur',
      html: `<ol>
  <li><b>Instructions.</b> Traiter les données uniquement sur instruction documentée de l'établissement. Si une instruction nous paraît contraire à la loi, nous la signalons et pouvons la suspendre.</li>
  <li><b>Confidentialité.</b> Restreindre l'accès aux seules personnes qui en ont besoin pour le service, liées par une obligation de confidentialité, et journaliser leurs accès.</li>
  <li><b>Sécurité.</b> Mettre en œuvre les mesures décrites dans la page <a href="/securite">Sécurité des données</a> (article 32 du RGPD).</li>
  <li><b>Sous-traitants ultérieurs.</b> Ne recourir à un prestataire supplémentaire qu'après information préalable de l'établissement, qui dispose d'un délai de <b>trente (30) jours</b> pour s'y opposer. Le prestataire est soumis aux mêmes obligations.</li>
  <li><b>Assistance aux droits.</b> Aider l'établissement à répondre aux demandes d'accès, de rectification, d'effacement, de limitation et de portabilité.</li>
  <li><b>Violation de données.</b> Informer l'établissement sans délai injustifié et au plus tard sous <b>72 heures</b>, avec les éléments nécessaires à sa propre notification.</li>
  <li><b>Sort des données.</b> À la fin du contrat, restituer les données dans un format ouvert (export complet) et les supprimer, sauf obligation légale de conservation. Un certificat de suppression peut être délivré.</li>
  <li><b>Audit.</b> Fournir les informations nécessaires pour démontrer le respect de ces obligations et accepter un audit, au plus une fois par an, sur préavis de trente (30) jours et sans accès aux données d'autres établissements.</li>
  <li><b>Localisation.</b> Tenir à jour la liste des prestataires et leur localisation, et informer des transferts hors de Tunisie et des garanties associées.</li>
</ol>`
    },
    {
      id: 'obligations-etab',
      title: '3. Obligations de l’établissement',
      html: `<ul>
  <li>Disposer d'une base légale pour chaque traitement et en informer les familles (la plateforme fournit les pages nécessaires, mais l'information reste sa responsabilité).</li>
  <li>Recueillir le consentement du représentant légal pour les données d'un mineur et l'autorisation écrite distincte pour toute publication de photographie.</li>
  <li>Ne saisir que des données pertinentes : la plateforme n'a pas besoin du numéro de sécurité sociale, d'informations médicales ou de données judiciaires.</li>
  <li>Gérer les comptes et les habilitations : créer, suspendre et supprimer les accès au départ d'un membre du personnel.</li>
  <li>Répondre aux demandes des familles, avec notre assistance technique.</li>
</ul>`
    },
    {
      id: 'registre',
      title: '4. Registre des prestataires',
      html: `<div class="tbl"><table>
<thead><tr><th>Prestataire</th><th>Fonction</th><th>Données reçues</th><th>Localisation</th></tr></thead>
<tbody>
<tr><td>Cloudflare, Inc.</td><td>Diffusion, calcul en périphérie, protection anti-attaques</td><td>Requêtes HTTP, adresses IP</td><td>États-Unis / réseau mondial</td></tr>
<tr><td>Supabase, Inc.</td><td>Hébergement PostgreSQL</td><td>Données scolaires complètes (base isolée par établissement)</td><td>@@REGION@@</td></tr>
<tr><td>Resend</td><td>Courriels transactionnels</td><td>Adresse électronique, contenu du message</td><td>États-Unis / UE</td></tr>
<tr><td>Twilio</td><td>SMS</td><td>Numéro de téléphone, contenu du message</td><td>États-Unis</td></tr>
<tr><td>Telegram</td><td>Messages instantanés (optionnel)</td><td>Identifiant de discussion, contenu du message</td><td>International</td></tr>
<tr><td>Google LLC</td><td>Connexion OAuth (optionnelle)</td><td>Nom, courriel, photo de profil</td><td>États-Unis</td></tr>
<tr><td>Prestataire d'IA</td><td>Assistance à la préparation de cours (optionnel)</td><td>Textes soumis par l'enseignant, sans identité d'élève</td><td>Selon configuration de l'établissement</td></tr>
</tbody></table></div>
<p class="note">Chaque prestataire est engagé par des clauses contractuelles types et des mesures techniques de protection (chiffrement en transit, accès restreint, minimisation). Aucun prestataire ne reçoit l'ensemble des données : chacun ne reçoit que ce que sa fonction exige.</p>`
    }
  ]
}

// ============================================================================
// CGV — relation avec les établissements
// ============================================================================
const cgv: LegalDoc = {
  slug: 'cgv',
  title: 'Conditions de mise à disposition — établissements',
  summary: "Conditions dans lesquelles l'éditeur met gratuitement la plateforme à disposition d'un établissement.",
  audience: 'etablissements',
  sections: [
    {
      id: 'gratuite',
      title: '1. Une mise à disposition gratuite',
      html: `<p>La plateforme est mise à disposition des établissements scolaires <b>à titre gratuit</b> par <b>@@ENTITY@@</b>, dans un cadre non commercial.</p>
<p class="note"><b>Il n'y a donc ni prix, ni abonnement, ni facturation, ni taxe.</b> Les présentes conditions organisent uniquement les responsabilités réciproques liées à l'usage du service : elles ne constituent pas un contrat de vente.</p>
<p>Si l'éditeur devait un jour proposer une offre payante, elle ferait l'objet de conditions distinctes, soumises à l'acceptation préalable de l'établissement. Aucune somme ne peut être réclamée pour la période d'usage gratuit déjà écoulée.</p>`
    },
    {
      id: 'service',
      title: '2. Objet du service',
      html: `<p>Le service comprend : la mise à disposition de la plateforme pour un établissement, une base de données isolée, la gestion des comptes et des rôles, la tenue des dossiers élèves, des notes, des bulletins, des frais et des documents.</p>
<p>Le service est fourni « en l'état » et évolue : l'éditeur peut en modifier les fonctionnalités, sous réserve de ne pas supprimer une fonction essentielle sans préavis de trente (30) jours et d'en informer l'établissement.</p>`
    },
    {
      id: 'duree',
      title: '3. Durée et ouverture du service',
      html: `<ul>
  <li><b>Ouverture :</b> sur simple demande de l'établissement, après vérification de son existence et désignation d'un administrateur.</li>
  <li><b>Durée :</b> sans terme, pour la durée de l'année scolaire en cours et au-delà tant que les deux parties le souhaitent.</li>
  <li><b>Fin :</b> à tout moment, par l'une ou l'autre partie, par simple notification écrite, sans préavis ni indemnité.</li>
</ul>
<p>La gratuité n'emporte aucune obligation de maintien du service : l'éditeur peut y mettre fin, en respectant les obligations de l'article 6 (réversibilité et sort des données).</p>`
    },
    {
      id: 'obligations',
      title: '4. Obligations respectives',
      html: `<p><b>De l'éditeur :</b> fournir le service avec diligence, assurer la sécurité des données, respecter l'annexe de <a href="/sous-traitance">sous-traitance</a>, informer des incidents, garantir la réversibilité des données.</p>
<p><b>De l'établissement :</b> désigner un administrateur, gérer les habilitations de son personnel, ne saisir que des données pertinentes, disposer d'une base légale pour ses traitements, informer les familles, et respecter les présentes conditions.</p>
<p>L'établissement reste seul responsable du contenu pédagogique et des décisions scolaires prises au moyen de la plateforme.</p>`
    },
    {
      id: 'disponibilite',
      title: '5. Disponibilité et maintenance',
      html: `<p>L'éditeur s'efforce d'assurer la continuité du service et d'effectuer les maintenances hors des périodes sensibles (saisie des notes, publication des bulletins).</p>
<p>S'agissant d'un service gratuit, <b>aucun engagement de niveau de service (SLA) ni indemnité d'indisponibilité</b> n'est souscrit. Les interruptions imputables à l'hébergeur, à un opérateur de télécommunication, à un cas de force majeure ou à une attaque informatique d'ampleur exceptionnelle ne peuvent donner lieu à réclamation, sans préjudice de l'obligation d'information.</p>`
    },
    {
      id: 'reversibilite',
      title: '6. Réversibilité et sort des données',
      html: `<p>À tout moment, l'établissement peut exporter l'intégralité de ses données (élèves, notes, absences, frais, documents) dans des formats ouverts. En cas de fin de service, cet export est fourni sur demande dans un délai de trente (30) jours.</p>
<p>Passé un délai de <b>quatre-vingt-dix (90) jours</b> après la fin du service, les données sont définitivement supprimées, sauf obligation légale de conservation ou demande écrite de conservation prolongée. Un certificat de suppression peut être délivré.</p>
<p class="warn">L'établissement est invité à conserver de son côté une copie de ses données : la gratuité du service ne dispense pas d'une sauvegarde propre.</p>`
    },
    {
      id: 'responsabilite',
      title: '7. Responsabilité',
      html: `<p>L'éditeur met en œuvre les moyens nécessaires au bon fonctionnement du service, sans garantie de résultat. Il ne garantit ni l'exactitude des données saisies par l'établissement, ni l'adéquation du service à un besoin non expressément décrit.</p>
<p>La responsabilité de l'éditeur ne peut être engagée qu'en cas de faute prouvée, et ne couvre pas les dommages indirects (perte d'exploitation, perte de chance, atteinte à l'image).</p>
<p>Ces limitations ne s'appliquent pas en cas de faute lourde ou dolosive, d'atteinte à l'intégrité physique, ni en cas de manquement aux obligations de sécurité et de confidentialité prévues par la <a href="/sous-traitance">sous-traitance</a> et la <a href="/confidentialite">politique de confidentialité</a>, pour lesquelles la responsabilité de l'éditeur reste pleine et entière.</p>`
    },
    {
      id: 'resiliation',
      title: '8. Fin du service',
      html: `<p>En cas de manquement grave aux présentes conditions, non réparé dans les trente (30) jours suivant une notification écrite, la partie lésée peut y mettre fin de plein droit.</p>
<p>La fin du service ouvre droit, pour l'établissement, à l'export de ses données dans les conditions de l'article 6. Aucune somme n'étant versée, aucune restitution financière n'est due.</p>
<p>Les obligations de confidentialité et de sécurité survivent à la fin du service pendant la durée de conservation des données.</p>`
    },
    {
      id: 'droit',
      title: '9. Droit applicable',
      html: `<p>Les présentes conditions sont soumises au <b>droit tunisien</b>. Les parties recherchent une solution amiable pendant trente (30) jours avant toute action. À défaut, compétence est attribuée aux tribunaux de Tunis.</p>
<p>Lorsque l'établissement est établi dans l'Union européenne et que le traitement relève du RGPD, les dispositions impératives de son droit national qui lui sont plus favorables demeurent applicables.</p>`
    }
  ]
}

// ============================================================================
// CHARTE IA
// ============================================================================
const charteIa: LegalDoc = {
  slug: 'charte-ia',
  title: 'Charte d’usage de l’intelligence artificielle',
  summary: "Ce que l'IA assiste, ce qu'elle ne décide jamais, et les données qu'elle ne reçoit pas.",
  audience: 'tous',
  sections: [
    {
      id: 'principe',
      title: '1. Principe : l’IA assiste, l’humain décide',
      html: `<p>Les fonctions d'intelligence artificielle de la plateforme sont des <b>outils d'assistance</b> destinés aux enseignants et à l'administration. Elles produisent des propositions : une séquence de cours, une reformulation, une série d'exercices, un résumé.</p>
<p><b>Aucune décision produisant des effets sur un élève n'est prise de manière entièrement automatisée.</b> Une note, une sanction, une orientation, une décision d'admission ou de passage reposent toujours sur une décision humaine assumée par l'établissement.</p>`
    },
    {
      id: 'usages',
      title: '2. Usages encouragés',
      html: `<ul>
  <li>Préparer une séquence pédagogique et en varier la difficulté.</li>
  <li>Reformuler une consigne pour la rendre plus claire.</li>
  <li>Générer des exercices d'entraînement, ensuite relus et corrigés par l'enseignant.</li>
  <li>Traduire un support entre le français et l'arabe.</li>
  <li>Aider à la rédaction d'un commentaire de bulletin, toujours validé par l'enseignant.</li>
</ul>`
    },
    {
      id: 'interdits',
      title: '3. Usages proscrits',
      html: `<ul>
  <li><b>Noter automatiquement</b> un élève sans relecture humaine.</li>
  <li>Prendre une <b>décision disciplinaire</b>, d'orientation ou d'admission sur la seule base d'une sortie de modèle.</li>
  <li>Soumettre des <b>données identifiantes d'élèves</b> (nom, adresse, numéro, photographie, élément de santé) à un service d'IA externe.</li>
  <li>Utiliser ces fonctions pour <b>surveiller</b> ou <b>profiler</b> un élève, sa famille ou un membre du personnel.</li>
  <li>Faire passer un contenu généré pour un travail humain dans un cadre où l'authenticité est exigée.</li>
</ul>`
    },
    {
      id: 'donnees',
      title: '4. Données transmises aux modèles',
      html: `<p>Seul le <b>texte soumis par l'utilisateur</b> est transmis au fournisseur de modèle, avec les paramètres de la demande. Les données d'élèves ne servent <b>jamais</b> à entraîner un modèle, ni par l'éditeur, ni par le fournisseur : les contrats interdisent explicitement cet usage.</p>
<p>Les échanges avec le fournisseur sont chiffrés en transit. L'éditeur ne conserve pas l'historique des requêtes au-delà de ce qui est nécessaire au fonctionnement de la fonction concernée.</p>`
    },
    {
      id: 'transparence',
      title: '5. Transparence et recours',
      html: `<p>Les contenus produits par une fonction d'IA sont identifiables comme tels dans l'interface. Lorsqu'une famille ou un membre du personnel conteste un contenu généré, il peut le signaler à l'établissement, qui apprécie et corrige.</p>
<p>Une erreur manifeste d'un modèle n'a pas de valeur : elle n'engage ni la note, ni le dossier de l'élève. La décision humaine prévaut toujours.</p>`
    }
  ]
}

export const LEGAL_DOCS_EXTRA: LegalDoc[] = [confidentialite, cookies, securite, sousTraitance, cgv, charteIa]
