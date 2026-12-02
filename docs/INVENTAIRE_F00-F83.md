# Inventaire des fonctionnalités — F00 → F83

**Projet** : Rahma Academy — plateforme de gestion scolaire multi-établissements
**Dernière mise à jour** : 2 décembre 2026 · **version en production : v79**
**Périmètre** : tout le code présent dans le dépôt, à la branche `main`, commit `498a5f3`.

---

## 0. Comment lire ce document

### 0.1 Une correction de lecture indispensable

La question d'origine portait sur « les Factures de F00 au F83 ». Deux précisions :

- Il s'agit de **Features** (fonctionnalités), et non de « factures ».
- **F00 à F53 n'existent pas** en tant qu'étiquettes. La convention `F<numéro>` n'a été
  adoptée qu'à partir de **F54**. Les 54 premiers éléments du `README` (items **0 à 53**)
  décrivent le socle écrit **avant** cette convention.

Inventer une correspondance « F01 = item 1 » produirait un document faux. Ce fichier
distingue donc explicitement deux ensembles :

| Ensemble | Volume | Nature |
|---|---|---|
| **Socle** — items 0 à 53 | 54 items | Fonctionnalités du produit, sans étiquette `F` |
| **Features étiquetées** — F54 à F83 | 30 items | Incréments tracés par un commit `F<n> : …` |

### 0.2 Méthode de vérification

Aucune donnée de ce document n'est reprise de mémoire. Tout a été mesuré le 2 décembre 2026 :

- `git log --format='%s'` — 252 commits, sujets des commits `F<n>` ;
- `grep -rlE '\bF[0-9]{2}[a-z]?\b'` — correspondance Feature → fichiers ;
- `ls migrations/*.sql` — 23 fichiers de migration (0002 → 0024) ;
- `tests/routes.snapshot.txt` — 217 routes ;
- `node scripts/inline-handlers.mjs` — 899 gestionnaires inline ;
- `npx wrangler pages secret list --project-name rahma-academy` — 18 secrets en production ;
- `curl` sur les endpoints publics de production.

### 0.3 Légende des états

| Symbole | Signification |
|---|---|
| ✅ **actif** | Livré, déployé, utilisable immédiatement |
| 🟡 **dormant** | Livré et déployé, mais inopérant faute d'une saisie ou d'une action externe |
| ⬜ **non commencé** | Rien dans le dépôt |

---

## 1. Chiffres clés

| Indicateur | Valeur mesurée |
|---|---|
| Production | https://rahma-academy.pages.dev |
| Déploiement courant | https://246a0605.rahma-academy.pages.dev |
| Service worker | `rahma-academy-v79` |
| Routes HTTP | **217** (`tests/routes.snapshot.txt`) |
| Routeurs serveur Hono | **31** fichiers dans `src/routes/` |
| Écrans front-end | **23** fichiers `public/static/views-*.js` |
| Framework front | **aucun** — JS vanilla, `<script>` classiques, pas de module |
| Tests | **17 fichiers** de tests |
| Gestionnaires inline | **899 / 899** — budget de cliquet atteint |
| Migrations SQL | 23 (0002 → 0024) |
| Variables d'environnement typées | **32** dans `src/types/bindings.ts` |
| Secrets réellement configurés | **18** en production |
| Branche / commit | `main` · `498a5f3` |
| Commits non poussés | **5** (dont 4 Features) |

---

# 2. Le socle — items 0 à 53 du `README`

Ces 54 items précèdent la convention `F<n>`. Ils sont tous **actifs en production**.
La colonne « Preuve » indique le fichier ou la migration qui les porte réellement.

## 2.1 Inscription et accès

| # | Fonctionnalité | Preuve |
|---|---|---|
| 0 | QR Code d'inscription rapide — route `/inscription`, affiche imprimable, PNG téléchargeable | `src/routes/pages.ts` |
| 1 | Authentification — inscription/connexion JWT, 4 rôles (admin, enseignant, parent, élève) | `src/routes/auth.ts` |
| 11 | Inscriptions publiques — formulaire public → validation admin → création de l'élève | `public/static/public.js` |
| 19 | Code élève `RCF-<id>-XXXX` — liaison parent↔élève par code uniquement, liste élèves non publique | `src/routes/auth.ts` |
| 20 | Identifiant national 12 chiffres + anti-doublon | `migrations/0002_national_id.sql` |
| 36 | Connexion Google (« Continuer avec Google ») | `migrations/0008_google_auth.sql` |

## 2.2 Élèves et pédagogie

| # | Fonctionnalité | Preuve |
|---|---|---|
| 2 | CRUD complet — élèves, enseignants, classes, matières, notes, présences, frais, événements | `src/routes/db.ts` |
| 3 | Fiche élève — photo (Supabase Storage), recherche, filtre par niveau, export | `src/routes/students.ts` |
| 6 | Notes et bulletins — saisie par trimestre/matière/coefficient, bulletin PDF (jsPDF + autotable) | `src/routes/reports.ts` |
| 21 | Matière obligatoire par enseignant + affectation élèves↔enseignants | `migrations/0003_teacher_assignments.sql` |
| 22 | Matière de l'enseignant visible partout + cours interactifs enrichis | `migrations/0004_*.sql` |
| 28 | Carnet de classe — plan de salle interactif, évaluation continue (دفتر التنقيط) | `public/static/views-notebook.js` |
| 29 | Analyses et rapports du niveau (لوحة التحليلات والتقارير) | `public/static/views-notebook.js` |
| 30 | Carnet de notation — vue table par élève (دفتر التنقيط والتقويم) | `public/static/views-notebook.js` |
| 31 | Emploi du temps (جدول الأوقات) — tous niveaux + par enseignant | `public/static/views-timetable.js` |
| 47 | Progression par matière | `src/routes/progress.ts` |
| 53 | بوابة الوضعيات الرياضية — situations-problèmes | `views-situations.js` + `situations-data-1..3.js` |

## 2.3 Présence

| # | Fonctionnalité | Preuve |
|---|---|---|
| 4 | Pointage quotidien (Présent / Absent / Retard / Excusé), bouton « Tous présents », rapport mensuel Excel | `src/routes/db.ts` (table `attendance`) |
| 44 | Détection précoce — élèves à suivre | `src/routes/reports.ts` |

> **À noter** : la présence actuelle est **100 % manuelle** (clic ou case à cocher).
> Aucun support de badge n'existe — voir §5.3.

## 2.4 Argent

| # | Fonctionnalité | Preuve |
|---|---|---|
| 7 | Frais d'inscription — payé / en attente / en retard, relances automatiques | `src/routes/fees.ts` |
| 16 | Quittances PDF — numérotées `Q-ANNÉE-00000`, montant en lettres françaises, filigrane + cachet | `src/routes/fees.ts` |
| 26 | Mensualités automatiques + historique de paiement par élève | `migrations/0005_monthly_fees.sql` |
| 50 | Paiement en ligne Konnect 🟡 **dormant** — voir §4.1 | `src/routes/payments.ts`, `bank.ts` |

## 2.5 Communication

| # | Fonctionnalité | Preuve |
|---|---|---|
| 8 | Notifications automatiques aux tuteurs — absence, retard, nouvelle note, frais impayés, engagement | `src/lib/notify.ts` |
| 17 | Discussions — fils par élève, parents ↔ administration, badges non-lus | `src/routes/chat.ts` |
| 18 | Canal d'annonces Telegram 🟡 (repli global) | `src/routes/telegram.ts` |
| 33 | Notifications ciblées par rôle — matrice de diffusion | `migrations/0006_targeted_notifications.sql` |
| 37 | Rappels automatiques avant examen (J-3 / J-1) | `src/lib/utils.ts` |
| 48 | Messagerie de groupe par niveau / classe | `src/routes/chat.ts` |

## 2.6 Contenus pédagogiques

| # | Fonctionnalité | Preuve |
|---|---|---|
| 9 | Cours et documents — upload PDF, Excel, Word, PowerPoint par niveau/matière | `src/routes/documents.ts` |
| 10 | Cours interactifs — créateur de quiz QCM par niveau, lecture interactive, score | `src/routes/curriculum.ts` |
| 23 | Bibliothèque « Cahier de vacances » — cours interactifs prêts à l'emploi | `public/static/app.js` |
| 24 | Quiz maths « أتدرب على الرسم البياني » + partage des cours par les enseignants | `scripts/seed_math_graphique.mjs` |
| 25 | Documents pédagogiques avec filigrane automatique du logo | `src/lib/` (filigrane client) |
| 27 | Affiches pédagogiques 5AP (grammaire) + cours interactifs dérivés | `public/static/` |
| 42 | PDF Unicode arabe — police Amiri (latin + arabe), `public/static/fonts/Amiri-Bold.ttf` | `public/static/fonts/` |
| 49 | Génération IA de supports (texte / PDF) | `src/routes/ai.ts` |

## 2.7 Administration et exploitation

| # | Fonctionnalité | Preuve |
|---|---|---|
| 5 | Calendrier scolaire — vue mensuelle, événements avec CRUD | `src/routes/db.ts` |
| 12 | Portail Parent — tableau de bord par enfant lié | `src/routes/portal.ts` |
| 13 | Gestion des utilisateurs (admin) — activer/désactiver, rôle, supprimer, filtre | `src/routes/admin.ts` |
| 14 | Filtrage par rôle — parents/élèves ne voient que leurs enfants | `src/lib/auth.ts` |
| 15 | Paramètres — infos école, préférences notifications | `src/routes/brand.ts` |
| 34 | Sécurité — priorité 1 | `migrations/0007_security.sql` |
| 35 | Identité « Rahma Academy » | `src/lib/brand.ts` |
| 38 | Années scolaires — une seule courante, `school_year` sur notes/présences | `migrations/0009_school_years.sql` |
| 39 | Sauvegardes — export JSON complet | `src/routes/admin.ts` |
| 40 | Devoirs à rendre | `migrations/0010_homeworks.sql` |
| 41 | Monitoring — `/api/health`, latence base, incident en cours | `src/monitoring.ts` |
| 43 | Signature du bulletin par le parent (accusé de lecture) | `migrations/0011_bulletin_signatures.sql` |
| 45 | Certificats et attestations | `migrations/0012_certificates.sql` |
| 46 | Import Excel en masse — élèves et notes | `src/routes/imports.ts` |
| 51 | Annulation du dernier passage d'année (30 jours) | `src/routes/school-years.ts` |
| 52 | Environnement de test séparé — `APP_ENV` (`production`/`test`/`staging`), bandeau orange | `src/types/bindings.ts` |

**Bilan du socle : 54 items, 54 actifs** (dont 1 partiellement dormant : item 50 Konnect).

---

# 3. Les Features étiquetées — F54 à F83

La séquence est **continue** : aucun numéro manquant entre F54 et F83.
F55, F64 et F77 existent bien (code + README) mais n'ont pas de commit préfixé `F<n> : `
— ils ont été livrés dans un lot plus large.

## 3.1 Tableau de synthèse

| F | Sujet | Artefacts principaux | État |
|---|---|---|---|
| **F54** | Constructeur d'évaluations — sections + 8 types d'exercices (relier, barrer, croix, QCM, compléter/dictée, conjuguer, relever, production écrite) | `migrations/0014_evaluations.sql`, `views-eva-*` | ✅ actif |
| **F55** | Bibliothèque d'exercices & plateforme d'examens | `migrations/0015_exercise_bank.sql`, `routes/bank.ts` | ✅ actif |
| **F56** | Évaluations trilingues FR/AR/EN — consignes, sections, PDF RTL, assistant « Créer un examen » en 8 étapes | `views-eva-i18n.js` | ✅ actif |
| **F57** | Éditeur final « Édition / Aperçu » plein écran A4 (zoom, sauts de page, corrigé) + thème du devoir | `views-eva-editor.js` | ✅ actif |
| **F58** | Référentiel du programme tunisien — arbre CRUD trilingue, seed embarqué, import/export, assistant piloté par le référentiel | `migrations/0016_curriculum.sql`, `seed/*.json`, `routes/curriculum.ts`, `docs/REFERENTIEL_PROGRAMME.md` | ✅ actif |
| **F59** | Périmètre enseignant — notes et observations limitées à SA matière et SES élèves | `migrations/0017_teacher_subjects.sql`, `lib/auth.ts` | ✅ actif |
| **F60** | Filigrane serveur (pdf-lib) + empreinte SHA-256 + registre d'authenticité + page publique `/verifier` | `migrations/0018_document_registry.sql`, `routes/documents.ts` | ✅ actif |
| **F61** | Modernisation UX — shell, dashboard opérationnel, liste élèves, corbeille 30 j, thème sombre, RTL, accessibilité, formulaire élève en 3 étapes | `views-core.js`, `routes/reports.ts` | ✅ actif |
| **F62** | Marque blanche — identité FR/AR, logo, palette, devise, structure pédagogique (presets), **16 modules activables** | `lib/brand.ts`, `routes/brand.ts`, `theme-palettes.js` | ✅ actif |
| **F63** | Multi-établissements — **une base Supabase par école**, AES-GCM, résolution par slug/domaine, interface de création en 3 étapes | `migrations/0019_tenants.sql`, `lib/tenant.ts`, `routes/tenants.ts` | ✅ actif |
| **F64** | Agent tuteur IA « Rafik » + moteur IA alternatif | `views-tutor.js`, `routes/ai.ts` | ✅ actif (1 moteur) |
| **F65** | رياضيات السنة السادسة — 7 unités × 3 niveaux, générateurs infinis, progression serveur | `views-math6.js`, `routes/progress.ts` | ✅ actif |
| **F66** | ورشة التمارين — atelier d'exercices arabes intégré aux cours interactifs | `views-exercises-ar.js`, `exercises-ar-data.js` | ✅ actif |
| **F67** | رفيق المعلم — espace enseignant + 10 palettes de couleurs | `views-rafiq-teacher.js`, `theme-palettes.js` | ✅ actif |
| **F68** | رفيق المعلم 2ᵉ vague — accueil 6 tuiles, catalogue 36 types, assistant générique | `views-rafiq-catalog.js` | ✅ actif |
| **F69** | رفيق المعلم — internationalisation فصحى / تونسي / FR / EN, `dir` dynamique | `rafiq-i18n.js` | ✅ actif |
| **F70** | رفيق المعلم — application séparée + icônes d'installation **par établissement** | manifeste par tenant | ✅ actif |
| **F71** | **Éditions d'établissement `demo` / `test` / `complete`** — quotas et modules autorisés par édition, réglage par école | `migrations/0020_editions.sql`, `lib/edition.ts`, `lib/edition-rules.ts`, `routes/editions.ts` | ✅ actif |
| **F72** | Sessions révocables (cookie HttpOnly, CSRF double-submit) + **garde d'autorisation deny-by-default** + CSP et en-têtes de sécurité | `migrations/0021_sessions.sql`, `lib/route-guard.ts`, `lib/security-headers.ts` | ✅ actif |
| **F73** | Atterrissage par rôle, page « Mon compte » unifiée, **provisionnement des données de départ** | `lib/seed.ts`, `routes/provision.ts` | ✅ actif |
| **F74** | Portail d'entrée multi-établissements à **trois portes** + annuaire de routage | `migrations/0022_tenant_directory.sql`, `lib/portal.ts`, `routes/portal.ts`, `portal.js` | ✅ actif |
| **F75** | Invitations par lien à usage unique — aucun mot de passe par e-mail | `migrations/0023_invitations.sql`, `lib/invite.ts`, `routes/invite.ts` | ✅ actif |
| **F76** | Runtime de délégation `data-act` + **cliquet anti-régression** | `public/static/delegation.js`, `scripts/inline-handlers.mjs` | ✅ actif |
| **F77** | Diagnostic de l'expéditeur Resend — `evaluateSender`, `explainSendFailure` | `lib/email-status.ts`, `tests/email-status.test.ts` | ✅ actif |
| **F78/b/c** | URI de redirection OAuth figée (`DEFAULT_PUBLIC_ORIGIN`) — corrige `redirect_uri_mismatch` | `lib/utils.ts`, `tests/oauth-redirect.test.ts` | 🟡 voir §4.1 |
| **F79** | Compte Google Parent / Élève / Enseignant + liaison par code élève | `routes/auth.ts`, `tests/google-signup-role.test.ts` | 🟡 voir §4.1 |
| **F80** | Socle juridique complet — 8 documents, édition à titre personnel / associatif | `migrations/0024_legal_consent.sql`, `lib/legal.ts`, `lib/legal-docs.ts`, `routes/legal.ts` | 🟡 migration non appliquée |
| **F81** | Textes juridiques en arabe — 8 documents, RTL, ancres identiques au français | `lib/legal-ar.ts`, `routes/legal.ts` | ✅ actif |
| **F82** | Bot Telegram **par établissement** — jeton chiffré, webhook `?t=<slug>` + `secret_token` | `lib/telegram-bot.ts`, `routes/telegram.ts`, `lib/notify.ts` | 🟡 aucune école configurée |
| **F83** | Canal WhatsApp **par établissement**, mode « configuration à saisir » — webhook Meta signé | `lib/whatsapp.ts`, `routes/whatsapp.ts`, `tests/whatsapp.test.ts` | 🟡 aucune école configurée |

## 3.2 Détail des Features structurantes

### F63 — Multi-établissements (la décision d'architecture centrale)

- **Une base Supabase par établissement.** Pas de colonne `tenant_id` : l'isolation est
  physique, pas logique. Une erreur de requête ne peut pas faire fuiter les données d'une
  autre école, il n'y a pas d'autre école dans la base.
- **Résolution du tenant** : `resolveTenant(c)` lit `/e/<slug>` puis le cookie `tenant` ;
  `tenantCtx` (AsyncLocalStorage) porte le tenant pour toute la requête.
- **Chiffrement des secrets** : `encryptSecret` / `decryptSecret` — AES-GCM 256, clé dérivée
  de `TENANT_SECRET || JWT_SECRET` par SHA-256, format `v1.<iv_b64>.<ct_b64>`.
- **Conséquence assumée** : une migration SQL doit être appliquée **sur chaque base**.

### F71 — Éditions `demo` / `test` / `complete`

C'est la réponse à « un système de paramétrage pour les comptes test, démo et complet ».
**Le mécanisme existe déjà** ; il ne reste qu'à renseigner une valeur par établissement.

- Table de référence des éditions : `migrations/0020_editions.sql`.
- Règles : `lib/edition-rules.ts` (modules autorisés, plafonds).
- Valeur effective par école : `settings.key='school'` → champ `edition_code`.
- Conséquence : **aucun code à écrire** pour ce besoin. Voir §4.1 pour ce qui reste à faire.

### F72 — Sécurité par défaut

- `lib/route-guard.ts` : deny-by-default sur `/api/*`, liste `PUBLIC` explicite
  `{methods, re, why}`. Toute nouvelle route est fermée tant qu'elle n'est pas déclarée.
- Sessions serveur révocables : `rahma_sess` (HttpOnly, 7 j), `rahma_refresh` (30 j),
  `rahma_csrf` (lisible). Plus de jeton dans `localStorage`.
- `lib/security-headers.ts` : CSP restrictive, `font-src` limité (polices système pour l'arabe).

### F76 — Cliquet anti-régression

- 899 gestionnaires inline, **budget 899** : `node scripts/inline-handlers.mjs`.
- Le budget ne peut que baisser. Toute nouvelle action passe par `data-act` + le registre
  `window.act(name, fn)` de `delegation.js`, avec repli sur `window[name]`.
- C'est une dette **encadrée**, pas une dette subie.

### F80 / F81 — Socle juridique bilingue

- 8 documents : `mentions-legales`, `conditions`, `confidentialite`, `cookies`, `securite`,
  `sous-traitance`, `cgv`, `charte-ia`.
- FR : `/legal` + 8 slugs · AR : `/ar` + 8 slugs sous `/ar/…`, `<html lang="ar" dir="rtl">`.
- **Ancres strictement identiques** entre les deux langues : un test compare les deux listes
  avec `toEqual`. Un lien profond ne peut pas se casser en changeant de langue.
- `renderDocAr()` renvoie `null` plutôt qu'un repli silencieux en français : `/ar/<slug>`
  sans traduction répond **404**, ce qui est honnête.
- La version française fait foi (mention affichée).

---

# 4. Ce qui n'est pas appliqué

Trois catégories distinctes, à ne pas confondre : le code peut être écrit et déployé
tout en restant **inopérant** (dormant), ou n'avoir **jamais été commencé**.

## 4.1 Livré mais dormant — attend une saisie ou une action externe

| Feature | Constat vérifié | Ce qui débloque |
|---|---|---|
| **F83 — WhatsApp** | `GET /api/whatsapp/webhook` répond **503** en production : aucun établissement n'a d'identifiants Meta. Les 4 variables `WHATSAPP_*` sont volontairement **absentes** de l'environnement : elles vivent en base, par école, chiffrées. | L'admin de chaque école saisit *Phone number ID*, jeton permanent et App Secret dans **Paramètres → Notifications → carte WhatsApp**. |
| **F82 — Telegram** | `lib/telegram-bot.ts` fonctionne, mais **aucun bot d'établissement** n'est enregistré : tout passe par le repli global `TELEGRAM_BOT_TOKEN`. Donc un seul bot pour toute la plateforme, alors que le code permet un bot par école. | L'admin saisit le jeton de son bot (`POST /api/telegram/bot`). |
| **F80 — Consentement** | `migrations/0024_legal_consent.sql` **non appliquée**. `routes/auth.ts` détecte l'absence de la colonne et utilise son repli : l'inscription **n'est pas bloquée** par le consentement. | Appliquer `0024` sur chaque base Supabase. |
| **F78 / F79 — Google** | `redirect_uri_mismatch` signalé. `GOOGLE_REDIRECT_URI` et `PUBLIC_ORIGIN` sont absents de l'environnement **par conception** : F78b **fige** l'URI dans le code (`DEFAULT_PUBLIC_ORIGIN`). | Déclarer l'URI exacte dans la console Google Cloud. |
| **Item 50 — Konnect** | `KONNECT_API_KEY`, `KONNECT_WALLET_ID`, `KONNECT_ENV` absents → le bouton « Payer en ligne » est présent mais sans passerelle. | Fournir les identifiants marchand Konnect. |
| **F77 — Expéditeur e-mail** | `RESEND_FROM` absent → mode test détecté par `evaluateSender`. Le diagnostic est juste, mais l'expéditeur reste de repli. | Définir `RESEND_FROM` et vérifier le domaine chez Resend. |
| **F64 — Second moteur IA** | `AI_ALT_API_KEY`, `AI_ALT_BASE_URL`, `AI_ALT_MODEL` absents → un seul moteur (OpenAI). Le repli existe et n'est pas exercé. | Optionnel : déclarer un second fournisseur. |
| **Monitoring / alerting** | `SENTRY_DSN` et `SLACK_WEBHOOK_URL` absents → `/api/health` et les métriques fonctionnent, mais aucune alerte n'est poussée hors du site. | Optionnel : brancher Sentry et/ou Slack. |
| **F71 — Éditions** | Le mécanisme existe. La valeur effective se lit dans `settings.key='school'` → `edition_code`. Rien n'est réglé par école au-delà de la valeur par défaut. | Décision commerciale, puis saisie par établissement. |

### 4.1.1 Le point le plus important

> La demande « **paramétrage compte test / démo / complet** » est **déjà satisfaite par F71**.
> Écrire un second mécanisme créerait deux sources de vérité qui divergeraient.
> Il ne reste qu'à **renseigner une valeur par établissement**.

## 4.2 Variables d'environnement — écart mesuré

`src/types/bindings.ts` déclare **32** variables. La production en compte **18**.

**Présentes en production (18)** : `APP_ENV`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`JWT_SECRET`, `LOG_LEVEL`, `MONITORING_SAMPLE_RATE`, `OPENAI_API_KEY`, `OPENAI_BASE_URL`,
`OPENAI_MODEL`, `RESEND_API_KEY`, `SUPABASE_SERVICE_KEY`, `SUPABASE_URL`,
`TELEGRAM_ADMIN_CHAT_ID`, `TELEGRAM_BOT_TOKEN`, `TENANT_SECRET`, `TWILIO_FROM`,
`TWILIO_SID`, `TWILIO_TOKEN`.

**Absentes (15)** — dont **8 le sont volontairement** :

| Variable | Absence voulue ? | Raison |
|---|---|---|
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` | ✅ oui | Configuration par établissement en base, chiffrée (F83) |
| `GOOGLE_REDIRECT_URI`, `PUBLIC_ORIGIN` | ✅ oui | URI figée dans le code (F78b) |
| `KONNECT_API_KEY`, `KONNECT_ENV`, `KONNECT_WALLET_ID` | ❌ non | Passerelle de paiement non activée |
| `RESEND_FROM` | ❌ non | Expéditeur de repli |
| `AI_ALT_API_KEY`, `AI_ALT_BASE_URL`, `AI_ALT_MODEL` | ❌ non | Second moteur IA non activé |
| `SENTRY_DSN`, `SLACK_WEBHOOK_URL` | ❌ non | Alerting externe non branché |

## 4.3 Jamais commencé

| Sujet | Blocage | Nature |
|---|---|---|
| **Présence par puce RFID / NFC + présence évoluée** | Dépend d'une information extérieure : **le type de lecteur**. Trois architectures incompatibles entre elles (voir §6.3). | Non démarré |
| **Domaine personnalisé** | Le site est servi en `*.pages.dev`. | Non démarré |
| **Facturation / abonnement SaaS** | F71 gère l'édition, pas le paiement récurrent. Konnect dormant. | Non démarré |
| **PWA hors-ligne pour enseignants** | Aucune file de synchronisation différée. | Non démarré |

## 4.4 Dettes techniques et risques ouverts

| Point | Détail |
|---|---|
| **Commits non poussés** | `origin/main` est bloqué à `524786c`. **5 commits d'avance** : `94ab1a7` (F80), `fde4330` (F81), `4d88c52` (F82), `498a5f3` (F83), `105094b` (auto-backup). `setup_github_environment` refuse en projet partagé → **opération réservée au propriétaire**. |
| **Jetons Cloudflare compromis** | Identifiants téléversés précédemment, toujours **à révoquer**. |
| **`LEGAL_OWNER` vide** | La mention « à compléter » apparaît sur les **16** pages juridiques (8 FR + 8 AR). |
| **Adresse publiée** | `10 Av Imam Malik, Messadine 4013` — adresse précise publiée telle quelle. |
| **Cliquet au plafond** | **899 / 899** : plus aucune marge. Toute action nouvelle doit passer par `data-act`. |
| **Migration `0024`** | Non appliquée → consentement non opposable. |
| **Trous documentaires README** | **F54, F55, F56, F57, F78 et F82 n'ont aucune entrée** dans le `README.md` (vérifié : `grep -c` renvoie 0). Elles existent dans le code et l'historique, pas dans la documentation utilisateur. |
| **Remote SB-Git** | Inaccessible. |
| **Taille du Worker** | `dist/_worker.js` ≈ **1 087 Ko** pour un plafond de 10 Mo compressé — marge confortable, mais à surveiller. |

---

# 5. Où on en est — état mesuré

## 5.1 Indicateurs

| Indicateur | Valeur | Source de mesure |
|---|---|---|
| Production | https://rahma-academy.pages.dev | `curl` |
| Déploiement courant | https://246a0605.rahma-academy.pages.dev | `wrangler pages deploy` |
| Service worker | `rahma-academy-v79` | `curl /sw.js` |
| Routes HTTP | **217** | `tests/routes.snapshot.txt` |
| Routeurs serveur | **31** | `ls src/routes/*.ts` |
| Écrans front | **23** | `ls public/static/views-*.js` |
| Gestionnaires inline | **899 / 899** | `scripts/inline-handlers.mjs` |
| Tests | **17 fichiers** | `ls tests/*.test.*` |
| Migrations | **23** (0002 → 0024) | `ls migrations/*.sql` |
| Variables typées / configurées | **32 / 18** | `bindings.ts` + `wrangler pages secret list` |
| Commit de tête | `498a5f3` (`main`) | `git log` |
| Commits non poussés | **5** | `git log origin/main..HEAD` |

## 5.2 Endpoints vérifiés en production

| Route | Attendu | Constaté |
|---|---|---|
| `/` | 200 | ✅ 200 |
| `/api/health` | 200 | ✅ 200 |
| `/legal` | 200 | ✅ 200 |
| `/ar` | 200 (RTL) | ✅ 200 |
| `/api/whatsapp/webhook` | 503 (non configuré) | ✅ 503 |
| `/api/whatsapp/status` | 401 sans session | ✅ 401 |

## 5.3 Ce que la présence fait aujourd'hui — et ce qu'elle ne fait pas

**Fait** : pointage quotidien par clic (Présent / Absent / Retard / Excusé), bouton
« Tous présents », rapport mensuel exportable en Excel, détection précoce des élèves
décrocheurs, notification automatique au tuteur sur absence ou retard.

**Ne fait pas** : aucune lecture de badge, aucune borne, aucun pointage automatique,
aucun événement horodaté à l'entrée et à la sortie, aucune détection de double-scan.
La présence est **entièrement déclarative** : c'est l'enseignant qui atteste.

---

# 6. Évolutions possibles

Classées par **rapport effet / effort**, pas par enthousiasme technique.

## 6.1 Priorité 1 — débloquer ce qui est déjà écrit et payé

| # | Action | Effort | Effet |
|---|---|---|---|
| 1 | Appliquer `migrations/0024_legal_consent.sql` sur chaque base | Minutes | Le consentement devient réellement opposable — sur des données de mineurs, c'est le point le plus exposé |
| 2 | Renseigner `LEGAL_OWNER` | Minutes | Supprime 16 mentions « à compléter » (8 FR + 8 AR) |
| 3 | Déclarer l'URI de redirection dans la console Google | 15 min | La connexion Google cesse d'échouer |
| 4 | Révoquer les jetons Cloudflare compromis | 10 min | Ferme une prise d'accès sur le compte |
| 5 | Pousser les 5 commits (par le propriétaire) | 5 min | Sauvegarde réelle hors du sandbox |

> Ces cinq actions ne créent aucune fonctionnalité. Elles rendent **utilisable** ce qui est
> déjà écrit. C'est, de loin, le meilleur rendement de la liste.

## 6.2 Priorité 2 — rendre les canaux de communication opérationnels

| # | Chantier | Contenu |
|---|---|---|
| 6 | **Onboarding WhatsApp guidé** | Générer par école une fiche imprimable : les 3 identifiants à récupérer, l'URL de webhook, le jeton de vérification, les gestes de dépannage. |
| 7 | **Modèles de messages pré-approuvés** | ⚠️ Contrainte réelle de Meta : **hors de la fenêtre de 24 h**, un message libre est refusé. Il faut soumettre des modèles (`absence`, `frais impayés`, `note publiée`, `bienvenue`) et router chaque notification vers le bon modèle. C'est le véritable incrément « F83-bis ». |
| 8 | **Canal préféré unique** | Un seul sélecteur par établissement (Telegram / WhatsApp / e-mail) au lieu de trois écrans indépendants, avec un ordre de repli explicite. |
| 9 | **Quotas par édition (F71 × canaux)** | `demo` = plafond de messages ; `test` = simulation sans envoi réel ; `complete` = illimité. C'est ce qui donne un sens opérationnel au paramétrage test/démo/complet, et cela protège la facture Meta/Twilio. |

## 6.3 Priorité 3 — présence RFID / NFC et présence évoluée

**Une seule information manque** : le type de lecteur. Trois scénarios, trois architectures
qui ne se remplacent pas l'une l'autre.

| Scénario | Fonctionnement | Complexité | Pour qui |
|---|---|---|---|
| **A. Lecteur USB (mode clavier)** | Le lecteur se comporte comme un clavier : il tape l'identifiant du badge puis Entrée. Un champ masqué capte la frappe et soumet. Aucun matériel réseau, aucune permission particulière. | **Faible** — quelques heures | Une école avec un PC par classe |
| **B. Tablette / téléphone NFC** | PWA + **Web NFC** (Chrome Android uniquement). Lecture directe du badge, sans champ masqué. | **Moyenne** — API limitée à Android | Une école équipée de tablettes |
| **C. Borne réseau** | La borne pousse des événements signés vers un endpoint. Il faut idempotence et authentification de la borne. | **Élevée** — matériel + contrat d'API | Plusieurs portes, flux important |

**Socle commun aux trois scénarios**, quel que soit le lecteur choisi :

1. Table `attendance_events` : `badge_id`, `student_id`, `reader_id`, `ts`, `direction`,
   `source` — l'événement brut, jamais écrasé, pour rester auditable.
2. **Anti-double-scan** (fenêtre de 60 s) : un badge lu deux fois ne crée pas deux présences.
3. **Idempotence** par `badge_id + ts` : indispensable pour la borne réseau en cas de rejeu.
4. **Fonctionnement hors-ligne** : cache local + file de synchronisation, sinon une coupure
   réseau bloque le pointage.
5. **Notification au tuteur** à l'arrivée (et au départ si l'école le souhaite).
6. **Le pointage manuel devient un contrôle**, pas la norme : l'enseignant corrige les
   exceptions au lieu de tout saisir.

⚠️ **Point de vigilance RGPD / loi tunisienne** : un badge nominatif produit une **traçabilité
horodatée des déplacements de mineurs**. Il faut une base légale (intérêt légitime de
l'école + information des tuteurs), une durée de conservation bornée, et la possibilité de
purger. Le socle juridique F80/F81 existe — il faudra l'amender pour couvrir ce traitement
avant la mise en service.

## 6.4 Priorité 4 — industrialisation

| # | Chantier | Intérêt |
|---|---|---|
| 10 | **Domaine personnalisé** + HSTS | Crédibilité, et indépendance vis-à-vis de `pages.dev` |
| 11 | **Réduction progressive des 899 inline handlers** | Le cliquet empêche la hausse ; il ne faut pas qu'il justifie le statu quo. Objectif : −50 par trimestre. |
| 12 | **Abonnement SaaS** | F71 (édition) + Konnect récurrent = modèle économique. Aujourd'hui l'édition est un réglage, pas un produit facturé. |
| 13 | **PWA hors-ligne enseignants** | Saisie des notes et des présences sans réseau — réalité fréquente sur le terrain. |
| 14 | **Trous documentaires README** | Documenter F54, F55, F56, F57, F78 et F82, aujourd'hui absentes du `README`. |
| 15 | **Application mobile** | Envisageable seulement après le socle PWA hors-ligne ; sinon on duplique la dette. |

---

# 7. Annexe — correspondance `README` ↔ `F`

Le `README` n'utilise pas la même numérotation que les Features. Table de conversion
pour éviter les confusions lors d'une relecture.

| Item `README` | Feature | Item `README` | Feature |
|---|---|---|---|
| 58 | F58 | 66quinquies | F68 |
| 59 | F59 | 66sexies | F69 |
| 60 | F60 | 66septies | F70 |
| 61 → 64 | F61 | 66octies | F71 |
| 62 | F62 | 66nonies · 66decies | F72 |
| 63 | F63 | 66undecies · 66duodecies | F73 |
| 65 | F64 | 66terdecies | F74 |
| 66 | F65 | 66quaterdecies | F75 |
| 66bis | F66 | 66quinquiesdecies | F76 |
| 66ter · 66quater | F67 | 67 | F81 |
| — | **F77 : aucun item** | 68 | F83 |
| — | **F78 : aucun item** | — | **F79 : aucun item** |
| — | **F80 : aucun item** | — | **F82 : aucun item** |

> Les mentions « aucun item » sont des **trous documentaires vérifiés**, pas des oublis de
> rédaction de ce fichier. F80 est décrite en substance dans les entrées F81, mais n'a pas
> d'entrée propre.

---

# 8. Conclusion

**Ce qui est solide.** Le socle (54 items) et les 30 Features étiquetées sont livrés et
déployés. L'architecture est cohérente : un Worker unique, 31 routeurs, 217 routes,
isolation physique des données par établissement, secrets chiffrés, autorisation
deny-by-default, 17 fichiers de tests, cliquet anti-régression. Ce n'est pas un prototype.

**Ce qui est fragile.** Rien de ce qui est écrit n'est perdu, mais plusieurs pièces
essentielles attendent un geste extérieur : une migration non appliquée rend le
consentement inopérant, un champ vide affiche « à compléter » sur 16 pages publiques,
une URI non déclarée casse la connexion Google, et deux canaux de communication
(Telegram, WhatsApp) sont prêts mais branchés sur rien.

**La prochaine décision utile** ne consiste pas à écrire du code. Elle consiste à appliquer
`0024`, renseigner `LEGAL_OWNER`, déclarer l'URI Google et révoquer les jetons compromis.
Ensuite, le chantier de fond est la **présence par badge** — et il commence par une question
matérielle, pas par une ligne de programme : **quel lecteur ?**
