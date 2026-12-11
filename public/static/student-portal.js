/* ============================================================
   F89 — Portail élève adaptatif : un menu, un vocabulaire et une
   densité par cycle (primaire / base / secondaire).

   Pourquoi ce module existe
   -------------------------
   Le menu de l'application est une constante globale (`NAV_GROUPS`
   dans app.js) : elle est la même pour tous les rôles. Un élève de
   1ère année primaire voyait donc « Pédagogie », « Suivi »,
   « Administration »… des mots d'adulte, avec 16 entrées.

   Ce fichier ne crée AUCUN écran et ne supprime AUCUNE route. Il
   fournit seulement une vue différente de la même application :
     • `groups()`      → le menu regroupé pour le cycle de l'élève ;
     • `mobileTabs()`  → les 5 accès de la barre du bas ;
     • `hero()`        → les gros boutons illustrés (primaire) ;
     • `levelFilter()` → le niveau réel, pour filtrer les contenus.

   Règles de sécurité du comportement
   ----------------------------------
   (1) Le portail ne s'active QUE pour le rôle « student » et QUE si
       le référentiel de l'établissement est le système tunisien. Un
       établissement hors Tunisie (preset « maroc », « jardin »,
       « langues »…) garde EXACTEMENT le menu actuel : c'est le
       repli, jamais une exception.
   (2) Le cycle vient du niveau réel (`students.level` via
       /api/auth/me), jamais d'un choix de l'élève.
   (3) Toute route conservée reste accessible : le cycle ne fait que
       regrouper et renommer, il ne retire rien.
   (4) Aucun gestionnaire inline : les boutons passent par `data-act`
       (public/static/delegation.js), pour ne pas relever le cliquet
       des 899 attributs `on*=`.
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- 1. Les trois cycles ---------------- */
  // `density` pilote la classe posée sur <body> (voir student-portal.css).
  // `heroTiles` n'est rempli que là où des gros boutons ont un sens :
  // au primaire, on ne propose pas un tableau de bord d'adulte.
  var CYCLES = {
    primaire: {
      density: 'simple',
      // Vocabulaire : on parle à un enfant de 6–11 ans.
      title: 'Mon espace',
      groups: [
        { key: 'me', label: 'Mon espace', icon: 'fa-house',
          routes: ['dashboard', 'notifications'],
          labels: { dashboard: 'Mon espace', notifications: 'Mes messages' } },
        { key: 'cours', label: 'Mes cours', icon: 'fa-book-open',
          routes: ['courses', 'interactive'],
          labels: { courses: 'Mes cours', interactive: 'Mes exercices' } },
        { key: 'devoirs', label: 'Mes devoirs', icon: 'fa-book',
          routes: ['homeworks', 'evaluations'],
          labels: { homeworks: 'Mes devoirs', evaluations: 'Mes contrôles' } },
        { key: 'semaine', label: 'Ma semaine', icon: 'fa-calendar-week',
          routes: ['timetable', 'calendar'],
          labels: { timetable: 'Mon emploi du temps', calendar: 'Mon agenda' } },
        { key: 'reussites', label: 'Mes réussites', icon: 'fa-star',
          routes: ['grades', 'badges', 'certificates'],
          labels: { grades: 'Mes notes', badges: 'Mes badges', certificates: 'Mes certificats' } },
        { key: 'plus', label: 'Autres', icon: 'fa-bars',
          routes: ['fees', 'attendance', 'chat', 'students', 'account'],
          labels: { fees: 'Les paiements', attendance: 'Mes présences', chat: 'Écrire à mon maître', students: 'Ma fiche', account: 'Mon compte' } }
      ],
      heroTiles: [
        { route: 'courses', label: 'Mes cours', icon: 'matieres', color: 'blue' },
        { route: 'interactive', label: 'Mes exercices', icon: 'jeu', color: 'purple' },
        { route: 'timetable', label: 'Mon emploi du temps', icon: 'emploi', color: 'green' },
        { route: 'grades', label: 'Mes réussites', icon: 'etoile', color: 'amber' }
      ],
      mobileTabs: ['dashboard', 'courses', 'interactive', 'timetable', 'badges'],
      // Libellés COURTS de la barre du bas. Sans eux, app.js tronquait au premier mot
      // (« Cours & Documents » → « Cours ») : au primaire, « Mes cours » et
      // « Mes exercices » affichaient tous les deux « Cours ».
      tabLabels: { dashboard: 'Espace', courses: 'Cours', interactive: 'Exercices', timetable: 'Emploi', badges: 'Réussites' }
    },

    base: {
      density: 'medium',
      title: 'Mon espace',
      groups: [
        { key: 'accueil', label: 'Accueil', icon: 'fa-house',
          routes: ['dashboard', 'notifications'],
          labels: { dashboard: 'Accueil', notifications: 'Messages' } },
        { key: 'cours', label: 'Mes cours', icon: 'fa-book-open',
          routes: ['courses', 'interactive', 'homeworks'],
          labels: { courses: 'Cours', interactive: 'Exercices', homeworks: 'Devoirs' } },
        { key: 'semaine', label: 'Ma semaine', icon: 'fa-calendar-week',
          routes: ['timetable', 'calendar', 'evaluations'],
          labels: { timetable: 'Emploi du temps', calendar: 'Agenda', evaluations: 'Contrôles' } },
        { key: 'resultats', label: 'Mes résultats', icon: 'fa-chart-line',
          routes: ['grades', 'badges', 'certificates'],
          labels: { grades: 'Notes', badges: 'Badges', certificates: 'Certificats' } },
        { key: 'echange', label: 'Échanges', icon: 'fa-comments',
          routes: ['chat'],
          labels: { chat: 'Messages' } },
        { key: 'infos', label: 'Mon dossier', icon: 'fa-folder-open',
          routes: ['fees', 'attendance', 'students', 'account'],
          labels: { fees: 'Paiements', attendance: 'Présences', students: 'Ma fiche', account: 'Compte' } }
      ],
      heroTiles: [],
      mobileTabs: ['dashboard', 'homeworks', 'courses', 'grades', 'notifications'],
      tabLabels: { dashboard: 'Accueil', homeworks: 'Devoirs', courses: 'Cours', grades: 'Notes', notifications: 'Alertes' }
    },

    secondaire: {
      density: 'structured',
      title: 'Mon espace',
      groups: [
        { key: 'accueil', label: 'Accueil', icon: 'fa-house',
          routes: ['dashboard', 'notifications'],
          labels: { dashboard: 'Tableau de bord', notifications: 'Notifications' } },
        { key: 'pedagogie', label: 'Pédagogie', icon: 'fa-chalkboard',
          routes: ['courses', 'interactive', 'homeworks', 'evaluations'],
          labels: { courses: 'Cours & documents', interactive: 'Cours interactifs', homeworks: 'Devoirs', evaluations: 'Évaluations' } },
        { key: 'suivi', label: 'Suivi', icon: 'fa-chart-line',
          routes: ['grades', 'badges', 'certificates'],
          labels: { grades: 'Notes & bulletins', badges: 'Badges', certificates: 'Certificats' } },
        { key: 'planning', label: 'Planning', icon: 'fa-calendar-week',
          routes: ['timetable', 'calendar'],
          labels: { timetable: 'Emploi du temps', calendar: 'Calendrier' } },
        { key: 'comm', label: 'Communication', icon: 'fa-comments',
          routes: ['chat'],
          labels: { chat: 'Discussions' } },
        { key: 'dossier', label: 'Mon dossier', icon: 'fa-folder-open',
          routes: ['fees', 'attendance', 'students', 'account'],
          labels: { fees: 'Frais', attendance: 'Présences', students: 'Ma fiche', account: 'Mon compte' } }
      ],
      heroTiles: [],
      mobileTabs: ['dashboard', 'homeworks', 'grades', 'courses', 'notifications'],
      tabLabels: { dashboard: 'Accueil', homeworks: 'Devoirs', grades: 'Notes', courses: 'Cours', notifications: 'Alertes' }
    }
  };

  /* ---------------- 2. Quel cycle pour cet utilisateur ? ---------------- */
  // Repli volontairement strict : tout ce qui n'est pas explicitement
  // reconnu renvoie null, et l'application garde son menu d'origine.
  function scheme() {
    return (typeof SCHEME !== 'undefined' && SCHEME) ? SCHEME : null;
  }

  function cycleFromLevel(level) {
    var s = scheme();
    if (!s || !Array.isArray(s.levels)) return null;
    for (var i = 0; i < s.levels.length; i++) {
      if (String(s.levels[i].code) === String(level)) return s.levels[i].cycle || null;
    }
    return null;
  }

  function cycle() {
    var u = (typeof App !== 'undefined' && App.user) ? App.user : null;
    if (!u || u.role !== 'student') return null;
    var s = scheme();
    // Établissement hors Tunisie : le menu actuel reste, tel quel.
    if (!s || s.preset !== 'tunisie') return null;
    var cy = u.student_cycle || (u.student_level ? cycleFromLevel(u.student_level) : null);
    return CYCLES[cy] ? cy : null;
  }

  function config() { var c = cycle(); return c ? CYCLES[c] : null; }
  function density() { var cfg = config(); return cfg ? cfg.density : 'standard'; }

  /* ---------------- 3. Le menu, vu par ce cycle ---------------- */
  function groups() {
    var cfg = config();
    return cfg ? cfg.groups : null;
  }

  function mobileTabs() {
    var cfg = config();
    if (!cfg) return null;
    var out = {};
    out.student = cfg.mobileTabs.slice();
    return out;
  }

  // Libellé court d'un onglet de la barre du bas, ou '' si ce cycle n'en définit pas.
  function tabLabel(route) {
    var cfg = config();
    if (!cfg || !cfg.tabLabels) return '';
    return cfg.tabLabels[route] || '';
  }

  /* ---------------- 4. Les gros boutons illustrés ---------------- */
  // Échappement local : ce module est chargé AVANT app.js, donc `esc()` n'existe pas
  // encore au moment de sa définition. Un prénom ou un libellé de niveau contenant
  // `<` ou `"` casserait le hero (au mieux) ou injecterait du balisage (au pire).
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Illustrations : on réutilise le pack « bonbon 3D » (F88) via iconSvg().
  // Repli sur Font Awesome si le pack n'est pas chargé — jamais d'écran cassé.
  function illustration(name, fa) {
    if (typeof window.iconSvg === 'function' && window.ALICO && window.ALICO[name]) {
      try { return window.iconSvg(name); } catch (e) { /* repli ci-dessous */ }
    }
    return '<i class="fas ' + (fa || 'fa-circle') + '" aria-hidden="true"></i>';
  }

  function hero() {
    var cfg = config();
    if (!cfg || !cfg.heroTiles.length) return '';
    var u = App.user || {};
    var niveau = (typeof LEVEL_LABELS !== 'undefined' && u.student_level)
      ? (LEVEL_LABELS[u.student_level] || u.student_level) : '';
    var prenom = String(u.name || '').split(' ')[0];
    var tiles = cfg.heroTiles.map(function (t) {
      return '<button type="button" class="sp-tile sp-tile--' + t.color + '" data-act="spGo" data-arg="' + t.route + '">' +
        '<span class="sp-tile-ico">' + illustration(t.icon, 'fa-circle') + '</span>' +
        '<span class="sp-tile-label">' + esc(t.label) + '</span>' +
        '</button>';
    }).join('');
    return '<section class="sp-hero" aria-label="Mon espace">' +
      '<div class="sp-hero-head">' +
      '<p class="sp-hero-hi">Bonjour ' + esc(prenom) +
        ' <i class="fas fa-hand" aria-hidden="true"></i></p>' +
      (niveau ? '<p class="sp-hero-niveau">' + esc(niveau) + '</p>' : '') +
      '</div>' +
      '<div class="sp-hero-grid">' + tiles + '</div>' +
      '</section>';
  }

  /* ---------------- 5. Filtrage des contenus par niveau ---------------- */
  // Renvoie le niveau réel (1AP…4AS) si le portail est actif, sinon ''.
  // Utilisé pour restreindre cours et exercices à ce que l'élève peut lire.
  function levelFilter() {
    var u = (typeof App !== 'undefined' && App.user) ? App.user : null;
    if (!u || u.role !== 'student') return '';
    if (!cycle()) return '';
    return u.student_level || '';
  }

  /* ---------------- 6. Application au document ---------------- */
  // Pose les classes qui pilotent la densité et la taille des cibles.
  // Idempotent : appelé à chaque rendu sans effet cumulatif.
  function applyBody() {
    var b = document.body;
    if (!b) return;
    var c = cycle();
    b.classList.remove('sp-portal', 'sp-cycle-primaire', 'sp-cycle-base', 'sp-cycle-secondaire');
    if (!c) return;
    b.classList.add('sp-portal', 'sp-cycle-' + c);
    b.setAttribute('data-sp-density', density());
  }

  /* ---------------- 7. Actions (délégation, zéro inline) ---------------- */
  if (typeof window.act === 'function') {
    window.act('spGo', function (ev, el, route) {
      if (route && typeof navigate === 'function') navigate(String(route));
    });
  }

  /* ---------------- 8. API publique ---------------- */
  if (typeof window !== 'undefined') {
    window.SP = {
      CYCLE_DEFS: CYCLES,
      cycle: cycle,
      config: config,
      density: density,
      groups: groups,
      mobileTabs: mobileTabs,
      tabLabel: tabLabel,
      hero: hero,
      levelFilter: levelFilter,
      applyBody: applyBody
    };
  }
})();
