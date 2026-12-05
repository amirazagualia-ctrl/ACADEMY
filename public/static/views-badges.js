/* ============================================================
   F84 — Mes badges (élève et parent)
   ------------------------------------------------------------
   Ce que cet écran MONTRE : ce que l'élève a fait (venir, rendre,
   s'entraîner, recommencer). Ce qu'il ne montre JAMAIS :
   un rang, un total de points, une comparaison entre élèves, une
   récompense à obtenir. Le contrat est écrit en clair en bas de
   page pour que personne — ni l'élève, ni le parent — ne se
   trompe sur la nature du dispositif.

   Aucun gestionnaire inline : tout passe par data-act et
   window.act (F76), le cliquet des 899 attributs étant au plafond.
   ============================================================ */

const BADGE_FAMILIES = {
  assiduite:    { label: 'Assiduité',    color: 'bg-emerald-50 text-emerald-700 border-emerald-200', ring: 'ring-emerald-300' },
  travail:      { label: 'Travail',      color: 'bg-blue-50 text-blue-700 border-blue-200',          ring: 'ring-blue-300' },
  entrainement: { label: 'Entraînement', color: 'bg-amber-50 text-amber-700 border-amber-200',       ring: 'ring-amber-300' },
  progression:  { label: 'Progrès',      color: 'bg-violet-50 text-violet-700 border-violet-200',    ring: 'ring-violet-300' }
};

function badgeCardHtml(b) {
  const fam = BADGE_FAMILIES[b.family] || BADGE_FAMILIES.travail;
  if (b.earned) {
    return `<article class="badge-card relative rounded-2xl border p-4 ${fam.color} ${b.is_new ? 'ring-2 ' + fam.ring : ''}" data-code="${esc(b.code)}">
      ${b.is_new ? '<span class="absolute -top-2 -right-2 bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow">nouveau</span>' : ''}
      <div class="flex items-start gap-3">
        <span class="badge-icon-lg">${b.icon}</span>
        <div class="min-w-0">
          <h4 class="font-bold leading-tight">${esc(b.label)}</h4>
          <p class="text-xs mt-1 opacity-90">${esc(b.hint)}</p>
          ${b.earned_at ? `<p class="text-[11px] mt-2 opacity-70"><i class="fas fa-calendar-check mr-1"></i>Obtenu le ${esc(fmtDate(b.earned_at))}</p>` : ''}
        </div>
      </div>
    </article>`;
  }
  return `<article class="rounded-2xl border border-slate-200 bg-white p-4 opacity-80" data-code="${esc(b.code)}">
    <div class="flex items-start gap-3">
      <span class="badge-icon-lg grayscale opacity-40">${b.icon}</span>
      <div class="min-w-0 flex-1">
        <h4 class="font-bold leading-tight text-slate-600">${esc(b.label)}</h4>
        <p class="text-xs text-slate-500 mt-1">${esc(b.hint)}</p>
        <div class="mt-2">
          <div class="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bg-slate-400" style="width:${b.percent}%"></div></div>
          <p class="text-[11px] text-slate-400 mt-1">${b.current} / ${b.target} ${esc(b.unit)}</p>
        </div>
      </div>
    </div>
  </article>`;
}

async function showBadgesPanel(studentId) {
  const url = studentId ? `/badges/mine?student_id=${encodeURIComponent(studentId)}` : '/badges/mine';
  let d;
  try { d = (await api.get(url)).data; }
  catch (e) { return toast(friendlyError(e) || 'Impossible de charger les badges', 'error'); }
  return d;
}

VIEWS.badges = async function (el) {
  el.innerHTML = skeletonPage();
  let d;
  try { d = await showBadgesPanel(App.cache.badgeStudent || null); }
  catch (e) {
    el.innerHTML = pageHeader('Mes badges', 'fa-award') + emptyState('fa-triangle-exclamation', 'Badges indisponibles', friendlyError(e), `<button data-act="badgesReload" class="${btnPrimary}">Réessayer</button>`);
    return;
  }
  App.cache.badges = d;

  // Aucun élève rattaché : message explicite, pas une erreur.
  if (!d.student) {
    el.innerHTML = pageHeader('Mes badges', 'fa-award') + emptyState('fa-user-slash', 'Aucun élève rattaché', d.message || 'Ce compte n’est lié à aucun élève. L’administration peut faire la liaison depuis Élèves → Lier un élève.');
    return;
  }

  const earned = d.badges.filter(b => b.earned);
  const todo = d.badges.filter(b => !b.earned);
  const students = Array.isArray(d.students) ? d.students : [];
  const selector = students.length > 1
    ? `<div class="flex flex-wrap gap-2 mb-4">${students.map(id => `<button data-act="badgesPick" data-arg="${id}" class="px-3 py-1.5 rounded-lg text-sm border ${Number(App.cache.badgeStudent || students[0]) === Number(id) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 hover:bg-slate-50'}">${id === Number(App.cache.badgeStudent) ? '<i class="fas fa-check mr-1"></i>' : ''}Élève #${id}</button>`).join('')}</div>`
    : '';

  el.innerHTML = pageHeader('Mes badges', 'fa-award',
      `<button data-act="badgesReload" class="${btnSecondary}"><i class="fas fa-rotate mr-1"></i> Actualiser</button>`) +
    selector + `
    <section class="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-5 mb-6" id="badges-hero">
      <p class="text-blue-100 text-xs uppercase tracking-widest">${esc(d.student.level || '')}${d.student.class_name ? ' · ' + esc(d.student.class_name) : ''}</p>
      <h3 class="text-2xl font-bold mt-1" dir="auto">${esc(d.student.name)}</h3>
      <div class="flex items-end gap-2 mt-3">
        <span class="text-4xl font-extrabold leading-none">${d.counts.earned}</span>
        <span class="text-blue-200 text-sm mb-1">badge${d.counts.earned > 1 ? 's' : ''} sur ${d.counts.total}</span>
      </div>
      <p class="text-xs text-blue-100 mt-3 max-w-xl"><i class="fas fa-circle-info mr-1"></i>Les badges récompensent l’effort : venir, rendre son travail, s’entraîner, recommencer après une erreur. Ils ne récompensent pas les notes.</p>
    </section>

    ${earned.length ? `<section class="mb-6" id="badges-earned">
      <h3 class="font-bold text-slate-700 mb-3"><i class="fas fa-medal text-amber-500 mr-2"></i>Badges obtenus</h3>
      <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">${earned.map(badgeCardHtml).join('')}</div>
    </section>` : emptyState('fa-seedling', 'Aucun badge pour le moment', 'Le premier arrive vite : une présence, une note ou un devoir rendu suffisent à décrocher « Premier pas ».')}

    ${todo.length ? `<section id="badges-todo">
      <h3 class="font-bold text-slate-700 mb-3"><i class="fas fa-flag-checkered text-slate-400 mr-2"></i>À portée</h3>
      <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">${todo.map(badgeCardHtml).join('')}</div>
    </section>` : ''}

    <p class="text-[11px] text-slate-400 mt-8 border-t pt-4" id="badges-contract">
      <i class="fas fa-shield-halved mr-1"></i>
      Badges symboliques : aucun classement, aucun point, aucune récompense matérielle. Ils ne comparent jamais un élève à un autre.
      ${d.persisted === false ? '<br><span class="text-amber-600"><i class="fas fa-triangle-exclamation mr-1"></i>La date d’obtention n’est pas encore enregistrée (mise à jour de la base en attente) — les badges affichés restent exacts.</span>' : ''}
    </p>`;

  // Marque les badges nouveaux comme vus — après affichage, pour que la pastille
  // ait été visible au moins une fois. Silencieux en cas d'échec.
  const fresh = d.badges.filter(b => b.is_new).map(b => b.code);
  if (fresh.length) {
    api.post('/badges/seen', { codes: fresh }).then(() => { App.cache.badges = null; }).catch(() => {});
  }
};

window.act('badgesReload', async function () { await render(); });
window.act('badgesPick', async function (ev, el, id) {
  App.cache.badgeStudent = Number(id) || null;
  await render();
});
