/* ============================================================
   Rahma Academy - Vues : Inscriptions, Enseignants, Classes, Matières,
   Notifications, Portail Parent, Paramètres + Gestion utilisateurs
   ============================================================ */

// ================= INSCRIPTIONS (admin) =================
VIEWS.registrations = async function(el) {
  const regs = await db.list('registrations', 'select=*&order=created_at.desc');
  const pending = regs.filter(r => r.status === 'pending');
  el.innerHTML = pageHeader("Demandes d'inscription", 'fa-file-signature') + `
  <div class="flex justify-end mb-4">
    <button onclick="showInscriptionQR()" class="px-4 py-2 rounded-lg bg-blue-700 text-white font-semibold text-sm hover:bg-blue-800"><i class="fas fa-qrcode mr-1"></i> QR Code inscription rapide</button>
  </div>
  <section class="grid grid-cols-3 gap-4 mb-4">
    ${statCard('fa-hourglass-half','blue','En attente', pending.length)}
    ${statCard('fa-circle-check','green','Approuvées', regs.filter(r=>r.status==='approved').length)}
    ${statCard('fa-circle-xmark','red','Rejetées', regs.filter(r=>r.status==='rejected').length)}
  </section>
  <div class="bg-white rounded-xl shadow overflow-x-auto">
    <table class="data-table w-full">
      <thead><tr><th>Élève</th><th>Niveau demandé</th><th>Parent</th><th>Contact</th><th>Date</th><th>Statut</th><th class="text-right">Actions</th></tr></thead>
      <tbody>
        ${regs.map(r => `<tr>
          <td class="font-semibold">${esc(r.first_name)} ${esc(r.last_name)}<div class="text-xs text-gray-400">${fmtDate(r.birth_date)} • ${r.gender==='M'?'Garçon':'Fille'}</div></td>
          <td><span class="badge badge-blue">${esc(LEVEL_LABELS[r.level]||r.level||'-')}</span></td>
          <td>${esc(r.parent_name||'-')}</td>
          <td class="text-xs">${esc(r.parent_phone||'')}<br>${esc(r.parent_email||'')}</td>
          <td class="text-xs">${fmtDate(r.created_at)}</td>
          <td><span class="badge ${ {pending:'badge-blue',approved:'badge-green',rejected:'badge-red'}[r.status] }">${ {pending:'En attente',approved:'Approuvée',rejected:'Rejetée'}[r.status] }</span></td>
          <td class="text-right whitespace-nowrap">
            ${r.status === 'pending' ? `
            <button onclick="approveRegistration(${r.id})" class="text-green-600 px-1" title="Approuver (crée l'élève)"><i class="fas fa-circle-check"></i></button>
            <button onclick="rejectRegistration(${r.id})" class="text-orange-600 px-1" title="Rejeter"><i class="fas fa-circle-xmark"></i></button>` : ''}
            <button onclick="deleteRegistration(${r.id})" class="text-red-600 px-1"><i class="fas fa-trash"></i></button>
          </td>
        </tr>`).join('') || '<tr><td colspan="7" class="text-center py-8 text-gray-400">Aucune demande</td></tr>'}
      </tbody>
    </table>
  </div>`;
};

async function approveRegistration(id) {
  try {
    const r = (await api.post(`/registrations/${id}/approve`)).data;
    toast('Inscription approuvée — élève créé !');
    if (r.code) {
      openModal('<i class="fas fa-key text-amber-500 mr-2"></i>Code élève généré', `
        <p class="text-sm text-gray-600 mb-3">L'élève <b>${esc(r.student.first_name)} ${esc(r.student.last_name)}</b> a été créé (ID ${r.student.id}). Communiquez ce code au tuteur pour qu'il lie son compte parent :</p>
        <div class="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center mb-3">
          <code class="text-2xl font-bold font-mono text-amber-800">${esc(r.code)}</code>
        </div>
        <p class="text-xs text-gray-400 mb-4"><i class="fas fa-paper-plane mr-1"></i>Le code a aussi été envoyé automatiquement au tuteur (Telegram/email si disponibles).</p>
        <div class="flex gap-3 justify-end">
          <button onclick="navigator.clipboard.writeText('${esc(r.code)}').then(()=>toast('Code copié 📋'))" class="${btnSecondary}"><i class="fas fa-copy mr-1"></i> Copier</button>
          <button onclick="closeModal()" class="${btnPrimary}">Fermer</button>
        </div>`);
    }
    render();
  } catch (e) { toast('Erreur', 'error'); }
}
async function rejectRegistration(id) {
  try { await db.update('registrations', id, { status: 'rejected' }); toast('Demande rejetée', 'info'); render(); }
  catch (e) { toast('Erreur', 'error'); }
}
function deleteRegistration(id) {
  confirmDelete('Supprimer cette demande ?', async () => { await db.remove('registrations', id); toast('Supprimée'); render(); });
}

// ================= ENSEIGNANTS =================
VIEWS.teachers = async function(el) {
  const teachers = await db.list('teachers', 'select=*&order=last_name.asc');
  // Compteur d'élèves affectés par enseignant (table absente => vide, sans erreur)
  let counts = {};
  try {
    const assigns = await db.list('teacher_students', 'select=teacher_id');
    for (const a of assigns) counts[a.teacher_id] = (counts[a.teacher_id] || 0) + 1;
  } catch (e) {}
  const isAdmin = App.user.role === 'admin';
  el.innerHTML = pageHeader('Enseignants', 'fa-chalkboard-user', `<button onclick="showTeacherForm()" class="${btnPrimary}"><i class="fas fa-plus mr-1"></i> Nouvel enseignant</button>`) + `
  <div class="bg-white rounded-xl shadow overflow-x-auto">
    <table class="data-table w-full">
      <thead><tr><th>Nom</th><th>Matière</th><th>Cycles</th><th>Élèves affectés</th><th>Contact</th><th>Statut</th><th class="text-right">Actions</th></tr></thead>
      <tbody>
        ${teachers.map(t => `<tr>
          <td class="font-semibold">${esc(t.first_name)} ${esc(t.last_name)}</td>
          <td><span class="badge badge-purple">${esc(t.subject||'-')}</span></td>
          <td>${esc(t.cycles||'-')}</td>
          <td>${isAdmin ? `<button onclick="showAssignStudents(${t.id})" class="badge ${counts[t.id]?'badge-blue':'badge-gray'} cursor-pointer hover:opacity-75" title="Affecter des élèves"><i class="fas fa-user-graduate mr-1"></i>${counts[t.id]||0} élève(s)</button>` : `<span class="badge badge-gray">${counts[t.id]||0}</span>`}</td>
          <td class="text-xs">${esc(t.phone||'')}<br>${esc(t.email||'')}</td>
          <td><span class="badge ${t.status==='actif'?'badge-green':'badge-gray'}">${esc(t.status)}</span></td>
          <td class="text-right whitespace-nowrap">
            ${isAdmin ? `<button onclick="showAssignStudents(${t.id})" class="text-blue-600 px-1" title="Affecter des élèves"><i class="fas fa-user-plus"></i></button>` : ''}
            <button onclick="showTeacherForm(${t.id})" class="text-amber-600 px-1"><i class="fas fa-pen"></i></button>
            <button onclick="deleteTeacher(${t.id})" class="text-red-600 px-1"><i class="fas fa-trash"></i></button>
          </td>
        </tr>`).join('') || '<tr><td colspan="7" class="text-center py-8 text-gray-400">Aucun enseignant</td></tr>'}
      </tbody>
    </table>
  </div>`;
};

// ---- Affectation des élèves à un enseignant (admin) ----
async function showAssignStudents(teacherId) {
  let students = [], assigned = new Set(), teacher = {};
  try {
    const [sts, t] = await Promise.all([
      db.list('students', 'select=id,first_name,last_name,level,class_name&status=eq.actif&order=last_name.asc'),
      db.list('teachers', `select=*&id=eq.${teacherId}`)
    ]);
    students = sts; teacher = t[0] || {};
    const cur = (await api.get(`/teachers/${teacherId}/students`)).data;
    for (const a of cur) assigned.add(a.student_id);
  } catch (e) {
    toast(e.response?.data?.error || 'Erreur de chargement (migration 0003 appliquée ?)', 'error');
    return;
  }
  openModal(`<i class="fas fa-user-plus text-blue-600 mr-2"></i>Élèves de ${esc(teacher.first_name||'')} ${esc(teacher.last_name||'')} <span class="badge badge-purple ml-2">${esc(teacher.subject||'')}</span>`, `
    <input id="as-search" class="${inputCls} mb-3" placeholder="🔍 Rechercher un élève..." oninput="filterAssignList(this.value)">
    <div id="as-list" class="max-h-80 overflow-y-auto border border-gray-200 rounded-lg divide-y">
      ${students.map(s => `
        <label class="as-row flex items-center gap-3 px-3 py-2 hover:bg-blue-50 cursor-pointer" data-name="${esc((s.first_name+' '+s.last_name+' '+(s.level||'')).toLowerCase())}">
          <input type="checkbox" class="as-check w-4 h-4" value="${s.id}" ${assigned.has(s.id)?'checked':''}>
          <span class="flex-1 font-medium text-sm">${esc(s.first_name)} ${esc(s.last_name)}</span>
          <span class="text-xs text-gray-400">${esc(s.level||'')}${s.class_name?' • '+esc(s.class_name):''}</span>
        </label>`).join('') || '<p class="text-center text-gray-400 py-6">Aucun élève actif</p>'}
    </div>
    <p class="text-xs text-gray-500 mt-2"><i class="fas fa-info-circle mr-1"></i>Un élève peut être affecté à plusieurs enseignants. L'enseignant ne verra que les élèves cochés ici.</p>
    <div class="flex justify-end gap-3 mt-4">
      <button type="button" onclick="closeModal()" class="${btnSecondary}">Annuler</button>
      <button type="button" onclick="saveAssignStudents(${teacherId})" class="${btnPrimary}"><i class="fas fa-save mr-1"></i> Enregistrer les affectations</button>
    </div>`, { wide: true });
}
function filterAssignList(q) {
  q = (q || '').toLowerCase().trim();
  document.querySelectorAll('#as-list .as-row').forEach(r => { r.style.display = !q || r.dataset.name.includes(q) ? '' : 'none'; });
}
async function saveAssignStudents(teacherId) {
  const ids = Array.from(document.querySelectorAll('#as-list .as-check:checked')).map(c => Number(c.value));
  try {
    await api.put(`/teachers/${teacherId}/students`, { student_ids: ids });
    closeModal(); toast(`${ids.length} élève(s) affecté(s)`); render();
  } catch (e) { toast(e.response?.data?.error || 'Erreur', 'error'); }
}

async function showTeacherForm(id) {
  let t = {};
  if (id) t = (await db.list('teachers', `select=*&id=eq.${id}`))[0] || {};
  let allSubjects = []; try { allSubjects = await db.list('subjects', 'select=id,name,cycle&order=name.asc'); } catch (e) {}
  const selIds = (t.subject_ids || []).map(Number); const preset = selIds.length ? selIds : allSubjects.filter(s => (s.name || '').trim().toLowerCase() === String(t.subject || '').trim().toLowerCase()).map(s => s.id);
  const subjectPicker = allSubjects.length ? `<div class="col-span-2"><label class="${lblCls}">Matières affectées (notes & carnets limités à ces matières) *</label><div class="flex flex-wrap gap-1.5 p-2 border rounded-lg bg-gray-50 max-h-36 overflow-y-auto">${allSubjects.map(s => `<label class="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full border bg-white cursor-pointer has-[:checked]:bg-blue-600 has-[:checked]:text-white has-[:checked]:border-blue-600"><input type="checkbox" class="te-subj hidden" value="${s.id}" data-name="${esc(s.name)}" ${preset.includes(s.id) ? 'checked' : ''} onchange="teSyncSubjectLabel()">${esc(s.name)} <span class="opacity-60">· ${CYCLE_LABELS[s.cycle] || s.cycle || ''}</span></label>`).join('')}</div></div>` : '';
  openModal(`<i class="fas fa-chalkboard-user text-blue-600 mr-2"></i>${id?'Modifier':'Nouvel'} enseignant`, `
    <form onsubmit="saveTeacher(event, ${id||'null'})">
      <div class="grid grid-cols-2 gap-3 mb-3">
        <div><label class="${lblCls}">Prénom *</label><input id="te-fn" required value="${esc(t.first_name||'')}" class="${inputCls}"></div>
        <div><label class="${lblCls}">Nom *</label><input id="te-ln" required value="${esc(t.last_name||'')}" class="${inputCls}"></div>
        <div><label class="${lblCls}">Email</label><input id="te-email" type="email" value="${esc(t.email||'')}" class="${inputCls}"></div>
        <div><label class="${lblCls}">Téléphone</label><input id="te-phone" value="${esc(t.phone||'')}" class="${inputCls}"></div>
        ${subjectPicker}
        <div><label class="${lblCls}">Libellé matière (affiché) *</label><input id="te-subject" required value="${esc(t.subject||'')}" class="${inputCls}" placeholder="ex : Français"></div>
        <div><label class="${lblCls}">Cycles</label>
        <select id="te-cycles" class="${inputCls}">
          ${cycleComboOptions(t.cycles || FIRST_CYCLE())}
        </select></div>
        <div><label class="${lblCls}">Statut</label><select id="te-status" class="${inputCls}"><option value="actif" ${t.status==='actif'?'selected':''}>Actif</option><option value="inactif" ${t.status==='inactif'?'selected':''}>Inactif</option></select></div>
      </div>
      <div class="flex justify-end gap-3">
        <button type="button" onclick="closeModal()" class="${btnSecondary}">Annuler</button>
        <button type="submit" class="${btnPrimary}"><i class="fas fa-save mr-1"></i> Enregistrer</button>
      </div>
    </form>`);
}

function teSyncSubjectLabel() { const names = [...document.querySelectorAll('.te-subj:checked')].map(x => x.dataset.name); const inp = document.getElementById('te-subject'); if (inp && names.length) inp.value = names.join(', '); }
async function saveTeacher(e, id) {
  e.preventDefault();
  const subject = (formVal('te-subject') || '').trim();
  if (!subject) { toast('La matière enseignée est obligatoire', 'error'); return; }
  const subject_ids = [...document.querySelectorAll('.te-subj:checked')].map(x => Number(x.value));
  if (document.querySelector('.te-subj') && !subject_ids.length) { toast('Cochez au moins une matière affectée', 'error'); return; }
  const data = { first_name: formVal('te-fn'), last_name: formVal('te-ln'), email: formVal('te-email')||null, phone: formVal('te-phone')||null, subject, cycles: formVal('te-cycles'), status: formVal('te-status') };
  if (document.querySelector('.te-subj')) data.subject_ids = subject_ids;
  try {
    if (id) await db.update('teachers', id, data); else await db.create('teachers', data);
    closeModal(); toast('Enseignant enregistré'); render();
  } catch (err) { toast(err.response?.data?.error || 'Erreur', 'error'); }
}
function deleteTeacher(id) {
  confirmTrash('cet enseignant', async () => { await removeWithUndo('teachers', id, "L'enseignant"); render(); }, 'Son compte utilisateur reste intact.');
}

// ================= CLASSES =================
VIEWS.classes = async function(el) {
  const [classes, teachers] = await Promise.all([
    db.list('classes', 'select=*,teachers(first_name,last_name)&order=level.asc'),
    db.list('students', 'select=class_name')
  ]);
  const counts = {};
  teachers.forEach(s => { if (s.class_name) counts[s.class_name] = (counts[s.class_name]||0)+1; });

  el.innerHTML = pageHeader('Classes', 'fa-school', isAdmin() ? `<button onclick="showClassForm()" class="${btnPrimary}"><i class="fas fa-plus mr-1"></i> Nouvelle classe</button>` : '') + `
  <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
    ${classes.map(cl => `
    <article class="bg-white rounded-xl shadow p-5">
      <div class="flex items-start justify-between">
        <div class="w-12 h-12 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center text-xl font-bold">${esc(cl.name.slice(0,3))}</div>
        ${isAdmin() ? `<div>
          <button onclick="showClassForm(${cl.id})" class="text-amber-600 px-1"><i class="fas fa-pen"></i></button>
          <button onclick="deleteClass(${cl.id})" class="text-red-600 px-1"><i class="fas fa-trash"></i></button>
        </div>` : ''}
      </div>
      <h3 class="font-bold text-gray-800 mt-3">${esc(cl.name)}</h3>
      <p class="text-xs text-gray-500">${esc(LEVEL_LABELS[cl.level]||cl.level)}</p>
      <div class="text-sm mt-2 space-y-1">
        <div><i class="fas fa-user-tie text-gray-400 w-5"></i>${cl.teachers ? esc(`${cl.teachers.first_name} ${cl.teachers.last_name}`) : 'Non assigné'}</div>
        <div><i class="fas fa-door-open text-gray-400 w-5"></i>${esc(cl.room||'-')}</div>
        <div><i class="fas fa-users text-gray-400 w-5"></i>${counts[cl.name]||0} / ${cl.capacity} élèves</div>
      </div>
    </article>`).join('') || '<p class="text-gray-400 col-span-3 text-center py-10">Aucune classe</p>'}
  </div>`;
};

async function showClassForm(id) {
  const teachers = await db.list('teachers', 'select=id,first_name,last_name&order=last_name.asc');
  let cl = {};
  if (id) cl = (await db.list('classes', `select=*&id=eq.${id}`))[0] || {};
  openModal(`<i class="fas fa-school text-blue-600 mr-2"></i>${id?'Modifier':'Nouvelle'} classe`, `
    <form onsubmit="saveClass(event, ${id||'null'})">
      <div class="grid grid-cols-2 gap-3 mb-3">
        <div><label class="${lblCls}">Nom *</label><input id="cl-name" required value="${esc(cl.name||'')}" class="${inputCls}" placeholder="ex: 1AP-A"></div>
        <div><label class="${lblCls}">Niveau *</label><select id="cl-level" class="${inputCls}">${levelOptions(cl.level)}</select></div>
        <div><label class="${lblCls}">Enseignant principal</label>
        <select id="cl-teacher" class="${inputCls}"><option value="">-</option>${teachers.map(t=>`<option value="${t.id}" ${t.id==cl.teacher_id?'selected':''}>${esc(t.first_name)} ${esc(t.last_name)}</option>`).join('')}</select></div>
        <div><label class="${lblCls}">Salle</label><input id="cl-room" value="${esc(cl.room||'')}" class="${inputCls}"></div>
        <div><label class="${lblCls}">Capacité</label><input id="cl-capacity" type="number" value="${cl.capacity||30}" class="${inputCls}"></div>
      </div>
      <div class="flex justify-end gap-3">
        <button type="button" onclick="closeModal()" class="${btnSecondary}">Annuler</button>
        <button type="submit" class="${btnPrimary}"><i class="fas fa-save mr-1"></i> Enregistrer</button>
      </div>
    </form>`);
}

async function saveClass(e, id) {
  e.preventDefault();
  const data = { name: formVal('cl-name'), level: formVal('cl-level'), teacher_id: formVal('cl-teacher') ? Number(formVal('cl-teacher')) : null, room: formVal('cl-room')||null, capacity: Number(formVal('cl-capacity'))||30 };
  try {
    if (id) await db.update('classes', id, data); else await db.create('classes', data);
    closeModal(); toast('Classe enregistrée'); render();
  } catch (err) { toast('Erreur', 'error'); }
}
function deleteClass(id) {
  confirmTrash('cette classe', async () => { await removeWithUndo('classes', id, 'La classe'); render(); });
}

// ================= MATIÈRES =================
VIEWS.subjects = async function(el) {
  const subjects = await db.list('subjects', 'select=*&order=cycle.asc,name.asc');
  el.innerHTML = pageHeader('Matières', 'fa-book', `<button onclick="showSubjectForm()" class="${btnPrimary}"><i class="fas fa-plus mr-1"></i> Nouvelle matière</button>`) + `
  <div class="bg-white rounded-xl shadow overflow-x-auto">
    <table class="data-table w-full">
      <thead><tr><th>Matière</th><th>Cycle</th><th>Coefficient</th><th class="text-right">Actions</th></tr></thead>
      <tbody>
        ${subjects.map(s => `<tr>
          <td class="font-semibold">${esc(s.name)}</td>
          <td><span class="badge badge-blue">${CYCLE_LABELS[s.cycle]||s.cycle}</span></td>
          <td>${s.coefficient}</td>
          <td class="text-right">
            <button onclick="showSubjectForm(${s.id})" class="text-amber-600 px-1"><i class="fas fa-pen"></i></button>
            <button onclick="deleteSubject(${s.id})" class="text-red-600 px-1"><i class="fas fa-trash"></i></button>
          </td>
        </tr>`).join('') || '<tr><td colspan="4" class="text-center py-8 text-gray-400">Aucune matière</td></tr>'}
      </tbody>
    </table>
  </div>`;
};

async function showSubjectForm(id) {
  let s = {};
  if (id) s = (await db.list('subjects', `select=*&id=eq.${id}`))[0] || {};
  openModal(`<i class="fas fa-book text-blue-600 mr-2"></i>${id?'Modifier':'Nouvelle'} matière`, `
    <form onsubmit="saveSubject(event, ${id||'null'})">
      <label class="${lblCls}">Nom *</label><input id="su2-name" required value="${esc(s.name||'')}" class="${inputCls} mb-3">
      <div class="grid grid-cols-2 gap-3 mb-4">
        <div><label class="${lblCls}">Cycle</label>
        <select id="su2-cycle" class="${inputCls}">
          ${cycleOptions(s.cycle || FIRST_CYCLE())}
        </select></div>
        <div><label class="${lblCls}">Coefficient</label><input id="su2-coef" type="number" step="0.5" value="${s.coefficient||1}" class="${inputCls}"></div>
      </div>
      <div class="flex justify-end gap-3">
        <button type="button" onclick="closeModal()" class="${btnSecondary}">Annuler</button>
        <button type="submit" class="${btnPrimary}"><i class="fas fa-save mr-1"></i> Enregistrer</button>
      </div>
    </form>`);
}

async function saveSubject(e, id) {
  e.preventDefault();
  const data = { name: formVal('su2-name'), cycle: formVal('su2-cycle'), coefficient: Number(formVal('su2-coef'))||1 };
  try {
    if (id) await db.update('subjects', id, data); else await db.create('subjects', data);
    closeModal(); toast('Matière enregistrée'); render();
  } catch (err) { toast('Erreur', 'error'); }
}
function deleteSubject(id) {
  confirmDelete('Supprimer cette matière ? Les notes associées seront supprimées.', async () => { await db.remove('subjects', id); toast('Supprimée'); render(); });
}

// ================= NOTIFICATIONS =================
VIEWS.notifications = async function(el) {
  const type = App.cache.notifType || '';
  const onlyUnread = !!App.cache.notifUnreadOnly;
  const feed = (await api.get(`/notifications/feed?limit=150${type ? '&type='+type : ''}`)).data;
  let notifs = feed.items || [];
  if (onlyUnread) notifs = notifs.filter(n => !n.read);
  const TYPES = { cours:'Cours', evenement:'Événement', examen:'Examen', absence:'Absence', retard:'Retard', frais:'Frais', note:'Note', engagement:'Engagement', info:'Info' };
  const TYPES_AR = { cours:'درس', evenement:'حدث', examen:'امتحان', absence:'غياب', retard:'تأخر', frais:'معاليم', note:'عدد', engagement:'التزام', info:'إعلام' };
  const audLabel = a => Array.isArray(a) && a.length ? a.map(r => ({student:'Élèves',parent:'Parents',teacher:'Enseignants'}[r]||r)).join(' · ') : '';

  el.innerHTML = pageHeader('Notifications <span class="text-gray-400 text-base font-normal">· الإشعارات</span>', 'fa-bell',
    (feed.unread ? `<button onclick="markAllNotifsRead()" class="${btnSecondary}"><i class="fas fa-check-double mr-1"></i> Tout marquer lu (${feed.unread})</button>` : '') +
    (isStaff() ? `<button onclick="showNotifyForm()" class="${btnPrimary}"><i class="fas fa-paper-plane mr-1"></i> Envoyer une notification</button>` : '')) + `
  ${!feed.supported && isAdmin() ? `<div class="bg-amber-50 border border-amber-300 text-amber-800 rounded-lg p-3 mb-4 text-sm"><i class="fas fa-triangle-exclamation mr-2"></i>Les notifications ciblées (cours / événements / examens) nécessitent l'exécution de <code>migrations/0006_targeted_notifications.sql</code> dans Supabase SQL Editor.</div>` : ''}
  <div class="bg-white rounded-xl shadow mb-4 p-4 flex gap-3 items-center flex-wrap">
    <select onchange="App.cache.notifType=this.value; render()" class="${inputCls} max-w-xs">
      <option value="">Tous les types</option>
      ${Object.keys(TYPES).map(t=>`<option value="${t}" ${type===t?'selected':''}>${TYPES[t]} · ${TYPES_AR[t]}</option>`).join('')}
    </select>
    <label class="flex items-center gap-2 text-sm text-gray-600 cursor-pointer"><input type="checkbox" ${onlyUnread?'checked':''} onchange="App.cache.notifUnreadOnly=this.checked; render()" class="w-4 h-4"> Non lues uniquement</label>
    <span class="text-xs text-gray-400 ml-auto">${notifs.length} notification(s) · ${feed.unread} non lue(s)</span>
  </div>
  <div class="bg-white rounded-xl shadow divide-y">
    ${notifs.map(n => {
      const targeted = Array.isArray(n.audience);
      const clickable = !!n.link;
      return `
    <div class="p-4 flex gap-3 items-start ${n.read ? '' : 'bg-blue-50/60'} ${clickable ? 'cursor-pointer hover:bg-blue-50' : ''}" ${clickable ? `onclick="openNotif(${n.id}, '${esc(n.link)}')"` : ''}>
      <div class="relative"><i class="fas ${notifIcon(n.type)} text-xl mt-1"></i>${n.read ? '' : '<span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white"></span>'}</div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <b class="text-sm ${n.read ? 'text-gray-700' : 'text-gray-900'}">${esc(n.title||TYPES[n.type]||n.type)}</b>
          <span class="badge ${ {cours:'badge-blue',evenement:'badge-purple',examen:'badge-red'}[n.type] || 'badge-gray' }">${TYPES[n.type]||n.type}</span>
          ${n.level ? `<span class="badge badge-yellow">${esc(n.level)}</span>` : (targeted ? '<span class="badge badge-gray">Toute l’école</span>' : '')}
          ${isAdmin() && targeted ? `<span class="text-xs text-gray-400"><i class="fas fa-users mr-1"></i>${audLabel(n.audience)}</span>` : ''}
        </div>
        <p class="text-sm text-gray-600 mt-1">${esc(n.message)}</p>
        <p class="text-xs text-gray-400 mt-1">${n.students ? 'Élève : '+esc(`${n.students.first_name} ${n.students.last_name}`)+' • ' : ''}${fmtDT(n.created_at)}${clickable ? ' • <span class="text-blue-600"><i class="fas fa-arrow-up-right-from-square mr-1"></i>Ouvrir</span>' : ''}</p>
      </div>
      <div class="flex flex-col gap-1 items-end">
        ${!n.read && feed.supported ? `<button onclick="event.stopPropagation(); markNotifsRead([${n.id}])" class="text-gray-400 hover:text-green-600 text-sm" title="Marquer comme lu"><i class="fas fa-check"></i></button>` : ''}
        ${isAdmin() ? `<button onclick="event.stopPropagation(); deleteNotification(${n.id})" class="text-red-400 hover:text-red-600" title="Supprimer"><i class="fas fa-trash"></i></button>` : ''}
      </div>
    </div>`; }).join('') || '<p class="text-gray-400 text-center py-10"><i class="fas fa-bell-slash text-3xl mb-2 block"></i>Aucune notification</p>'}
  </div>`;
};

async function markNotifsRead(ids) {
  try { await api.post('/notifications/read', { ids }); } catch (e) {}
  refreshNotifBadge(); render();
}
async function markAllNotifsRead() {
  try { await api.post('/notifications/read', { all: true }); toast('Toutes les notifications sont marquées comme lues'); } catch (e) {}
  refreshNotifBadge(); render();
}
// Ouvrir l'objet concerné (cours, cours interactif, calendrier) et marquer comme lu
async function openNotif(id, link) {
  try { await api.post('/notifications/read', { ids: [id] }); } catch (e) {}
  const m = String(link || '').match(/^#ic-(\d+)$/);
  if (m) { App.cache.icOpenId = Number(m[1]); navigate('interactive'); return; }
  const route = String(link || '').replace(/^#/, '');
  if (ROUTES[route] && ROUTES[route].roles.includes(App.user.role)) navigate(route); else render();
}

function deleteNotification(id) {
  confirmDelete('Supprimer cette notification ?', async () => { await db.remove('notifications', id); toast('Supprimée'); render(); });
}

async function showNotifyForm() {
  const students = await db.list('students', 'select=id,first_name,last_name,level&order=last_name.asc');
  openModal('<i class="fas fa-paper-plane text-blue-600 mr-2"></i>Envoyer une notification au tuteur', `
    <form onsubmit="doNotify(event)">
      <label class="${lblCls}">Élève *</label>
      <select id="nt-student" class="${inputCls} mb-3">
        ${students.map(s=>`<option value="${s.id}">${esc(fullName(s))} (${s.level})</option>`).join('')}
      </select>
      <label class="${lblCls}">Type</label>
      <select id="nt-type" class="${inputCls} mb-3">
        <option value="info">Information</option>
        <option value="engagement">Engagement dans un cours</option>
        <option value="absence">Absence</option>
        <option value="frais">Frais / Paiement</option>
        <option value="note">Note</option>
      </select>
      <label class="${lblCls}">Titre</label><input id="nt-title" class="${inputCls} mb-3" placeholder="Titre de la notification">
      <label class="${lblCls}">Message *</label><textarea id="nt-message" rows="3" required class="${inputCls} mb-4"></textarea>
      <div class="flex justify-end gap-3">
        <button type="button" onclick="closeModal()" class="${btnSecondary}">Annuler</button>
        <button type="submit" class="${btnPrimary}"><i class="fas fa-paper-plane mr-1"></i> Envoyer</button>
      </div>
    </form>`);
}

async function doNotify(e) {
  e.preventDefault();
  try {
    await api.post('/notify', { student_id: Number(formVal('nt-student')), type: formVal('nt-type'), title: formVal('nt-title')||'Information', message: formVal('nt-message') });
    closeModal(); toast('Notification envoyée au tuteur'); render();
  } catch (err) { toast('Erreur', 'error'); }
}

// ================= PORTAIL PARENT =================
VIEWS.parent = async function(el) {
  const ids = linkedIds();
  if (!ids.length) {
    el.innerHTML = pageHeader('Portail Parent', 'fa-house-user') + `
    <div class="bg-white rounded-xl shadow p-8 text-center">
      <i class="fas fa-link-slash text-4xl text-gray-300 mb-3"></i>
      <p class="text-gray-500">Aucun élève n'est lié à votre compte.</p>
      <p class="text-sm text-gray-400 mt-1">Contactez l'administration pour lier votre compte à vos enfants.</p>
      <button onclick="navigate('account')" class="${btnPrimary} mt-4"><i class="fas fa-circle-user mr-1"></i> Mon compte</button>
    </div>`;
    return;
  }
  const monthStart = dayjs().format('YYYY-MM') + '-01';
  const [students, att, grades, fees, notifs] = await Promise.all([
    db.list('students', `select=*&id=in.(${ids.join(',')})`),
    db.list('attendance', `select=*&date=gte.${monthStart}&order=date.desc`),
    db.list('grades', `select=*,subjects(name)&order=created_at.desc&limit=20`),
    db.list('fees', 'select=*&order=due_date.asc'),
    db.list('notifications', 'select=*&order=created_at.desc&limit=10')
  ]);

  el.innerHTML = pageHeader('Portail Parent', 'fa-house-user', `<button onclick="navigate('account')" class="${btnSecondary}"><i class="fas fa-circle-user mr-1"></i> Mon compte</button>`) + `
  <div class="space-y-6">
    ${students.map(s => {
      const sAtt = att.filter(a => a.student_id === s.id);
      const sGrades = grades.filter(g => g.student_id === s.id).slice(0, 5);
      const sFees = fees.filter(f => f.student_id === s.id && f.status !== 'paid');
      const counts = { present:0, absent:0, retard:0, excuse:0 };
      sAtt.forEach(a => counts[a.status] = (counts[a.status]||0)+1);
      return `
      <section class="bg-white rounded-xl shadow p-5">
        <div class="flex items-center gap-4 mb-4">
          ${s.photo_url ? `<img src="${esc(s.photo_url)}" class="w-16 h-16 rounded-full object-cover border-4 border-blue-100">` : `<div class="w-16 h-16 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-2xl font-bold">${esc(s.first_name[0]||'')}</div>`}
          <div>
            <h3 class="text-xl font-bold">${esc(fullName(s))}</h3>
            <span class="badge badge-blue">${esc(LEVEL_LABELS[s.level]||s.level)}</span>
            <span class="badge badge-gray">${esc(s.class_name||'')}</span>
          </div>
          <button onclick="App.cache.gradeStudent='${s.id}'; navigate('grades')" class="${btnSecondary} ml-auto"><i class="fas fa-file-pdf text-red-500 mr-1"></i> Bulletin</button>
        </div>
        <div class="grid md:grid-cols-3 gap-4">
          <div class="border rounded-lg p-3">
            <h4 class="text-xs font-bold text-gray-500 uppercase mb-2"><i class="fas fa-clipboard-check mr-1 text-green-600"></i>Présence ce mois</h4>
            <div class="flex gap-2 text-center text-xs">
              <div class="flex-1 bg-green-50 rounded p-2"><b class="text-green-700 text-lg">${counts.present}</b><br>Présent</div>
              <div class="flex-1 bg-red-50 rounded p-2"><b class="text-red-700 text-lg">${counts.absent}</b><br>Absent</div>
              <div class="flex-1 bg-yellow-50 rounded p-2"><b class="text-yellow-700 text-lg">${counts.retard}</b><br>Retard</div>
            </div>
          </div>
          <div class="border rounded-lg p-3">
            <h4 class="text-xs font-bold text-gray-500 uppercase mb-2"><i class="fas fa-star mr-1 text-blue-600"></i>Dernières notes</h4>
            ${sGrades.length ? sGrades.map(g => `<div class="flex justify-between text-xs border-b py-1"><span>${esc(g.subjects?.name||'')} (T${g.trimester})</span><b class="${Number(g.score)>=Number(g.max_score)/2?'text-green-600':'text-red-600'}">${g.score}/${g.max_score}</b></div>`).join('') : '<p class="text-xs text-gray-400">Aucune note récente</p>'}
          </div>
          <div class="border rounded-lg p-3">
            <h4 class="text-xs font-bold text-gray-500 uppercase mb-2"><i class="fas fa-money-bill mr-1 text-orange-500"></i>Frais à payer</h4>
            ${sFees.length ? sFees.map(f => `<div class="flex justify-between text-xs border-b py-1"><span>${esc(f.label)}<br><span class="text-gray-400">Échéance : ${fmtDate(f.due_date)}</span></span><b class="${f.status==='overdue'?'text-red-600':'text-blue-600'}">${fmtMoney(f.amount)}</b></div>`).join('') : '<p class="text-xs text-green-600"><i class="fas fa-circle-check mr-1"></i>Tous les frais sont réglés</p>'}
          </div>
        </div>
      </section>`;
    }).join('')}
    <section class="bg-white rounded-xl shadow p-5">
      <h3 class="font-bold text-gray-700 mb-3"><i class="fas fa-bell text-amber-500 mr-2"></i>Notifications récentes</h3>
      ${notifs.length ? notifs.map(n => `
        <div class="flex gap-3 items-start border-b py-2">
          <i class="fas ${notifIcon(n.type)} mt-1"></i>
          <div><b class="text-sm">${esc(n.title||n.type)}</b><p class="text-xs text-gray-500">${esc(n.message)}</p><p class="text-[10px] text-gray-400">${fmtDT(n.created_at)}</p></div>
        </div>`).join('') : '<p class="text-gray-400 text-sm">Aucune notification</p>'}
    </section>
  </div>`;
};

// ================= F73 L4 : MON COMPTE (page unifiée, tous les rôles) =================
// Remplace les écrans dispersés : l'ancien modal « Mon profil » (parents) et l'onglet
// « Mon compte » caché dans Paramètres (admin). Une seule page, atteignable depuis le
// menu utilisateur pour les quatre rôles.
VIEWS.account = async function (el) {
  const u = App.user || {};
  const isParent = u.role === 'parent';
  el.innerHTML = pageHeader('Mon compte', 'fa-circle-user') + `
  <div class="max-w-2xl space-y-4">
    <section class="bg-white rounded-xl shadow p-5" aria-labelledby="ac-identity">
      <div class="flex items-center gap-3 mb-4">
        <span class="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 text-blue-950 flex items-center justify-center text-lg font-black">${esc((u.name || '?')[0])}</span>
        <div class="min-w-0">
          <b id="ac-identity" class="block truncate text-slate-800">${esc(u.name || '')}</b>
          <span class="text-xs text-slate-500">${esc(roleLabel(u.role))}${u.email ? ' · ' + esc(u.email) : ''}</span>
        </div>
      </div>
      <form onsubmit="saveAccountProfile(event)">
        <label class="${lblCls}" for="ac-name">Nom complet</label>
        <input id="ac-name" value="${esc(u.name || '')}" class="${inputCls} mb-3">
        <label class="${lblCls}" for="ac-phone">Téléphone</label>
        <input id="ac-phone" value="${esc(u.phone || '')}" class="${inputCls} mb-3" placeholder="+216 ...">
        <div id="ac-prof-error" class="text-red-600 text-sm mb-3 hidden"></div>
        <button type="submit" class="${btnPrimary}"><i class="fas fa-save mr-1"></i> Enregistrer mes informations</button>
      </form>
    </section>

    <section class="bg-white rounded-xl shadow p-5">
      <h3 class="font-bold text-gray-700 mb-1"><i class="fas fa-key text-blue-600 mr-2"></i>Identifiants de connexion</h3>
      <p class="text-xs text-gray-500 mb-4">Le mot de passe actuel est requis pour changer votre email ou votre mot de passe.</p>
      ${u.has_google ? `<div class="flex items-center gap-3 bg-gray-50 border rounded-lg p-3 mb-4 text-sm">${u.avatar_url ? `<img src="${esc(u.avatar_url)}" class="w-9 h-9 rounded-full" referrerpolicy="no-referrer" alt="">` : '<i class="fab fa-google text-lg"></i>'}<div><b>Compte lié à Google</b><div class="text-xs text-gray-500">Vous pouvez vous connecter avec Google${u.auth_provider === 'google' ? '. Définissez un mot de passe ci-dessous pour aussi vous connecter sans Google.' : ' ou avec votre mot de passe.'}</div></div></div>` : ''}
      <form onsubmit="saveAccountCredentials(event)">
        <label class="${lblCls}" for="ac-email">Email de connexion</label>
        <input id="ac-email" type="email" value="${esc(u.email || '')}" class="${inputCls} mb-3">
        <div class="border-t pt-4 mb-4">
          <label class="${lblCls}" for="ac-newpass">Nouveau mot de passe <span class="text-gray-400 font-normal">(laisser vide pour ne pas changer)</span></label>
          <input id="ac-newpass" type="password" class="${inputCls} mb-3" autocomplete="new-password" minlength="8" placeholder="Minimum 8 caractères">
          <label class="${lblCls}" for="ac-newpass2">Confirmer le nouveau mot de passe</label>
          <input id="ac-newpass2" type="password" class="${inputCls}" autocomplete="new-password">
        </div>
        <div class="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
          <label class="${lblCls} text-amber-800" for="ac-curpass"><i class="fas fa-lock mr-1"></i>Mot de passe actuel (obligatoire)</label>
          <input id="ac-curpass" type="password" required class="${inputCls}" autocomplete="current-password">
        </div>
        <div id="ac-cred-error" class="text-red-600 text-sm mb-3 hidden"></div>
        <button type="submit" class="${btnPrimary}"><i class="fas fa-shield-halved mr-1"></i> Mettre à jour</button>
      </form>
    </section>

    ${isParent ? `
    <section class="bg-white rounded-xl shadow p-5" id="ac-students">
      <h3 class="font-bold text-gray-700 mb-1"><i class="fas fa-user-graduate text-blue-600 mr-2"></i>Mes enfants</h3>
      <p class="text-xs text-gray-500 mb-3">Élèves rattachés à votre compte.</p>
      <div id="ac-students-list" class="text-sm text-gray-400"><i class="fas fa-spinner fa-spin mr-2"></i>Chargement…</div>
      <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-4">
        <label class="${lblCls}" for="ac-code"><i class="fas fa-shield-halved text-green-500 mr-1"></i>Lier un élève avec son code (ex : RCF-12-ABCD)</label>
        <div class="flex gap-2">
          <input id="ac-code" class="${inputCls} flex-1 uppercase" placeholder="RCF-12-ABCD" autocomplete="off">
          <button type="button" onclick="linkStudentByCode('ac-code')" class="${btnPrimary}"><i class="fas fa-link"></i></button>
        </div>
        <p class="text-xs text-gray-400 mt-1">Le code vous est communiqué par l'école. Pour retirer une liaison, contactez l'administration.</p>
      </div>
    </section>` : ''}

    <div id="ac-sessions"></div>

    <section class="bg-white rounded-xl shadow p-5">
      <h3 class="font-bold text-gray-700 mb-3"><i class="fas fa-right-from-bracket text-red-500 mr-2"></i>Fin de session</h3>
      <div class="flex flex-wrap gap-2">
        <button onclick="logout()" class="${btnSecondary}"><i class="fas fa-right-from-bracket mr-1"></i> Se déconnecter</button>
        <button onclick="logoutAllDevices()" class="${btnSecondary} text-red-600"><i class="fas fa-power-off mr-1"></i> Déconnecter tous les appareils</button>
      </div>
    </section>
  </div>`;
  renderActiveSessions('ac-sessions');
  if (isParent) renderAccountStudents();
};

async function renderAccountStudents() {
  const box = document.getElementById('ac-students-list');
  if (!box) return;
  const ids = linkedIds();
  if (!ids.length) {
    box.innerHTML = `<p class="text-sm text-gray-400">Aucun élève n'est encore rattaché à votre compte. Saisissez le code fourni par l'école ci-dessous.</p>`;
    return;
  }
  let rows = [];
  try { rows = await db.list('students', `select=id,first_name,last_name,level,class_name&id=in.(${ids.join(',')})`); } catch {}
  box.innerHTML = rows.length ? `<div class="divide-y">${rows.map(s => `
    <div class="flex items-center gap-3 py-2">
      <span class="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">${esc((s.first_name || '?')[0])}</span>
      <div class="min-w-0 flex-1"><b class="block truncate text-slate-800">${esc(s.first_name)} ${esc(s.last_name)}</b>
      <span class="text-xs text-slate-500">${esc(LEVEL_LABELS[s.level] || s.level)}${s.class_name ? ' · ' + esc(s.class_name) : ''}</span></div>
      <span class="badge badge-green text-xs"><i class="fas fa-link mr-1"></i>Lié</span>
    </div>`).join('')}</div>` : `<p class="text-sm text-gray-400">Aucun élève n'est encore rattaché à votre compte.</p>`;
}

async function saveAccountProfile(e) {
  e.preventDefault();
  const errEl = document.getElementById('ac-prof-error');
  if (errEl) errEl.classList.add('hidden');
  try {
    await api.patch('/profile', { name: formVal('ac-name'), phone: formVal('ac-phone') });
    const me = (await api.get('/auth/me')).data.user;
    App.user = { ...App.user, ...me };
    toast('Informations mises à jour'); render();
  } catch (err) {
    const msg = err.response?.data?.error || 'Erreur lors de la mise à jour';
    if (errEl) { errEl.textContent = msg; errEl.classList.remove('hidden'); } else toast(msg, 'error');
  }
}

async function saveAccountCredentials(e) {
  e.preventDefault();
  const errEl = document.getElementById('ac-cred-error');
  if (errEl) errEl.classList.add('hidden');
  const fail = (msg) => { if (errEl) { errEl.textContent = msg; errEl.classList.remove('hidden'); } else toast(msg, 'error'); };
  const email = formVal('ac-email');
  const np = document.getElementById('ac-newpass').value;
  const np2 = document.getElementById('ac-newpass2').value;
  const cur = document.getElementById('ac-curpass').value;
  if (np && np !== np2) return fail('Les deux nouveaux mots de passe ne correspondent pas.');
  if (np && np.length < 8) return fail('Le nouveau mot de passe doit contenir au moins 8 caractères.');
  if (!np && email === (App.user.email || '')) return fail('Rien à modifier : saisissez un nouveau mot de passe ou changez d\'email.');
  const payload = { name: App.user.name, phone: App.user.phone || '', email, current_password: cur };
  if (np) payload.new_password = np;
  try {
    const r = await api.patch('/auth/me', payload);
    App.user = { ...App.user, ...r.data.user };
    toast(np ? 'Mot de passe modifié — les autres appareils ont été déconnectés' : 'Email mis à jour');
    render();
  } catch (err) { fail(err.response?.data?.error || 'Erreur lors de la mise à jour'); }
}

async function linkStudentByCode(inputId = 'pp-code') {
  const code = (formVal(inputId) || '').trim();
  if (!code) return toast('Saisissez le code élève', 'error');
  try {
    const r = (await api.post('/link-student', { code })).data;
    if (r.linked_student_ids) App.user.linked_student_ids = r.linked_student_ids;
    toast(`✅ ${r.student.first_name} ${r.student.last_name} lié(e) à votre compte !`);
    closeModal(); render();
  } catch (e) { toast(e.response?.data?.error || 'Code invalide', 'error'); }
}

// ================= PARAMÈTRES (admin) =================
VIEWS.settings = async function(el) {
  const tab = App.cache.settingsTab || 'users';
  el.innerHTML = pageHeader('Paramètres', 'fa-gear') + `
  <div class="flex gap-2 mb-4">
    ${[['users','fa-users','Utilisateurs'],['school','fa-building-columns','Établissement'],['year','fa-calendar-check','Année scolaire'],['data','fa-seedling','Données de départ'],['backup','fa-database','Sauvegardes'],['notifs','fa-bell','Notifications'],['audit','fa-clipboard-list','Journal d\'audit'],['trash','fa-trash-can','Corbeille'],['docs','fa-file-shield','Documents & filigrane'],...(((App.user && App.user.is_super_admin) || ((window.__BRAND__||{}).tenant_default !== false && App.user && App.user.role === 'admin')) ? [['tenants','fa-city','Établissements']] : []),['account','fa-user-shield','Mon compte']].map(([k,i,l]) => `
      <button onclick="App.cache.settingsTab='${k}'; render()" class="px-4 py-2 rounded-lg text-sm font-semibold ${tab===k?'bg-blue-600 text-white':'bg-white border text-gray-600'}"><i class="fas ${i} mr-1"></i> ${l}</button>`).join('')}
  </div>
  <div id="settings-content"></div>`;
  const content = document.getElementById('settings-content');
  if (tab === 'users') await renderUsersTab(content);
  else if (tab === 'school') await renderSchoolTab(content);
  else if (tab === 'account') await renderMyAccountTab(content);
  else if (tab === 'audit') await renderAuditTab(content);
  else if (tab === 'year') await renderYearTab(content);
  else if (tab === 'backup') await renderBackupTab(content);
  else if (tab === 'trash') await renderTrashTab(content);
  else if (tab === 'docs') await renderDocsTab(content);
  else if (tab === 'data') await renderProvisionTab(content);
  else if (tab === 'tenants') await renderTenantsAdminTab(content);
  else await renderNotifsTab(content);
};

// ---- Année scolaire ----
async function renderYearTab(el) {
  const r = (await api.get('/school-years')).data;
  if (!r.supported) { el.innerHTML = `<div class="bg-amber-50 border border-amber-300 text-amber-800 rounded-lg p-4 text-sm"><i class="fas fa-triangle-exclamation mr-2"></i>La gestion des années scolaires nécessite l'exécution de <code>migrations/0009_school_years.sql</code> dans Supabase SQL Editor.</div>`; return; }
  const cur = r.items.find(y => y.is_current);
  el.innerHTML = `
  <div class="grid lg:grid-cols-2 gap-4">
    <div class="bg-white rounded-xl shadow p-5">
      <h3 class="font-bold text-gray-700 mb-3"><i class="fas fa-calendar-check text-blue-600 mr-2"></i>Années scolaires · السنوات الدراسية</h3>
      <table class="data-table w-full text-sm">
        <thead><tr><th>Année</th><th>Période</th><th>Statut</th><th></th></tr></thead>
        <tbody>${r.items.map(y => `<tr>
          <td class="font-bold">${esc(y.label)}</td>
          <td class="text-xs text-gray-500">${fmtDate(y.start_date)} → ${fmtDate(y.end_date)}</td>
          <td>${y.is_current ? '<span class="badge badge-green">En cours</span>' : '<span class="badge badge-gray"><i class="fas fa-lock mr-1"></i>Clôturée</span>'}</td>
          <td class="text-right">${y.is_current ? '' : `<button onclick="setSchoolYear('${y.label}')" class="text-blue-600 text-xs hover:underline mr-2"><i class="fas fa-eye mr-1"></i>Consulter</button><button onclick="reopenYear('${y.label}')" class="text-amber-600 text-xs hover:underline" title="Redéfinir comme année en cours (correction)"><i class="fas fa-rotate-left mr-1"></i>Rouvrir</button>`}</td>
        </tr>`).join('')}</tbody>
      </table>
      <p class="text-xs text-gray-400 mt-3"><i class="fas fa-circle-info mr-1"></i>Les notes, présences, frais, événements et inscriptions sont rattachés à l'année en cours. Les années clôturées restent consultables en lecture seule via le sélecteur de la barre latérale.</p>
    </div>
    <div class="bg-white rounded-xl shadow p-5 border-2 border-amber-200">
      <h3 class="font-bold text-gray-700 mb-1"><i class="fas fa-forward-step text-amber-500 mr-2"></i>Assistant « Nouvelle année scolaire »</h3>
      <p class="text-xs text-gray-500 mb-3">Clôture <b>${esc(cur?.label||'')}</b>, ouvre <b>${cur ? cur.label.split('-').map(n=>+n+1).join('-') : ''}</b> et fait passer les élèves au niveau supérieur (1AP→2AP … 6AP→7AB … 4AS→sortants). Vous validez élève par élève : <b>promu</b>, <b>redoublant</b> ou <b>sortant</b>. Les élèves sortants deviennent inactifs (historique conservé).</p>
      <ul class="text-xs text-gray-600 space-y-1 mb-4">
        <li><i class="fas fa-check text-green-500 mr-1"></i>Les données de ${esc(cur?.label||'')} restent consultables (bulletins, paiements, présences).</li>
        <li><i class="fas fa-check text-green-500 mr-1"></i>Les mensualités de la nouvelle année seront générées automatiquement.</li>
        <li><i class="fas fa-triangle-exclamation text-amber-500 mr-1"></i>À faire <b>une seule fois</b>, en fin d'année (juillet-août), après la saisie de toutes les notes.</li>
      </ul>
      <div class="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-800 mb-3"><i class="fas fa-triangle-exclamation mr-1"></i><b>Attention :</b> cette opération modifie le niveau de <b>tous les élèves</b> et clôture l'année. Elle n'est <b>pas</b> destinée aux tests. Une annulation n'est possible que dans les 30 jours et tant qu'aucune donnée (notes, présences…) n'a été saisie dans la nouvelle année.</div>
      <button onclick="showRolloverWizard()" class="${btnPrimary} bg-amber-500 hover:bg-amber-600"><i class="fas fa-wand-magic-sparkles mr-1"></i> Lancer l'assistant</button>
      <div id="rollback-block" class="mt-4"></div>
    </div>
  </div>`;
  loadRollbackBlock();
}
async function loadRollbackBlock() {
  const el = document.getElementById('rollback-block'); if (!el) return;
  try {
    const i = (await api.get('/school-years/rollback/preview')).data;
    if (!i.previous || !i.closed_at) return;
    el.innerHTML = `<div class="border-t pt-3">
      <h4 class="font-bold text-sm text-gray-700 mb-1"><i class="fas fa-rotate-left text-red-500 mr-1"></i>Annuler le dernier passage (${esc(i.previous)} → ${esc(i.current)})</h4>
      <p class="text-xs text-gray-500 mb-2">Passage effectué le ${fmtDT(i.closed_at)} (il y a ${i.days} jour(s)) — ${i.students} élève(s) : ${i.outcomes.promu} promu(s), ${i.outcomes.redoublant} redoublant(s), ${i.outcomes.sortant} sortant(s).</p>
      ${i.possible ? `<button onclick="doRollback('${esc(i.previous)}')" class="${btnSecondary} text-sm text-red-700 border-red-300"><i class="fas fa-rotate-left mr-1"></i> Annuler et revenir à ${esc(i.previous)}</button>` : `<p class="text-xs text-amber-700"><i class="fas fa-lock mr-1"></i>${esc(i.reason || 'Annulation impossible')}</p>`}
    </div>`;
  } catch (e) { /* silencieux */ }
}
async function doRollback(prev) {
  const v = prompt(`Cette action restaure les niveaux/statuts des élèves, supprime les mensualités non payées de la nouvelle année et rétablit ${prev} comme année en cours.\n\nPour confirmer, saisissez : ${prev}`);
  if (v === null) return; if (v.trim() !== prev) return toast('Confirmation incorrecte', 'error');
  try { const r = (await api.post('/school-years/rollback', { confirm: prev })).data; await loadSchoolYears(); App.year = App.currentYear; toast(`Retour à ${r.current} — ${r.restored} élève(s) restauré(s)`); render(); }
  catch (e) { toast(e.response?.data?.error || 'Erreur', 'error'); }
}

async function reopenYear(label) {
  if (!confirm(`Redéfinir ${label} comme année EN COURS ? L'année actuelle sera marquée clôturée. À n'utiliser qu'en cas d'erreur.`)) return;
  try { await api.post('/school-years/set-current', { label }); await loadSchoolYears(); toast('Année en cours : ' + label); render(); }
  catch (e) { toast(e.response?.data?.error || 'Erreur', 'error'); }
}

async function showRolloverWizard() {
  let p;
  try { p = (await api.get('/school-years/rollover/preview')).data; } catch (e) { toast(e.response?.data?.error || 'Erreur', 'error'); return; }
  App.cache.rollover = { decisions: Object.fromEntries(p.students.map(s => [s.id, s.outcome])), preview: p };
  const OUT = { promu: ['Promu', 'badge-green'], redoublant: ['Redoublant', 'badge-yellow'], sortant: ['Sortant', 'badge-gray'] };
  const row = s => `<tr id="ro-${s.id}">
    <td class="font-semibold text-sm">${esc(s.first_name)} ${esc(s.last_name)}</td>
    <td class="text-center"><span class="badge badge-blue">${esc(s.level)}</span></td>
    <td class="text-center text-xs ${s.average === null ? 'text-gray-300' : s.average < 10 ? 'text-red-600 font-bold' : 'text-green-700'}">${s.average === null ? '—' : s.average.toFixed(2)}</td>
    <td class="text-center">
      <select onchange="App.cache.rollover.decisions[${s.id}]=this.value; rolloverUpdateCounts()" class="border rounded px-2 py-1 text-xs">
        ${s.next_level ? `<option value="promu" ${s.outcome==='promu'?'selected':''}>Promu → ${s.next_level}</option>` : ''}
        <option value="redoublant" ${s.outcome==='redoublant'?'selected':''}>Redoublant (${s.level})</option>
        <option value="sortant" ${s.outcome==='sortant'?'selected':''}>Sortant (inactif)</option>
      </select>
    </td></tr>`;
  openModal(`<i class="fas fa-wand-magic-sparkles text-amber-500 mr-2"></i>Nouvelle année scolaire : ${esc(p.current)} → ${esc(p.next)}`, `
    <div class="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 mb-3"><i class="fas fa-lightbulb mr-1"></i>Décision proposée automatiquement : <b>promu</b> (moyenne ≥ 10 ou sans notes), <b>redoublant</b> suggéré si moyenne &lt; 10, <b>sortant</b> en fin de 4AS. Ajustez chaque ligne si nécessaire.</div>
    <div class="flex gap-2 mb-2 text-xs" id="ro-counts"></div>
    <div class="max-h-80 overflow-y-auto border rounded-lg">
      <table class="data-table w-full"><thead class="sticky top-0 bg-white"><tr><th>Élève</th><th class="text-center">Niveau ${esc(p.current)}</th><th class="text-center">Moyenne</th><th class="text-center">Décision ${esc(p.next)}</th></tr></thead>
      <tbody>${p.students.map(row).join('') || '<tr><td colspan="4" class="text-center text-gray-400 py-6">Aucun élève actif</td></tr>'}</tbody></table>
    </div>
    <div class="grid grid-cols-2 gap-3 mt-4">
      <div><label class="${lblCls}">Début ${esc(p.next)}</label><input id="ro-start" type="date" value="${p.next.split('-')[0]}-09-01" class="${inputCls}"></div>
      <div><label class="${lblCls}">Fin ${esc(p.next)}</label><input id="ro-end" type="date" value="${p.next.split('-')[1]}-06-30" class="${inputCls}"></div>
    </div>
    <div class="bg-red-50 border border-red-200 rounded-lg p-3 mt-4">
      <label class="${lblCls} text-red-800"><i class="fas fa-triangle-exclamation mr-1"></i>Pour confirmer la clôture de <b>${esc(p.current)}</b>, saisissez son libellé exact :</label>
      <input id="ro-confirm" class="${inputCls}" placeholder="${esc(p.current)}" autocomplete="off">
    </div>
    <div id="ro-error" class="text-red-600 text-sm mt-2 hidden"></div>
    <button onclick="doRollover()" id="ro-btn" class="${btnPrimary} w-full mt-4 bg-amber-500 hover:bg-amber-600"><i class="fas fa-forward-step mr-1"></i> Clôturer ${esc(p.current)} et ouvrir ${esc(p.next)}</button>
  `, { wide: true });
  rolloverUpdateCounts();
}
function rolloverUpdateCounts() {
  const d = Object.values(App.cache.rollover?.decisions || {});
  const c = k => d.filter(x => x === k).length;
  const el = document.getElementById('ro-counts'); if (!el) return;
  el.innerHTML = `<span class="badge badge-green">${c('promu')} promu(s)</span><span class="badge badge-yellow">${c('redoublant')} redoublant(s)</span><span class="badge badge-gray">${c('sortant')} sortant(s)</span><span class="text-gray-400 ml-auto">${d.length} élève(s)</span>`;
}
async function doRollover() {
  const err = document.getElementById('ro-error'); err.classList.add('hidden');
  const btn = document.getElementById('ro-btn'); btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Traitement en cours…';
  try {
    const r = (await api.post('/school-years/rollover', { decisions: App.cache.rollover.decisions, start_date: formVal('ro-start'), end_date: formVal('ro-end'), confirm: formVal('ro-confirm') })).data;
    closeModal(); await loadSchoolYears(); App.year = App.currentYear;
    toast(`Année ${r.opened} ouverte ✅ — ${r.promu} promu(s), ${r.redoublant} redoublant(s), ${r.sortant} sortant(s)`);
    render();
  } catch (e) { err.textContent = e.response?.data?.error || 'Erreur'; err.classList.remove('hidden'); btn.disabled = false; btn.innerHTML = '<i class="fas fa-forward-step mr-1"></i> Réessayer'; }
}

// ---- Sauvegardes ----
const BK_LABELS = { school_years:'Années scolaires', students:'Élèves', student_year_levels:'Parcours élèves', teachers:'Enseignants', teacher_students:'Affectations', classes:'Classes', subjects:'Matières', grades:'Notes', attendance:'Présences', fees:'Frais', courses:'Cours', interactive_courses:'Cours interactifs', events:'Événements', notifications:'Notifications', notification_reads:'Lectures notif.', registrations:'Inscriptions', settings:'Paramètres', user_accounts:'Comptes', audit_log:"Journal d'audit" };
const fmtBytes = n => n > 1048576 ? (n/1048576).toFixed(1)+' Mo' : n > 1024 ? Math.round(n/1024)+' Ko' : n+' o';
async function renderBackupTab(el) {
  const st = (await api.get('/admin/backup/status')).data;
  const total = Object.values(st.counts).filter(n => n >= 0).reduce((a,b) => a+b, 0);
  el.innerHTML = `
  <div class="grid lg:grid-cols-2 gap-4">
    <div class="bg-white rounded-xl shadow p-5">
      <h3 class="font-bold text-gray-700 mb-1"><i class="fas fa-download text-blue-600 mr-2"></i>Exporter une sauvegarde complète</h3>
      <p class="text-xs text-gray-500 mb-3">Toutes les tables, toutes les années, y compris la corbeille (<b>${total.toLocaleString('fr-FR')}</b> lignes). Les mots de passe ne sont jamais exportés. Conservez le fichier en lieu sûr (Google Drive, disque externe…).</p>
      <div class="flex gap-2 flex-wrap mb-4">
        <button onclick="backupDownloadJson()" id="bk-json" class="${btnPrimary}"><i class="fas fa-file-code mr-1"></i> Télécharger JSON (restaurable)</button>
        <button onclick="backupDownloadExcel()" id="bk-xlsx" class="${btnSecondary}"><i class="fas fa-file-excel text-green-600 mr-1"></i> Télécharger Excel (lecture)</button>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
        ${st.tables.map(t => `<div class="flex justify-between bg-gray-50 rounded px-2 py-1"><span class="text-gray-600 truncate">${BK_LABELS[t]||t}</span><b class="${st.counts[t] < 0 ? 'text-red-500' : 'text-gray-800'}">${st.counts[t] < 0 ? 'n/d' : st.counts[t]}</b></div>`).join('')}
      </div>
      <div class="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-900"><i class="fas fa-cloud mr-1"></i><b>Sauvegarde automatique hebdomadaire</b> vers le stockage Cloudflare R2 : ${st.r2 ? 'activée ✅' : 'sera activée lors du déploiement en production (rétention 12 semaines).'}</div>
    </div>
    <div class="bg-white rounded-xl shadow p-5">
      <h3 class="font-bold text-gray-700 mb-1"><i class="fas fa-clock-rotate-left text-amber-500 mr-2"></i>Historique des sauvegardes</h3>
      ${st.history.length ? `<table class="data-table w-full text-xs"><thead><tr><th>Date</th><th>Par</th><th class="text-right">Lignes</th><th class="text-right">Taille</th></tr></thead><tbody>
        ${st.history.map(h => `<tr><td>${fmtDT(h.at)}</td><td class="truncate max-w-[140px]">${esc(h.by||'')}${h.kind==='auto' ? ' <span class="badge badge-blue">auto</span>' : ''}</td><td class="text-right">${(h.rows||0).toLocaleString('fr-FR')}</td><td class="text-right">${fmtBytes(h.size||0)}</td></tr>`).join('')}
      </tbody></table>` : '<p class="text-gray-400 text-sm py-4 text-center"><i class="fas fa-box-open text-2xl block mb-1"></i>Aucune sauvegarde effectuée pour l\'instant</p>'}
      ${st.history.length ? `<p class="text-xs mt-3 ${daysSince(st.history[0].at) > 7 ? 'text-red-600' : 'text-green-700'}"><i class="fas ${daysSince(st.history[0].at) > 7 ? 'fa-triangle-exclamation' : 'fa-circle-check'} mr-1"></i>Dernière sauvegarde il y a ${daysSince(st.history[0].at)} jour(s)${daysSince(st.history[0].at) > 7 ? ' — pensez à exporter régulièrement.' : '.'}</p>` : ''}
    </div>
    <div class="bg-white rounded-xl shadow p-5 lg:col-span-2 border-2 border-red-100">
      <h3 class="font-bold text-gray-700 mb-1"><i class="fas fa-upload text-red-500 mr-2"></i>Restaurer une table depuis une sauvegarde JSON</h3>
      <p class="text-xs text-gray-500 mb-3">Choisissez un fichier de sauvegarde, puis la table à restaurer. <b>Compléter</b> ajoute / met à jour les lignes du fichier sans toucher au reste ; <b>Remplacer</b> vide la table puis la recharge (irréversible, confirmation requise). Les mots de passe des comptes ne sont jamais écrasés.</p>
      <div class="flex flex-wrap gap-3 items-end">
        <div><label class="${lblCls}">Fichier JSON</label><input type="file" id="bk-file" accept=".json,application/json" class="${inputCls}" onchange="backupFileChosen(this)"></div>
        <div><label class="${lblCls}">Table</label><select id="bk-table" class="${inputCls} min-w-[220px]" disabled><option value="">— choisir un fichier —</option></select></div>
        <div><label class="${lblCls}">Mode</label><select id="bk-mode" class="${inputCls}"><option value="upsert">Compléter / mettre à jour</option><option value="replace">Remplacer (vider puis recharger)</option></select></div>
        <button onclick="backupRestore()" id="bk-restore" class="${btnPrimary} bg-red-600 hover:bg-red-700" disabled><i class="fas fa-rotate-left mr-1"></i> Restaurer</button>
      </div>
      <div id="bk-file-info" class="text-xs text-gray-500 mt-2"></div>
      <div id="bk-result" class="text-sm mt-2"></div>
    </div>
  </div>`;
}
function daysSince(iso) { return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000); }

async function backupFetch() {
  const r = await api.get('/admin/backup/export', { responseType: 'blob' });
  const text = await r.data.text();
  return { text, data: JSON.parse(text), filename: (r.headers['content-disposition'] || '').match(/filename="([^"]+)"/)?.[1] || 'rahma-academy-backup.json' };
}
function triggerDownload(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
async function backupDownloadJson() {
  const btn = document.getElementById('bk-json'); btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Export en cours…';
  try { const { text, filename } = await backupFetch(); triggerDownload(new Blob([text], { type: 'application/json' }), filename); toast('Sauvegarde JSON téléchargée ✅'); render(); }
  catch (e) { toast(e.response?.data?.error || 'Erreur export', 'error'); btn.disabled = false; btn.innerHTML = '<i class="fas fa-file-code mr-1"></i> Télécharger JSON (restaurable)'; }
}
async function backupDownloadExcel() {
  const btn = document.getElementById('bk-xlsx'); btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Export en cours…';
  try {
    const { data, filename } = await backupFetch();
    const wb = XLSX.utils.book_new();
    const meta = [[`${brandName()} — Sauvegarde`], ['Exportée le', fmtDT(data.meta.exported_at)], ['Par', data.meta.exported_by || ''], [], ['Table', 'Lignes'], ...Object.entries(data.meta.tables)];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(meta), 'Résumé');
    for (const [t, rows] of Object.entries(data.tables)) {
      if (!rows.length) continue;
      const flat = rows.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v !== null && typeof v === 'object' ? JSON.stringify(v) : v])));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(flat), (BK_LABELS[t] || t).replace(/[\\/?*\[\]:]/g, ' ').slice(0, 31));
    }
    XLSX.writeFile(wb, filename.replace(/\.json$/, '.xlsx'));
    toast('Sauvegarde Excel téléchargée ✅'); render();
  } catch (e) { toast(e.response?.data?.error || e.message || 'Erreur export', 'error'); btn.disabled = false; btn.innerHTML = '<i class="fas fa-file-excel text-green-600 mr-1"></i> Télécharger Excel (lecture)'; }
}
let _bkLoaded = null;
async function backupFileChosen(input) {
  const f = input.files[0]; const info = document.getElementById('bk-file-info'); const sel = document.getElementById('bk-table');
  _bkLoaded = null; sel.innerHTML = '<option value="">— choisir une table —</option>'; sel.disabled = true; document.getElementById('bk-restore').disabled = true;
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data.tables || !data.meta) throw new Error(`Format inattendu (fichier non produit par ${brandName()})`);
    _bkLoaded = data;
    info.innerHTML = `<i class="fas fa-circle-check text-green-600 mr-1"></i>Sauvegarde du <b>${fmtDT(data.meta.exported_at)}</b> par ${esc(data.meta.exported_by||'?')} — ${Object.values(data.meta.tables).reduce((a,b)=>a+b,0).toLocaleString('fr-FR')} lignes`;
    for (const [t, rows] of Object.entries(data.tables)) if (t !== 'audit_log') sel.insertAdjacentHTML('beforeend', `<option value="${t}">${BK_LABELS[t]||t} (${rows.length})</option>`);
    sel.disabled = false; document.getElementById('bk-restore').disabled = false;
  } catch (e) { info.innerHTML = `<span class="text-red-600"><i class="fas fa-triangle-exclamation mr-1"></i>${esc(e.message)}</span>`; }
}
async function backupRestore() {
  const table = formVal('bk-table'); const mode = formVal('bk-mode'); const out = document.getElementById('bk-result');
  if (!_bkLoaded || !table) { toast('Choisissez un fichier et une table', 'warning'); return; }
  const rows = _bkLoaded.tables[table] || [];
  let confirm_ = undefined;
  if (mode === 'replace') { confirm_ = prompt(`⚠️ REMPLACER la table « ${BK_LABELS[table]||table} » : toutes les lignes actuelles seront supprimées puis ${rows.length} lignes rechargées.\n\nPour confirmer, tapez : ${table}`); if (confirm_ !== table) { toast('Restauration annulée', 'info'); return; } }
  else if (!confirm(`Compléter la table « ${BK_LABELS[table]||table} » avec ${rows.length} ligne(s) du fichier ? Les lignes existantes ayant le même identifiant seront mises à jour.`)) return;
  out.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i>Restauration en cours…';
  try {
    const r = (await api.post('/admin/backup/restore', { table, rows, mode, confirm: confirm_ })).data;
    out.innerHTML = `<span class="${r.ok ? 'text-green-700' : 'text-amber-700'}"><i class="fas ${r.ok ? 'fa-circle-check' : 'fa-triangle-exclamation'} mr-1"></i>${BK_LABELS[table]||table} : ${r.inserted} ajoutée(s), ${r.updated||0} mise(s) à jour${r.skipped ? ', ' + r.skipped + ' ignorée(s)' : ''} sur ${r.total}${r.errors.length ? ' — erreurs : ' + esc(r.errors.join(' ; ')) : ''}</span>`;
    toast(r.ok ? 'Restauration terminée ✅' : 'Restauration partielle', r.ok ? 'success' : 'warning');
  } catch (e) { out.innerHTML = `<span class="text-red-600"><i class="fas fa-triangle-exclamation mr-1"></i>${esc(e.response?.data?.error || 'Erreur')}</span>`; }
}

// ---- Journal d'audit ----
async function renderAuditTab(el) {
  const f = App.cache.auditFilter || {};
  const qs = Object.entries(f).filter(([,v]) => v).map(([k,v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  const r = (await api.get('/admin/audit?limit=300' + (qs ? '&' + qs : ''))).data;
  const ACTIONS = { login:'Connexion', login_failed:'Échec connexion', login_blocked:'Connexion bloquée', signup:'Inscription', create:'Création', update:'Modification', delete:'Suppression', soft_delete:'Mise en corbeille', restore:'Restauration', purge:'Suppression définitive' };
  const badge = a => ({ login:'badge-green', login_failed:'badge-yellow', login_blocked:'badge-red', create:'badge-blue', update:'badge-purple', delete:'badge-red', soft_delete:'badge-yellow', purge:'badge-red', restore:'badge-green', signup:'badge-blue' }[a] || 'badge-gray');
  const diff = (b, a) => {
    if (!b && !a) return '';
    if (!b) return `<span class="text-green-700">${esc(JSON.stringify(a)).slice(0, 220)}</span>`;
    if (!a) return `<span class="text-red-700 line-through">${esc(JSON.stringify(b)).slice(0, 220)}</span>`;
    const keys = Object.keys(a).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
    return keys.map(k => `<div><b>${esc(k)}</b> : <span class="text-red-600 line-through">${esc(String(b[k] ?? '∅'))}</span> → <span class="text-green-700">${esc(String(a[k] ?? '∅'))}</span></div>`).join('') || '<span class="text-gray-400">aucun changement</span>';
  };
  el.innerHTML = `
  ${!r.supported ? `<div class="bg-amber-50 border border-amber-300 text-amber-800 rounded-lg p-3 mb-4 text-sm"><i class="fas fa-triangle-exclamation mr-2"></i>Le journal d'audit nécessite l'exécution de <code>migrations/0007_security.sql</code> dans Supabase SQL Editor.</div>` : ''}
  <div class="bg-white rounded-xl shadow mb-4 p-4 flex flex-wrap gap-3 items-center">
    <select onchange="App.cache.auditFilter={...(App.cache.auditFilter||{}), action:this.value}; render()" class="${inputCls} max-w-[200px]">
      <option value="">Toutes les actions</option>
      ${Object.entries(ACTIONS).map(([k,v]) => `<option value="${k}" ${f.action===k?'selected':''}>${v}</option>`).join('')}
    </select>
    <select onchange="App.cache.auditFilter={...(App.cache.auditFilter||{}), table_name:this.value}; render()" class="${inputCls} max-w-[200px]">
      <option value="">Toutes les tables</option>
      ${['user_accounts','students','teachers','grades','attendance','fees','courses','interactive_courses','events','settings','registrations'].map(t => `<option value="${t}" ${f.table_name===t?'selected':''}>${t}</option>`).join('')}
    </select>
    <input type="text" placeholder="Email utilisateur" value="${esc(f.user_email||'')}" class="${inputCls} max-w-[220px]" onchange="App.cache.auditFilter={...(App.cache.auditFilter||{}), user_email:this.value}; render()">
    <input type="date" value="${esc(f.from||'')}" class="${inputCls} max-w-[160px]" onchange="App.cache.auditFilter={...(App.cache.auditFilter||{}), from:this.value}; render()">
    <input type="date" value="${esc(f.to||'')}" class="${inputCls} max-w-[160px]" onchange="App.cache.auditFilter={...(App.cache.auditFilter||{}), to:this.value}; render()">
    <button onclick="App.cache.auditFilter={}; render()" class="${btnSecondary}"><i class="fas fa-eraser mr-1"></i> Effacer</button>
    <span class="text-sm text-gray-500 ml-auto">${r.items.length} entrée(s)</span>
  </div>
  <div class="bg-white rounded-xl shadow overflow-x-auto">
    <table class="data-table w-full text-sm">
      <thead><tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Table / ID</th><th>Détail</th><th>IP</th></tr></thead>
      <tbody>
        ${r.items.map(a => `<tr>
          <td class="whitespace-nowrap text-xs">${fmtDT(a.created_at)}</td>
          <td class="text-xs"><div class="font-semibold">${esc(a.user_email||'—')}</div><div class="text-gray-400">${a.user_role ? roleLabel(a.user_role) : ''}</div></td>
          <td><span class="badge ${badge(a.action)}">${ACTIONS[a.action]||a.action}</span></td>
          <td class="text-xs"><b>${esc(a.table_name||'')}</b>${a.record_id ? ' #'+esc(a.record_id) : ''}</td>
          <td class="text-xs max-w-md">${diff(a.before, a.after)}</td>
          <td class="text-xs text-gray-400">${esc(a.ip||'')}</td>
        </tr>`).join('') || '<tr><td colspan="6" class="text-center text-gray-400 py-8">Aucune entrée</td></tr>'}
      </tbody>
    </table>
  </div>`;
}

// ---- Corbeille (soft-delete, 30 jours) ----
async function renderTrashTab(el) {
  const r = (await api.get('/admin/trash')).data;
  const TL = { students:'Élève', teachers:'Enseignant', grades:'Note', fees:'Frais', courses:'Cours', interactive_courses:'Cours interactif', events:'Événement', classes:'Classe' };
  const daysLeft = d => Math.max(0, Math.ceil((new Date(d) - Date.now()) / 86400000));
  el.innerHTML = `
  ${!r.supported ? `<div class="bg-amber-50 border border-amber-300 text-amber-800 rounded-lg p-3 mb-4 text-sm"><i class="fas fa-triangle-exclamation mr-2"></i>La corbeille nécessite l'exécution de <code>migrations/0007_security.sql</code>. En attendant, les suppressions restent définitives.</div>` : `<p class="text-sm text-gray-500 mb-4"><i class="fas fa-circle-info mr-1"></i>Les éléments supprimés sont conservés <b>${r.retention_days} jours</b> puis effacés automatiquement. Vous pouvez les restaurer à tout moment avant l'échéance.</p>`}
  <div class="bg-white rounded-xl shadow overflow-x-auto">
    <table class="data-table w-full text-sm">
      <thead><tr><th>Type</th><th>Élément</th><th>Supprimé le</th><th>Expire dans</th><th class="text-right">Actions</th></tr></thead>
      <tbody>
        ${(r.items||[]).map(it => `<tr>
          <td><span class="badge badge-gray">${TL[it.table]||it.table}</span></td>
          <td class="font-semibold">${esc(it.label)} <span class="text-gray-400 text-xs">#${it.id}</span></td>
          <td class="text-xs">${fmtDT(it.deleted_at)}</td>
          <td class="text-xs"><span class="badge ${daysLeft(it.expires_at) <= 5 ? 'badge-red' : 'badge-yellow'}">${daysLeft(it.expires_at)} j</span></td>
          <td class="text-right whitespace-nowrap">
            <button onclick="trashRestore('${it.table}', ${it.id})" class="text-green-600 hover:text-green-800 mr-3" title="Restaurer"><i class="fas fa-rotate-left"></i> Restaurer</button>
            <button onclick="trashPurge('${it.table}', ${it.id})" class="text-red-500 hover:text-red-700" title="Supprimer définitivement"><i class="fas fa-fire"></i></button>
          </td>
        </tr>`).join('') || '<tr><td colspan="5" class="text-center text-gray-400 py-8"><i class="fas fa-trash-can text-3xl mb-2 block"></i>Corbeille vide</td></tr>'}
      </tbody>
    </table>
  </div>`;
}
async function trashRestore(table, id) {
  try { await api.post('/admin/trash/restore', { table, id }); toast('Élément restauré'); render(); }
  catch (e) { toast(e.response?.data?.error || 'Erreur', 'error'); }
}
async function trashPurge(table, id) {
  if (!confirm('Supprimer DÉFINITIVEMENT cet élément ? Cette action est irréversible.')) return;
  try { await api.post('/admin/trash/purge', { table, id }); toast('Supprimé définitivement'); render(); }
  catch (e) { toast(e.response?.data?.error || 'Erreur', 'error'); }
}

// ---- Création d'un compte par l'admin (seule voie pour un nouvel administrateur) ----
function showAdminCreateUser() {
  openModal('<i class="fas fa-user-plus text-blue-600 mr-2"></i>Créer un compte utilisateur', `
    <form onsubmit="doAdminCreateUser(event)">
      <label class="${lblCls}">Nom complet</label><input id="au-name" required class="${inputCls} mb-3">
      <label class="${lblCls}">Email</label><input id="au-email" type="email" required class="${inputCls} mb-3">
      <label class="${lblCls}">Téléphone</label><input id="au-phone" class="${inputCls} mb-3" placeholder="+216 ...">
      <label class="${lblCls}">Mot de passe <span class="text-gray-400 font-normal">(8 caractères min.)</span></label><input id="au-password" type="text" required minlength="8" class="${inputCls} mb-3" value="${Math.random().toString(36).slice(2,8)}${Math.random().toString(36).slice(2,6).toUpperCase()}!">
      <label class="${lblCls}">Rôle</label>
      <select id="au-role" class="${inputCls} mb-4">
        <option value="admin">Administration</option><option value="teacher">Enseignant</option><option value="parent">Parent / Tuteur</option><option value="student">Élève</option>
      </select>
      <div id="au-error" class="text-red-600 text-sm mb-3 hidden"></div>
      <button type="submit" class="${btnPrimary} w-full"><i class="fas fa-user-plus mr-1"></i> Créer le compte</button>
    </form>`);
}
async function doAdminCreateUser(e) {
  e.preventDefault();
  const errEl = document.getElementById('au-error'); errEl.classList.add('hidden');
  try {
    await api.post('/admin/users', { name: formVal('au-name'), email: formVal('au-email'), phone: formVal('au-phone'), password: document.getElementById('au-password').value, role: formVal('au-role') });
    closeModal(); toast('Compte créé — communiquez le mot de passe à l\'utilisateur de façon sécurisée'); render();
  } catch (err) { errEl.textContent = err.response?.data?.error || 'Erreur'; errEl.classList.remove('hidden'); }
}

// ---- Gestion des utilisateurs ----
async function renderUsersTab(el) {
  const roleFilter = App.cache.userRoleFilter || '';
  const search = App.cache.userSearch || '';
  let users = (await api.get('/admin/users' + (roleFilter ? `?role=${roleFilter}` : ''))).data;
  if (search) users = users.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()));

  el.innerHTML = `
  <div class="bg-white rounded-xl shadow mb-4 p-4 flex flex-wrap gap-3 items-center">
    <input placeholder="Rechercher nom ou email..." value="${esc(search)}" class="${inputCls} max-w-xs"
      oninput="App.cache.userSearch=this.value; clearTimeout(App._ut); App._ut=setTimeout(()=>render(),400)">
    <select onchange="App.cache.userRoleFilter=this.value; render()" class="${inputCls} max-w-xs">
      <option value="">Tous les rôles</option>
      ${['admin','teacher','parent','student'].map(r=>`<option value="${r}" ${roleFilter===r?'selected':''}>${roleLabel(r)}</option>`).join('')}
    </select>
    <span class="text-sm text-gray-500 ml-auto">${users.length} utilisateur(s)</span>
    <button onclick="showAdminCreateUser()" class="${btnPrimary}"><i class="fas fa-user-plus mr-1"></i> Créer un compte</button>
  </div>
  ${users.some(u => u.role==='teacher' && u.status!=='active') ? `<div class="bg-blue-50 border border-blue-200 text-blue-800 rounded-lg p-3 mb-4 text-sm"><i class="fas fa-user-clock mr-2"></i><b>${users.filter(u => u.role==='teacher' && u.status!=='active').length}</b> compte(s) enseignant en attente de validation — activez-les via le statut.</div>` : ''}
  <div class="bg-white rounded-xl shadow overflow-x-auto">
    <table class="data-table w-full">
      <thead><tr><th>Nom</th><th>Email</th><th>Rôle</th><th>Statut</th><th>Dernière connexion</th><th class="text-right">Actions</th></tr></thead>
      <tbody>
        ${users.map(u => `<tr>
          <td class="font-semibold">${esc(u.name)}</td>
          <td class="text-xs">${esc(u.email)}</td>
          <td>
            <select onchange="changeUserRole(${u.id}, this.value)" class="border rounded px-2 py-1 text-xs" ${u.id===App.user.id?'disabled':''}>
              ${['admin','teacher','parent','student'].map(r=>`<option value="${r}" ${u.role===r?'selected':''}>${roleLabel(r)}</option>`).join('')}
            </select>
          </td>
          <td><span class="badge ${u.status==='active'?'badge-green':'badge-red'}">${u.status==='active'?'Actif':'Inactif'}</span></td>
          <td class="text-xs">${fmtDT(u.last_login)}</td>
          <td class="text-right whitespace-nowrap">
            ${u.id !== App.user.id ? `
            <button onclick="toggleUserStatus(${u.id}, '${u.status}')" class="${u.status==='active'?'text-orange-600':'text-green-600'} px-1" title="${u.status==='active'?'Désactiver':'Activer'}">
              <i class="fas ${u.status==='active'?'fa-user-slash':'fa-user-check'}"></i>
            </button>
            <button onclick="deleteUser(${u.id}, '${esc(u.name)}')" class="text-red-600 px-1"><i class="fas fa-trash"></i></button>` : '<span class="text-xs text-gray-400">Vous</span>'}
          </td>
        </tr>`).join('') || '<tr><td colspan="6" class="text-center py-8 text-gray-400">Aucun utilisateur</td></tr>'}
      </tbody>
    </table>
  </div>`;
}

async function toggleUserStatus(id, current) {
  try {
    await api.patch(`/admin/users/${id}`, { status: current === 'active' ? 'inactive' : 'active' });
    toast('Statut mis à jour'); render();
  } catch (e) { toast('Erreur', 'error'); }
}
async function changeUserRole(id, role) {
  try { await api.patch(`/admin/users/${id}`, { role }); toast('Rôle mis à jour'); }
  catch (e) { toast('Erreur', 'error'); render(); }
}
function deleteUser(id, name) {
  confirmDelete(`Supprimer l'utilisateur <b>${name}</b> ?`, async () => {
    await api.delete(`/admin/users/${id}`); toast('Utilisateur supprimé'); render();
  });
}

// ---- Paramètres école ----
// ---- F62 : Établissement (identité / marque blanche) ----
let _brandDraft = null;
async function renderSchoolTab(el) {
  let b; try { b = (await api.get('/brand')).data; } catch (e) { el.innerHTML = emptyState('fa-triangle-exclamation', 'Impossible de charger les paramètres', friendlyError(e)); return; }
  _brandDraft = JSON.parse(JSON.stringify(b));
  _brandScheme = JSON.parse(JSON.stringify(b.scheme || { preset: 'tunisie', cycles: [], levels: [] }));
  const T = b.types || {};
  const F = (id, label, val, extra = '') => `<div><label class="${lblCls}">${label}</label><input id="${id}" value="${esc(val ?? '')}" class="${inputCls}" ${extra} oninput="brandPreview()"></div>`;
  const C = (id, label, val) => `<div><label class="${lblCls}">${label}</label><div class="flex items-center gap-2"><input type="color" id="${id}" value="${esc(val)}" class="h-10 w-14 rounded border cursor-pointer" oninput="document.getElementById('${id}-hex').value=this.value; brandPreview()"><input id="${id}-hex" value="${esc(val)}" class="${inputCls} font-mono w-28" maxlength="7" oninput="if(/^#[0-9a-fA-F]{6}$/.test(this.value)){document.getElementById('${id}').value=this.value; brandPreview()}"></div></div>`;
  const so = b.social || {}, ld = b.landing || {};
  el.innerHTML = `
  <div class="grid lg:grid-cols-[1fr_320px] gap-5 items-start">
    <form onsubmit="saveBrand(event)" class="space-y-4" id="brand-form">
      <section class="bg-white rounded-xl shadow p-5">
        <h3 class="font-bold text-gray-800 mb-1"><i class="fas fa-building-columns text-blue-600 mr-2"></i>Identité de l'établissement</h3>
        <p class="text-xs text-slate-500 mb-4">Ces informations s'affichent partout : menu, page d'accueil, PDF (bulletins, quittances, attestations), filigranes, e-mails et notifications. La plateforme s'adapte à tout type d'établissement.</p>
        <div class="grid sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2 flex flex-wrap items-center gap-4">
            <div class="relative"><img id="brand-logo-preview" src="${esc(b.logo_url)}" class="w-24 h-24 object-contain rounded-xl border bg-slate-50 p-1" alt="Logo"><input type="hidden" id="br-logo_url" value="${esc(b.logo_url)}"><input type="hidden" id="br-icon_192_url" value="${esc(b.icon_192_url || '')}"><input type="hidden" id="br-icon_512_url" value="${esc(b.icon_512_url || '')}"><input type="hidden" id="br-icon_maskable_url" value="${esc(b.icon_maskable_url || '')}"><input type="hidden" id="br-icon_apple_touch_url" value="${esc(b.apple_touch_url || '')}"><input type="hidden" id="br-icon_rafiq_192_url" value="${esc(b.icon_rafiq_192_url || '')}"><input type="hidden" id="br-icon_rafiq_512_url" value="${esc(b.icon_rafiq_512_url || '')}"><input type="hidden" id="br-icon_rafiq_maskable_url" value="${esc(b.icon_rafiq_maskable_url || '')}"></div>
            <div class="flex-1 min-w-[200px]">
              <label class="${lblCls}">Logo <span class="text-gray-400 font-normal">(PNG transparent conseillé, carré, ≥ 512 px)</span></label>
              <div class="flex flex-wrap gap-2 items-center">
                <label class="${btnSecondary} cursor-pointer"><i class="fas fa-upload mr-1"></i> Choisir un fichier<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="hidden" onchange="brandUploadLogo(this.files[0])"></label>
                ${b.logo_url !== b.defaults?.logo_url ? `<button type="button" onclick="brandResetLogo()" class="${btnGhost} text-xs"><i class="fas fa-rotate-left mr-1"></i>Logo par défaut</button>` : ''}
                <button type="button" id="brand-regen-icons" onclick="brandRegenerateIcons()" class="${btnGhost} text-xs" title="Recalcule les icônes des deux applications depuis le logo actuel"><i class="fas fa-wand-magic-sparkles mr-1"></i>Régénérer les icônes</button>
                <span id="brand-logo-status" class="text-xs text-slate-500"></span>
              </div>
              ${!b.icon_rafiq_512_url ? `<p class="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1.5 mt-2"><i class="fas fa-triangle-exclamation mr-1"></i>Les icônes de رفيق المعلم n'ont pas encore été générées pour ce logo : cliquez sur <b>Régénérer les icônes</b> puis enregistrez, sinon les deux applications partageront la même icône sur l'écran d'accueil.</p>` : ''}
              <p class="text-[11px] text-slate-400 mt-1">Le logo sert aussi de filigrane sur les documents et d'icône d'application (PWA).</p>
            </div>
          </div>
          ${F('br-name', "Nom de l'établissement *", b.name, 'required maxlength="120"')}
          ${F('br-name_ar', 'الاسم بالعربية', b.name_ar, 'dir="rtl"')}
          ${F('br-short_name', 'Nom court (icône, onglet)', b.short_name, 'maxlength="30"')}
          <div><label class="${lblCls}">Type d'établissement</label><select id="br-type" class="${inputCls}" onchange="brandPreview()">${Object.entries(T).map(([k, v]) => `<option value="${k}" ${b.type === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>
          ${F('br-tagline', 'Slogan / sous-titre', b.tagline, 'maxlength="120"')}
          ${F('br-tagline_ar', 'الشعار بالعربية', b.tagline_ar, 'dir="rtl"')}
        </div>
      </section>
      <section class="bg-white rounded-xl shadow p-5">
        <h3 class="font-bold text-gray-800 mb-3"><i class="fas fa-address-card text-blue-600 mr-2"></i>Coordonnées & informations légales</h3>
        <div class="grid sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2">${F('br-address', 'Adresse', b.address)}</div>
          ${F('br-address_ar', 'العنوان بالعربية', b.address_ar, 'dir="rtl"')}
          ${F('br-phone', 'Téléphone', b.phone, 'inputmode="tel"')}
          ${F('br-email', 'E-mail', b.email, 'type="email"')}
          ${F('br-website', 'Site web', b.website, 'placeholder="https://…"')}
          ${F('br-director', 'Directeur / Responsable', b.director)}
          ${F('br-director_title', 'Titre du signataire (attestations)', b.director_title, 'placeholder="le Directeur"')}
          ${F('br-legal_id', 'Matricule fiscal / N° agrément', b.legal_id)}
          ${F('br-doc_prefix', 'Préfixe des documents (quittances, attestations)', b.doc_prefix, 'placeholder="ex : RA"')}
          <div class="sm:col-span-2"><label class="${lblCls}">Mentions légales (pied des documents)</label><textarea id="br-legal_text" rows="2" class="${inputCls}" oninput="brandPreview()">${esc(b.legal_text || '')}</textarea></div>
        </div>
      </section>
      <section class="bg-white rounded-xl shadow p-5" id="brand-levels">
        <h3 class="font-bold text-gray-800 mb-1"><i class="fas fa-layer-group text-blue-600 mr-2"></i>Structure pédagogique (cycles & niveaux)</h3>
        <p class="text-xs text-slate-500 mb-3">Adaptez les niveaux à votre établissement : classes scolaires, groupes d'âge (crèche), niveaux de formation, sessions… Choisissez un modèle puis ajustez librement. <b>Attention</b> : les élèves déjà enregistrés gardent leur code de niveau ; renommez plutôt que de supprimer.</p>
        <div class="flex flex-wrap gap-2 items-center mb-3">
          <select id="br-levels-preset" class="${inputCls} w-auto" onchange="brandLoadPreset(this.value)">${Object.entries(b.presets || {}).map(([k, v]) => `<option value="${k}" ${(b.scheme?.preset || '') === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}<option value="custom" ${b.scheme?.preset === 'custom' ? 'selected' : ''}>Personnalisé</option></select>
          <button type="button" onclick="brandAddCycle()" class="${btnSecondary} text-xs"><i class="fas fa-plus mr-1"></i>Cycle</button>
          <button type="button" onclick="brandAddLevel()" class="${btnSecondary} text-xs"><i class="fas fa-plus mr-1"></i>Niveau</button>
          <span class="text-xs text-slate-400 ml-auto" id="br-levels-count"></span>
        </div>
        <div id="br-levels-editor"></div>
      </section>
      <section class="bg-white rounded-xl shadow p-5">
        <h3 class="font-bold text-gray-800 mb-1"><i class="fas fa-palette text-blue-600 mr-2"></i>Couleurs, devise & langue</h3>
        <p class="text-xs text-slate-500 mb-3">Choisissez une <b>palette prête à l'emploi</b> (dont celle de رفيق المعلم) ou composez vos trois couleurs libres. Chaque utilisateur peut aussi se choisir une palette personnelle depuis le bouton 🎨 de la barre du haut.</p>
        <div class="mb-4">
          <label class="${lblCls}">Palette de l'établissement</label>
          <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-2" dir="rtl" id="br-palettes">
            <button type="button" data-pal="" onclick="brandPickPalette('')" class="pal-card ${!b.color_palette ? 'pal-on' : ''}">
              <span class="pal-bar" style="background:linear-gradient(135deg,${esc(b.color_dark)},${esc(b.color_primary)} 55%,${esc(b.color_accent)})"></span>
              <span class="min-w-0 text-right"><span class="block text-sm font-bold text-slate-800">Couleurs libres</span><span class="block text-[11px] text-slate-500">ألوان مخصّصة (ci-dessous)</span></span>
            </button>
            ${typeof paletteKeys === 'function' ? paletteKeys().map(k => { const p = paletteGet(k); return `<button type="button" data-pal="${k}" onclick="brandPickPalette('${k}')" class="pal-card ${b.color_palette === k ? 'pal-on' : ''}">
              <span class="pal-bar" style="background:linear-gradient(135deg,${p.dark},${p.primary} 55%,${p.accent})"></span>
              <span class="min-w-0 text-right"><span class="block text-sm font-bold text-slate-800">${esc(p.ar)}</span><span class="block text-[11px] text-slate-500">${esc(p.fr)} · ${esc(p.hint)}</span></span>
            </button>`; }).join('') : ''}
          </div>
          <input type="hidden" id="br-color_palette" value="${esc(b.color_palette || '')}">
          <p class="text-[11px] text-slate-400 mt-2" id="br-palette-hint"><i class="fas fa-circle-info mr-1"></i>Sans palette : les trois couleurs libres ci-dessous sont utilisées.</p>
        </div>
        <div class="grid sm:grid-cols-3 gap-3">
          ${C('br-color_primary', 'Couleur principale', b.color_primary)}
          ${C('br-color_accent', "Couleur d'accent", b.color_accent)}
          ${C('br-color_dark', 'Fond sombre (menu, accueil)', b.color_dark)}
          ${F('br-currency', 'Devise (affichage)', b.currency, 'maxlength="8" placeholder="DT, €, MAD, DZD…"')}
          ${F('br-currency_ar', 'الدولة/العملة بالعربية', b.currency_ar, 'dir="rtl"')}
          ${F('br-registration_fee', "Frais d'inscription (page publique)", b.registration_fee, 'type="number" min="0" step="0.5"')}
          ${F('br-country', 'Pays (code)', b.country, 'maxlength="2" placeholder="TN"')}
        </div>
      </section>
      <section class="bg-white rounded-xl shadow p-5" id="brand-edition">
        <h3 class="font-bold text-gray-800 mb-1"><i class="fas fa-layer-group text-blue-600 mr-2"></i>Édition de l'établissement</h3>
        <p class="text-xs text-slate-500 mb-3">L'édition définit ce que votre établissement peut faire. Elle est choisie <b>par l'établissement</b> et s'applique à tous ses utilisateurs — la lecture seule de la démo est imposée par le serveur, pas par le navigateur.</p>
        <div class="grid sm:grid-cols-3 gap-2" id="br-edition-cards">
          ${(b.editions || []).map(e => {
            const cur = (b.edition || {}).code === e.code;
            return `<button type="button" data-ed="${esc(e.code)}" onclick="brandPickEdition('${esc(e.code)}')" class="text-right border rounded-xl p-3 transition ${cur ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-400' : 'border-slate-200 hover:bg-slate-50'}">
              <span class="flex items-center gap-2 mb-1"><i class="fas ${e.code === 'demo' ? 'fa-flask-vial' : e.code === 'test' ? 'fa-vial' : 'fa-circle-check'} ${cur ? 'text-blue-600' : 'text-slate-400'}"></i>
                <span class="font-bold text-sm text-slate-800">${esc(e.label)}</span>
                <span class="text-[11px] text-slate-500" dir="rtl">${esc(e.label_ar || '')}</span>
                ${cur ? '<span class="ml-auto text-[10px] font-bold text-blue-600">ACTUELLE</span>' : ''}</span>
              <span class="block text-[11px] text-slate-500 leading-snug">${esc(e.hint || '')}</span>
            </button>`;
          }).join('')}
        </div>
        <p class="text-[11px] text-slate-400 mt-2"><i class="fas fa-circle-info mr-1"></i>Le changement est immédiat et journalisé. Revenir en « Complète » reste toujours possible, même depuis la démo.</p>
      </section>
      <section class="bg-white rounded-xl shadow p-5" id="brand-modules">
        <h3 class="font-bold text-gray-800 mb-1"><i class="fas fa-puzzle-piece text-blue-600 mr-2"></i>Modules activés</h3>
        <p class="text-xs text-slate-500 mb-3">Désactivez les fonctionnalités inutiles à votre établissement : elles disparaissent du menu, de la barre mobile, des raccourcis et de la recherche (les données sont conservées).</p>
        ${(() => { const locked = Object.entries((b.edition || {}).modules || {}).filter(([, v]) => v === false).map(([k]) => k);
          return locked.length ? `<p class="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-3"><i class="fas fa-lock mr-1"></i>Imposé par l'édition ${esc((b.edition || {}).label || '')} : ${locked.map(k => esc((MODULES[k] || {}).label || k)).join(' · ')}</p>` : ''; })()}
        <div class="grid sm:grid-cols-2 gap-2">
          ${Object.entries(MODULES).map(([k, m]) => {
            const locked = ((b.edition || {}).modules || {})[k] === false;
            return `<label class="flex items-start gap-3 border border-slate-200 rounded-xl p-3 ${locked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-slate-50'} ${(b.modules || {})[k] === false ? 'opacity-60' : ''}">
            <input type="checkbox" class="br-module mt-1" data-key="${k}" ${(b.modules || {})[k] === false ? '' : 'checked'} ${locked ? 'disabled title="Désactivé par l\'édition"' : ''} onchange="this.closest('label').classList.toggle('opacity-60', !this.checked)">
            <span class="min-w-0"><span class="font-semibold text-sm text-slate-800"><i class="fas ${m.icon} text-blue-500 mr-1.5 w-4"></i>${esc(m.label)}${locked ? ' <i class="fas fa-lock text-[10px] text-amber-600"></i>' : ''}</span><span class="block text-[11px] text-slate-500">${esc(m.desc)}</span></span>
          </label>`; }).join('')}
        </div>
      </section>
      <section class="bg-white rounded-xl shadow p-5">
        <h3 class="font-bold text-gray-800 mb-3"><i class="fas fa-globe text-blue-600 mr-2"></i>Page d'accueil publique & réseaux sociaux</h3>
        <div class="grid sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2">${F('br-landing-headline', "Titre d'accroche (sous le nom)", ld.headline, 'placeholder="ex : L\'excellence au service de chaque élève"')}</div>
          <div class="sm:col-span-2"><label class="${lblCls}">Texte de présentation</label><textarea id="br-landing-subheadline" rows="2" class="${inputCls}" oninput="brandPreview()">${esc(ld.subheadline || '')}</textarea></div>
          ${F('br-social-facebook', 'Facebook', so.facebook, 'placeholder="https://facebook.com/…"')}
          ${F('br-social-instagram', 'Instagram', so.instagram)}
          ${F('br-social-youtube', 'YouTube', so.youtube)}
          ${F('br-social-telegram', 'Telegram', so.telegram)}
          ${F('br-social-whatsapp', 'WhatsApp (numéro ou lien)', so.whatsapp)}
          <div class="sm:col-span-2 flex flex-wrap gap-4 text-sm pt-1">
            ${[['show_stats', 'Chiffres clés'], ['show_features', 'Carrousel fonctionnalités'], ['show_registration', "Bouton d'inscription"], ['show_qr', 'QR code inscription']].map(([k, l]) => `<label class="inline-flex items-center gap-2"><input type="checkbox" id="br-landing-${k}" ${ld[k] !== false ? 'checked' : ''}> ${l}</label>`).join('')}
          </div>
        </div>
      </section>
      <div class="flex flex-wrap justify-end gap-2">
        <button type="button" onclick="render()" class="${btnSecondary}">Annuler</button>
        <button type="submit" id="brand-save" class="${btnPrimary}"><i class="fas fa-save mr-1"></i> Enregistrer l'identité</button>
      </div>
    </form>
    <aside class="lg:sticky lg:top-20 space-y-3">
      <div class="bg-white rounded-xl shadow p-3">
        <p class="text-xs font-bold text-slate-500 uppercase mb-2">Aperçu en direct</p>
        <div id="brand-preview" class="rounded-xl overflow-hidden text-white"></div>
      </div>
      <div class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800"><i class="fas fa-lightbulb mr-1"></i>Après enregistrement, l'application se recharge pour appliquer le nouveau thème partout (menu, accueil, PDF, filigranes, PWA).</div>
    </aside>
  </div>`;
  brandLevelsRender();
  brandPreview();
}
// ---- F62 : éditeur de structure pédagogique (cycles / niveaux) ----
let _brandScheme = null;
function brandLevelsPayload() {
  if (!_brandScheme) return undefined;
  const presetSel = document.getElementById('br-levels-preset')?.value;
  const base = _brandDraft?.presets?.[presetSel];
  if (base && JSON.stringify({ c: base.cycles, l: base.levels }) === JSON.stringify({ c: _brandScheme.cycles, l: _brandScheme.levels })) return { preset: presetSel };
  return { preset: 'custom', cycles: _brandScheme.cycles, levels: _brandScheme.levels };
}
function brandLoadPreset(k) {
  const p = _brandDraft?.presets?.[k];
  if (!p) { _brandScheme.preset = 'custom'; brandLevelsRender(); return; }
  _brandScheme = { preset: k, cycles: JSON.parse(JSON.stringify(p.cycles)), levels: JSON.parse(JSON.stringify(p.levels)) };
  brandLevelsRender();
}
function brandSchemeTouched() { const sel = document.getElementById('br-levels-preset'); if (sel && sel.value !== 'custom') { const p = _brandDraft?.presets?.[sel.value]; if (p && JSON.stringify({ c: p.cycles, l: p.levels }) !== JSON.stringify({ c: _brandScheme.cycles, l: _brandScheme.levels })) sel.value = 'custom'; } }
function brandAddCycle() { const n = _brandScheme.cycles.length + 1; _brandScheme.cycles.push({ key: `cycle${n}`, label: `Cycle ${n}`, label_ar: '' }); brandLevelsRender(); brandSchemeTouched(); }
function brandAddLevel(cycle) { const c = cycle || _brandScheme.cycles[0]?.key; if (!c) return toast('Ajoutez d\'abord un cycle', 'warning'); const n = _brandScheme.levels.length + 1; _brandScheme.levels.push({ code: `N${n}`, label: `Niveau ${n}`, label_ar: '', cycle: c }); brandLevelsRender(); brandSchemeTouched(); }
function brandCycleSet(i, k, v) { const c = _brandScheme.cycles[i]; if (!c) return; if (k === 'key') { const nk = v.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24); _brandScheme.levels.forEach(l => { if (l.cycle === c.key) l.cycle = nk; }); c.key = nk; } else c[k] = v; brandSchemeTouched(); if (k === 'key') brandLevelsRender(); }
function brandLevelSet(i, k, v) { const l = _brandScheme.levels[i]; if (!l) return; l[k] = k === 'code' ? v.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12) : v; brandSchemeTouched(); if (k === 'cycle') brandLevelsRender(); }
function brandCycleDel(i) { const c = _brandScheme.cycles[i]; if (!c) return; if (_brandScheme.levels.some(l => l.cycle === c.key)) return toast('Supprimez ou déplacez d\'abord les niveaux de ce cycle', 'warning'); _brandScheme.cycles.splice(i, 1); brandLevelsRender(); brandSchemeTouched(); }
function brandLevelDel(i) { _brandScheme.levels.splice(i, 1); brandLevelsRender(); brandSchemeTouched(); }
function brandLevelMove(i, d) { const j = i + d; if (j < 0 || j >= _brandScheme.levels.length) return; const a = _brandScheme.levels; [a[i], a[j]] = [a[j], a[i]]; brandLevelsRender(); brandSchemeTouched(); }
function brandLevelsCount() { return `${_brandScheme.cycles.length} cycle(s) · ${_brandScheme.levels.length} niveau(x)`; }
function brandLevelsRender() {
  const el = document.getElementById('br-levels-editor'); if (!el || !_brandScheme) return;
  const cnt = document.getElementById('br-levels-count'); if (cnt) cnt.textContent = brandLevelsCount();
  const inp = 'border rounded px-2 py-1 text-sm w-full';
  el.innerHTML = _brandScheme.cycles.map((c, ci) => `
    <div class="border border-slate-200 rounded-xl mb-3 overflow-hidden">
      <div class="bg-slate-50 px-3 py-2 flex flex-wrap items-center gap-2">
        <i class="fas fa-folder text-slate-400"></i>
        <input value="${esc(c.label)}" class="${inp} max-w-[220px] font-semibold" placeholder="Libellé du cycle" oninput="brandCycleSet(${ci},'label',this.value)">
        <input value="${esc(c.label_ar || '')}" dir="rtl" class="${inp} max-w-[200px]" placeholder="بالعربية" oninput="brandCycleSet(${ci},'label_ar',this.value)">
        <input value="${esc(c.key)}" class="${inp} max-w-[120px] font-mono text-xs" title="Clé technique" onchange="brandCycleSet(${ci},'key',this.value)">
        <span class="ml-auto flex gap-1"><button type="button" onclick="brandAddLevel('${esc(c.key)}')" class="icon-btn text-blue-600" title="Ajouter un niveau"><i class="fas fa-plus"></i></button><button type="button" onclick="brandCycleDel(${ci})" class="icon-btn text-slate-400 hover:text-red-600" title="Supprimer le cycle"><i class="fas fa-trash-can"></i></button></span>
      </div>
      <div class="divide-y">
        ${_brandScheme.levels.map((l, li) => ({ l, li })).filter(x => x.l.cycle === c.key).map(({ l, li }) => `
        <div class="px-3 py-1.5 grid grid-cols-[80px_1fr_1fr_auto] gap-2 items-center">
          <input value="${esc(l.code)}" class="${inp} font-mono text-xs" placeholder="CODE" onchange="brandLevelSet(${li},'code',this.value)">
          <input value="${esc(l.label)}" class="${inp}" placeholder="Libellé (FR)" oninput="brandLevelSet(${li},'label',this.value)">
          <input value="${esc(l.label_ar || '')}" dir="rtl" class="${inp}" placeholder="بالعربية" oninput="brandLevelSet(${li},'label_ar',this.value)">
          <span class="flex gap-0.5"><button type="button" onclick="brandLevelMove(${li},-1)" class="icon-btn text-slate-400" title="Monter"><i class="fas fa-chevron-up"></i></button><button type="button" onclick="brandLevelMove(${li},1)" class="icon-btn text-slate-400" title="Descendre"><i class="fas fa-chevron-down"></i></button>
          <select class="border rounded text-xs px-1" title="Cycle" onchange="brandLevelSet(${li},'cycle',this.value)">${_brandScheme.cycles.map(cc => `<option value="${esc(cc.key)}" ${cc.key === l.cycle ? 'selected' : ''}>${esc(cc.label)}</option>`).join('')}</select>
          <button type="button" onclick="brandLevelDel(${li})" class="icon-btn text-slate-400 hover:text-red-600" title="Supprimer"><i class="fas fa-xmark"></i></button></span>
        </div>`).join('') || '<p class="px-3 py-2 text-xs text-slate-400">Aucun niveau dans ce cycle.</p>'}
      </div>
    </div>`).join('') || '<p class="text-sm text-slate-400">Aucun cycle. Choisissez un modèle ou ajoutez un cycle.</p>';
}
// F67 : sélection d'une palette nommée — met à jour les 3 couleurs libres pour la prévisualisation
function brandPickPalette(k) {
  const inp = document.getElementById('br-color_palette'); if (inp) inp.value = k || '';
  document.querySelectorAll('#br-palettes .pal-card').forEach(x => x.classList.toggle('pal-on', (x.dataset.pal || '') === (k || '')));
  const hint = document.getElementById('br-palette-hint');
  if (k && typeof paletteGet === 'function') {
    const p = paletteGet(k);
    if (p) {
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; const hex = document.getElementById(id + '-hex'); if (hex) hex.value = v; };
      set('br-color_primary', p.primary); set('br-color_accent', p.accent); set('br-color_dark', p.dark);
    }
    if (hint) hint.innerHTML = `<i class="fas fa-circle-check text-teal-600 mr-1"></i>Palette active : <b>${esc(p ? p.ar + ' · ' + p.fr : k)}</b> — les couleurs libres sont alignées dessus.`;
  } else if (hint) hint.innerHTML = '<i class="fas fa-circle-info mr-1"></i>Sans palette : les trois couleurs libres ci-dessous sont utilisées.';
  brandPreview();
}
function brandCollect() {
  const v = id => document.getElementById(id)?.value?.trim() ?? '';
  const d = { name: v('br-name'), name_ar: v('br-name_ar'), short_name: v('br-short_name'), type: v('br-type'), tagline: v('br-tagline'), tagline_ar: v('br-tagline_ar'), logo_url: v('br-logo_url'),
    icon_192_url: v('br-icon_192_url'), icon_512_url: v('br-icon_512_url'), icon_maskable_url: v('br-icon_maskable_url'), apple_touch_url: v('br-icon_apple_touch_url'),
    icon_rafiq_192_url: v('br-icon_rafiq_192_url'), icon_rafiq_512_url: v('br-icon_rafiq_512_url'), icon_rafiq_maskable_url: v('br-icon_rafiq_maskable_url'),
    address: v('br-address'), address_ar: v('br-address_ar'), phone: v('br-phone'), email: v('br-email'), website: v('br-website'), director: v('br-director'), director_title: v('br-director_title'), legal_id: v('br-legal_id'), doc_prefix: v('br-doc_prefix'), legal_text: v('br-legal_text'),
    color_primary: v('br-color_primary'), color_accent: v('br-color_accent'), color_dark: v('br-color_dark'), color_palette: v('br-color_palette'), currency: v('br-currency'), currency_ar: v('br-currency_ar'), registration_fee: Number(v('br-registration_fee') || 0), country: v('br-country').toUpperCase(),
    social: { facebook: v('br-social-facebook'), instagram: v('br-social-instagram'), youtube: v('br-social-youtube'), telegram: v('br-social-telegram'), whatsapp: v('br-social-whatsapp') },
    levels: brandLevelsPayload(),
    modules: Object.fromEntries([...document.querySelectorAll('.br-module')].map(c => [c.dataset.key, c.checked])),
    landing: { headline: v('br-landing-headline'), subheadline: v('br-landing-subheadline'), show_stats: !!document.getElementById('br-landing-show_stats')?.checked, show_features: !!document.getElementById('br-landing-show_features')?.checked, show_registration: !!document.getElementById('br-landing-show_registration')?.checked, show_qr: !!document.getElementById('br-landing-show_qr')?.checked } };
  return d;
}

// F71 : changement d'édition de l'établissement (confirmation explicite — c'est structurant).
function brandPickEdition(code) {
  const cur = (BRAND.edition || {}).code;
  if (!code || code === cur) return;
  const all = BRAND.editions || [];
  const target = all.find(e => e.code === code) || { code, label: code, hint: '' };
  const warn = code === 'demo'
    ? `<p class="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3" dir="ltr"><i class="fas fa-triangle-exclamation mr-1"></i>Toute écriture sera refusée par le serveur pour tous les utilisateurs. Revenir en « Complète » reste possible.</p>`
    : code === 'test'
      ? `<p class="text-xs text-violet-800 bg-violet-50 border border-violet-200 rounded-lg px-3 py-2 mt-3"><i class="fas fa-circle-info mr-1"></i>Écriture libre : utilisez cette édition pour les essais et la recette.</p>`
      : `<p class="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mt-3"><i class="fas fa-circle-info mr-1"></i>Production : tous les modules, données réelles.</p>`;
  openModal(`<i class="fas fa-layer-group text-blue-600 mr-2"></i>Passer en édition « ${esc(target.label)} »`, `
    <p class="text-sm text-slate-600">Cette édition s'appliquera immédiatement à <b>tous les utilisateurs</b> de l'établissement.</p>
    <p class="text-xs text-slate-500 mt-2">${esc(target.hint || '')}</p>
    ${warn}
    <div class="flex justify-end gap-2 mt-4">
      <button onclick="closeModal()" class="${btnSecondary}">Annuler</button>
      <button onclick="brandApplyEdition('${esc(code)}')" id="br-edition-ok" class="${btnPrimary}"><i class="fas fa-check mr-1"></i> Confirmer</button>
    </div>`);
}

async function brandApplyEdition(code) {
  const btn = document.getElementById('br-edition-ok'); setBusy(btn, true);
  try {
    await api.put('/admin/edition', { edition_code: code });
    toast('Édition mise à jour — rechargement…');
    setTimeout(() => location.reload(), 700);
  } catch (e) {
    setBusy(btn, false);
    toast(e.response?.data?.error || "Changement d'édition impossible", 'error');
  }
}

function brandPreview() {
  const el = document.getElementById('brand-preview'); if (!el) return;
  const d = brandCollect();
  const w = (d.name || 'Nom').split(/\s+/); const last = w.length > 1 ? w.pop() : '';
  el.innerHTML = `<div style="background:linear-gradient(135deg,${d.color_dark},${d.color_primary});padding:18px 14px">
    <div class="flex items-center gap-3"><img src="${esc(d.logo_url)}" class="w-12 h-12 object-contain" alt=""><div><div class="font-bold leading-tight">${esc(w.join(' '))} <span style="color:${d.color_accent}">${esc(last)}</span></div><div class="text-[10px] uppercase tracking-widest opacity-70">${esc(d.tagline || '')}</div></div></div>
    <div class="mt-4 text-center"><div class="text-lg font-black">${esc((d.name || '').toUpperCase())}</div><div class="text-xs opacity-80">${esc(d.landing.headline || d.tagline || '')}</div>
    <button type="button" class="mt-3 px-3 py-1.5 rounded-lg text-xs font-bold" style="background:${d.color_accent};color:${d.color_dark}">Inscrire un élève</button></div>
    <div class="mt-4 text-[10px] opacity-70 text-center">${esc([d.address, d.phone].filter(Boolean).join(' • '))}</div></div>
    <div class="bg-white text-slate-700 p-3 text-xs border-t"><div class="flex items-center justify-between"><span class="font-semibold">Frais</span><span class="font-bold" style="color:${d.color_primary}">70 ${esc(d.currency || 'DT')}</span></div><div class="mt-1 text-[10px] text-slate-400">© ${new Date().getFullYear()} ${esc(d.name)} — Document authentifié</div></div>`;
}
// ---- Icônes PWA générées depuis le logo (192 / 512 / maskable 512 / apple-touch 180) ----
// Sans cela, le logo téléversé n'atteignait jamais l'écran d'accueil : le manifest servait
// soit le logo brut (mauvaise taille), soit les icônes Rahma par défaut.
function _brandLoadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image illisible'));
    img.src = url;
  });
}
function _brandCanvasIcon(img, size, padRatio, bg) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, size, size); }
  const pad = Math.round(size * padRatio);
  const box = size - pad * 2;
  const r = Math.min(box / img.width, box / img.height);
  const w = Math.max(1, Math.round(img.width * r)), h = Math.max(1, Math.round(img.height * r));
  g.drawImage(img, Math.round((size - w) / 2), Math.round((size - h) / 2), w, h);
  return c;
}
function _brandCanvasToFile(canvas, name) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error('Export PNG impossible'));
      resolve(new File([blob], name, { type: 'image/png' }));
    }, 'image/png');
  });
}
// F70 : icône de l'application séparée « رفيق المعلم » = logo de l'établissement
// sur le fond turquoise de Rafiq (#07231f → #0f766e) avec une carte blanche arrondie,
// pour que l'icône Rafiq se distingue immédiatement de l'icône de l'établissement.
function _brandCanvasRafiqIcon(img, size, padRatio) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const grad = g.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#07231f'); grad.addColorStop(1, '#0f766e');
  g.fillStyle = grad; g.fillRect(0, 0, size, size);
  // carte blanche (zone de sécurité du logo)
  const pad = Math.round(size * padRatio);
  const box = size - pad * 2;
  const r = Math.round(box * 0.22);
  g.fillStyle = 'rgba(255,255,255,0.94)';
  g.beginPath();
  if (g.roundRect) { g.roundRect(pad, pad, box, box, r); } else { g.rect(pad, pad, box, box); }
  g.fill();
  // logo centré dans la carte
  const inner = Math.round(box * 0.82);
  const s = Math.min(inner / img.width, inner / img.height);
  const w = Math.max(1, Math.round(img.width * s)), h = Math.max(1, Math.round(img.height * s));
  g.drawImage(img, Math.round((size - w) / 2), Math.round((size - h) / 2), w, h);
  return c;
}
// Génère + téléverse les 4 variantes établissement + 3 variantes Rafiq (échec partiel toléré → logo brut en secours)
async function brandBuildIcons(logoUrl, bg) {
  const out = { icon_192_url: '', icon_512_url: '', icon_maskable_url: '', apple_touch_url: '', icon_rafiq_192_url: '', icon_rafiq_512_url: '', icon_rafiq_maskable_url: '' };
  let img;
  try { img = await _brandLoadImage(logoUrl); } catch { return out; }
  const bgColor = bg || '#ffffff';
  // key, taille, marge, fond, variante Rafiq
  const jobs = [
    ['icon_192_url', 192, 0.06, '', false],            // transparence conservée
    ['icon_512_url', 512, 0.06, '', false],
    ['icon_maskable_url', 512, 0.20, bgColor, false],  // zone de sécurité 80 % + fond opaque
    ['apple_touch_url', 180, 0.10, bgColor, false],    // iOS : fond opaque obligatoire
    // F70 : l'application séparée « رفيق المعلم » a ses propres icônes (logo + fond turquoise)
    ['icon_rafiq_192_url', 192, 0.20, '', true],
    ['icon_rafiq_512_url', 512, 0.20, '', true],
    ['icon_rafiq_maskable_url', 512, 0.26, '', true]   // zone de sécurité plus large (maskable)
  ];
  for (const [key, size, pad, fill, isRafiq] of jobs) {
    try {
      const canvas = isRafiq ? _brandCanvasRafiqIcon(img, size, pad) : _brandCanvasIcon(img, size, pad, fill);
      const file = await _brandCanvasToFile(canvas, `pwa-${key.replace('_url', '')}-${Date.now()}.png`);
      const up = await uploadFile('branding', file, { raw: true, silent: true });
      if (up && up.url) out[key] = up.url;
    } catch { /* variante ignorée */ }
  }
  return out;
}
async function brandUploadLogo(file) {
  if (!file) return;
  const st = document.getElementById('brand-logo-status');
  if (file.size > 2 * 1024 * 1024) return toast('Logo trop volumineux (max 2 Mo)', 'error');
  try {
    st.textContent = 'Envoi du logo…';
    const up = await uploadFile('branding', file, { raw: true, silent: true });
    document.getElementById('br-logo_url').value = up.url;
    document.getElementById('brand-logo-preview').src = up.url;
    brandPreview();
    st.textContent = 'Génération des icônes PWA…';
    const bg = (document.getElementById('br-color_dark') || {}).value || '#ffffff';
    const icons = await brandBuildIcons(up.url, bg);
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || '' };
    set('br-icon_192_url', icons.icon_192_url); set('br-icon_512_url', icons.icon_512_url);
    set('br-icon_maskable_url', icons.icon_maskable_url); set('br-icon_apple_touch_url', icons.apple_touch_url);
    set('br-icon_rafiq_192_url', icons.icon_rafiq_192_url); set('br-icon_rafiq_512_url', icons.icon_rafiq_512_url);
    set('br-icon_rafiq_maskable_url', icons.icon_rafiq_maskable_url);
    const made = ['icon_192_url', 'icon_512_url', 'icon_maskable_url', 'apple_touch_url'].filter(k => icons[k]).length;
    const rafiqMade = ['icon_rafiq_192_url', 'icon_rafiq_512_url', 'icon_rafiq_maskable_url'].filter(k => icons[k]).length;
    st.textContent = made === 4
      ? `Logo + 4 icônes prêtes${rafiqMade ? ` + ${rafiqMade}/3 icônes Rafiq` : ''} — enregistrez pour activer les applications`
      : `Logo envoyé · ${made}/4 icônes générées (le logo servira d'icône par défaut)`;
  } catch (e) { st.textContent = ''; toast(friendlyError(e), 'error'); }
}
// Correctif F70 : recalcule les 7 icônes depuis le logo DÉJÀ en place, sans re-téléverser.
// Utile pour les établissements dont le logo a été mis en ligne avant l'existence des icônes Rafiq :
// ils obtiennent ainsi les icônes de رفيق المعلم sans avoir à recharger leur fichier.
async function brandRegenerateIcons() {
  const btn = document.getElementById('brand-regen-icons');
  const st = document.getElementById('brand-logo-status');
  const logo = (document.getElementById('br-logo_url') || {}).value;
  if (!logo) return toast('Aucun logo à convertir', 'error');
  const bg = (document.getElementById('br-color_dark') || {}).value || '#ffffff';
  setBusy(btn, true);
  if (st) st.textContent = 'Calcul des icônes…';
  try {
    const icons = await brandBuildIcons(logo, bg);
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || '' };
    set('br-icon_192_url', icons.icon_192_url); set('br-icon_512_url', icons.icon_512_url);
    set('br-icon_maskable_url', icons.icon_maskable_url); set('br-icon_apple_touch_url', icons.apple_touch_url);
    set('br-icon_rafiq_192_url', icons.icon_rafiq_192_url); set('br-icon_rafiq_512_url', icons.icon_rafiq_512_url);
    set('br-icon_rafiq_maskable_url', icons.icon_rafiq_maskable_url);
    const made = ['icon_192_url', 'icon_512_url', 'icon_maskable_url', 'apple_touch_url'].filter(k => icons[k]).length;
    const rafiqMade = ['icon_rafiq_192_url', 'icon_rafiq_512_url', 'icon_rafiq_maskable_url'].filter(k => icons[k]).length;
    if (st) st.textContent = `${made}/4 icônes établissement · ${rafiqMade}/3 icônes Rafiq — enregistrez pour appliquer`;
    if (made < 4 || rafiqMade < 3) toast('Génération partielle : vérifiez que le logo est accessible (PNG ou JPG, ≥ 512 px)', 'warning');
    else toast('Icônes régénérées — cliquez sur « Enregistrer » pour les activer');
  } catch (e) { if (st) st.textContent = ''; toast(friendlyError(e), 'error'); }
  finally { setBusy(btn, false); }
}
function brandResetLogo() {
  const d = _brandDraft?.defaults?.logo_url || '/static/logo-rahma.png';
  document.getElementById('br-logo_url').value = d;
  document.getElementById('brand-logo-preview').src = d;
  // Retour aux icônes Rahma par défaut
  for (const id of ['br-icon_192_url', 'br-icon_512_url', 'br-icon_maskable_url', 'br-icon_apple_touch_url', 'br-icon_rafiq_192_url', 'br-icon_rafiq_512_url', 'br-icon_rafiq_maskable_url']) { const el = document.getElementById(id); if (el) el.value = ''; }
  brandPreview();
}
async function saveBrand(e) {
  e.preventDefault();
  const btn = document.getElementById('brand-save'); setBusy(btn, true);
  try {
    const d = brandCollect();
    if (!d.name) throw new Error("Le nom de l'établissement est obligatoire");
    await api.put('/admin/brand', d);
    toast("Identité de l'établissement enregistrée — rechargement…");
    setTimeout(() => location.reload(), 900);
  } catch (err) { setBusy(btn, false); toast(err.response?.data?.error || err.message || 'Erreur', 'error'); }
}

// ---- Mon compte (admin : modifier email / mot de passe) ----
async function renderMyAccountTab(el) {
  const u = App.user || {};
  el.innerHTML = `
  <div class="bg-white rounded-xl shadow p-5 max-w-xl">
    <h3 class="font-bold text-gray-700 mb-1"><i class="fas fa-user-shield text-blue-600 mr-2"></i>Mon compte administrateur</h3>
    <p class="text-xs text-gray-500 mb-4">Modifiez votre email de connexion et/ou votre mot de passe. Le mot de passe actuel est requis pour toute modification.</p>
    ${u.has_google ? `<div class="flex items-center gap-3 bg-gray-50 border rounded-lg p-3 mb-4 text-sm">${u.avatar_url ? `<img src="${esc(u.avatar_url)}" class="w-9 h-9 rounded-full" referrerpolicy="no-referrer" alt="">` : '<i class="fab fa-google text-lg"></i>'}<div><b>Compte lié à Google</b><div class="text-xs text-gray-500">Vous pouvez vous connecter avec Google ou avec votre mot de passe.${u.auth_provider === 'google' ? ' Compte créé via Google : définissez un mot de passe ci-dessous si vous souhaitez aussi vous connecter sans Google.' : ''}</div></div></div>` : ''}
    <form onsubmit="saveMyAccount(event)">
      <label class="${lblCls}">Nom</label>
      <input id="acc-name" value="${esc(u.name||'')}" class="${inputCls} mb-3">
      <label class="${lblCls}">Email de connexion</label>
      <input id="acc-email" type="email" value="${esc(u.email||'')}" class="${inputCls} mb-3">
      <label class="${lblCls}">Téléphone</label>
      <input id="acc-phone" value="${esc(u.phone||'')}" class="${inputCls} mb-4" placeholder="+216 ...">
      <div class="border-t pt-4 mb-4">
        <label class="${lblCls}">Nouveau mot de passe <span class="text-gray-400 font-normal">(laisser vide pour ne pas changer)</span></label>
        <input id="acc-newpass" type="password" class="${inputCls} mb-3" autocomplete="new-password" minlength="8" placeholder="Minimum 8 caractères">
        <label class="${lblCls}">Confirmer le nouveau mot de passe</label>
        <input id="acc-newpass2" type="password" class="${inputCls}" autocomplete="new-password">
      </div>
      <div class="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
        <label class="${lblCls} text-amber-800"><i class="fas fa-lock mr-1"></i>Mot de passe actuel (obligatoire)</label>
        <input id="acc-curpass" type="password" required class="${inputCls}" autocomplete="current-password">
      </div>
      <div id="acc-error" class="text-red-600 text-sm mb-3 hidden"></div>
      <button type="submit" class="${btnPrimary}"><i class="fas fa-save mr-1"></i> Mettre à jour mon compte</button>
    </form>
  </div>
  <div id="acc-sessions" class="mt-4"></div>`;
  renderActiveSessions();
}

// L2 : « Sessions actives » — chaque appareil connecté peut être déconnecté à distance.
// L4 : conteneur paramétrable (onglet Paramètres → « acc-sessions », page Mon compte → « ac-sessions »).
async function renderActiveSessions(containerId = 'acc-sessions') {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = `<div class="bg-white rounded-xl shadow p-5 max-w-xl text-sm text-slate-400"><i class="fas fa-spinner fa-spin mr-2"></i>Chargement des sessions…</div>`;
  let data;
  try { data = (await api.get('/auth/sessions')).data; }
  catch { el.innerHTML = ''; return; }
  if (!data.supported) { el.innerHTML = `<div class="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-sm"><i class="fas fa-triangle-exclamation mr-1"></i>Suivi des sessions non installé : appliquez <code>migrations/0021_sessions.sql</code> sur la base de l'établissement.</div>`; return; }
  const items = data.items || [];
  const when = (d) => d ? fmtDT(d) : '—';
  el.innerHTML = `
  <div class="bg-white rounded-xl shadow p-5 max-w-xl">
    <h3 class="font-bold text-gray-700 mb-1"><i class="fas fa-shield-halved text-emerald-600 mr-2"></i>Sessions actives</h3>
    <p class="text-xs text-gray-500 mb-4">Appareils actuellement connectés à votre compte. Une déconnexion à distance est immédiate — utile en cas de perte ou de vol d'un appareil.</p>
    ${items.length ? `<div class="divide-y">${items.map(s => `
      <div class="flex items-center gap-3 py-3">
        <span class="w-9 h-9 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center"><i class="fas ${/iOS|Android/.test(s.device_label) ? 'fa-mobile-screen' : 'fa-desktop'}"></i></span>
        <div class="min-w-0 flex-1">
          <b class="block truncate text-slate-800">${esc(s.device_label)} ${s.current ? '<span class="badge badge-green ml-1">Cet appareil</span>' : ''}</b>
          <span class="text-xs text-slate-500">Dernière activité : ${esc(when(s.last_seen))}</span>
        </div>
        ${s.current ? '' : `<button onclick="revokeMySession('${esc(s.id)}','${esc(containerId)}')" class="text-xs font-semibold text-red-600 hover:underline"><i class="fas fa-right-from-bracket mr-1"></i>Déconnecter</button>`}
      </div>`).join('')}</div>` : '<p class="text-sm text-gray-400">Aucune session enregistrée.</p>'}
    <div class="border-t pt-4 mt-2 flex flex-wrap gap-2">
      <button onclick="logoutAllDevices()" class="${btnSecondary} text-red-600"><i class="fas fa-power-off mr-1"></i> Déconnecter tous les appareils</button>
    </div>
  </div>`;
}

async function revokeMySession(id, containerId) {
  try { await api.delete('/auth/sessions/' + encodeURIComponent(id)); toast('Appareil déconnecté'); renderActiveSessions(containerId || 'acc-sessions'); }
  catch (e) { toast(e.response?.data?.error || 'Erreur', 'error'); }
}

async function logoutAllDevices() {
  try { await api.post('/auth/logout-all'); toast('Tous les appareils ont été déconnectés'); }
  catch (e) { toast(e.response?.data?.error || 'Erreur', 'error'); return; }
  App.user = null; App.cache = {};
  location.reload();
}

async function saveMyAccount(e) {
  e.preventDefault();
  const errEl = document.getElementById('acc-error');
  errEl.classList.add('hidden');
  const np = document.getElementById('acc-newpass').value;
  const np2 = document.getElementById('acc-newpass2').value;
  if (np && np !== np2) { errEl.textContent = 'Les nouveaux mots de passe ne correspondent pas'; errEl.classList.remove('hidden'); return; }
  const payload = {
    name: formVal('acc-name'), email: formVal('acc-email'), phone: formVal('acc-phone'),
    current_password: document.getElementById('acc-curpass').value
  };
  if (np) payload.new_password = np;
  try {
    const r = await api.patch('/auth/me', payload);
    App.user = { ...App.user, ...r.data.user };
    toast('Compte mis à jour avec succès');
    document.getElementById('acc-curpass').value = '';
    document.getElementById('acc-newpass').value = '';
    document.getElementById('acc-newpass2').value = '';
    render();
  } catch (err) {
    errEl.textContent = err.response?.data?.error || 'Erreur lors de la mise à jour';
    errEl.classList.remove('hidden');
  }
}

// ---- Paramètres notifications ----
async function renderNotifsTab(el) {
  const prefs = (await db.list('settings', 'select=*&key=eq.notifications'))[0]?.value || {};
  const row = (key, label, emailOff) => `
    <div class="flex items-center justify-between border-b py-3">
      <span class="text-sm font-medium">${label}</span>
      <div class="flex gap-4 text-sm">
        <label class="flex items-center gap-1"><input type="checkbox" id="nf-email_${key}" ${emailOff ? (prefs['email_'+key]===true?'checked':'') : (prefs['email_'+key]!==false?'checked':'')}> <i class="fas fa-envelope text-blue-500"></i> Email</label>
        <label class="flex items-center gap-1"><input type="checkbox" id="nf-sms_${key}" ${prefs['sms_'+key]===true?'checked':''}> <i class="fas fa-comment-sms text-green-500"></i> SMS</label>
        <label class="flex items-center gap-1"><input type="checkbox" id="nf-telegram_${key}" ${prefs['telegram_'+key]!==false?'checked':''}> <i class="fab fa-telegram text-sky-500"></i> Telegram</label>
        <label class="flex items-center gap-1"><input type="checkbox" id="nf-whatsapp_${key}" ${prefs['whatsapp_'+key]===true?'checked':''}> <i class="fab fa-whatsapp text-green-600"></i> WhatsApp</label>
      </div>
    </div>`;
  let tg = { configured: false, linked: 0, bot: null };
  try { tg = (await api.get('/telegram/status')).data; } catch {}
  // F83 : état WhatsApp. Aucun secret n'est renvoyé — seulement des indicateurs.
  let wa = { configured: false, own: false, display_phone: null, phone_number_id: null, verify_token_set: false, app_secret_set: false, signature_verified: false, linked: 0 };
  try { wa = (await api.get('/whatsapp/status')).data; } catch {}
  // F83-bis : modèles approuvés. Les noms ne sont pas des secrets ; ils sont nécessaires
  // pour afficher « configuré / non configuré » par type de notification.
  try {
    const wt = (await api.get('/whatsapp/templates')).data;
    wa.templates = wt.templates || {};
    wa.templates_configured_count = wt.configured_count || 0;
  } catch { wa.templates = {}; wa.templates_configured_count = 0; }
  let chan = {};
  try { chan = (await db.list('settings', 'select=*&key=eq.telegram_channel'))[0]?.value || {}; } catch {}
  el.innerHTML = `
  <div class="bg-white rounded-xl shadow p-5 max-w-xl">
    <h3 class="font-bold text-gray-700 mb-2">Notifications automatiques aux tuteurs</h3>
    <p class="text-xs text-gray-400 mb-4">Email : clé API Resend (configurée ✅). Telegram : gratuit et illimité — les parents se lient au bot avec leur numéro. SMS : nécessite Twilio (payant, optionnel).</p>
    ${row('absence', 'Absence / Retard')}
    ${row('frais', 'Frais impayés (relance)')}
    ${row('note', 'Nouvelle note')}
    <p class="text-xs text-gray-500 mt-4 mb-1 font-semibold uppercase tracking-wide">Informations ciblées (parents) — dans l'application : élèves, parents et enseignants sont toujours informés</p>
    ${row('cours', 'Nouveau cours / cours interactif', true)}
    ${row('evenement', 'Nouvel événement (réunion, activité...)', true)}
    ${row('examen', 'Examen programmé / date modifiée', true)}
    <button onclick="saveNotifSettings()" class="${btnPrimary} mt-4"><i class="fas fa-save mr-1"></i> Enregistrer</button>
  </div>
  <div class="bg-white rounded-xl shadow p-5 max-w-xl mt-4">
    <h3 class="font-bold text-gray-700 mb-2"><i class="fab fa-telegram text-sky-500 mr-2"></i>Telegram — notifications gratuites</h3>
    ${tg.configured ? `
      <div class="flex items-center gap-2 mb-3 flex-wrap">
        <span class="px-2 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700"><i class="fas fa-circle-check mr-1"></i>Bot actif${tg.bot ? ' : @'+esc(tg.bot) : ''}</span>
        <span class="px-2 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700"><i class="fas fa-users mr-1"></i>${tg.linked} parent(s) lié(s)</span>
        ${tg.own
          ? '<span class="px-2 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">propre à l&rsquo;établissement</span>'
          : '<span class="px-2 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800"><i class="fas fa-share-nodes mr-1"></i>bot partagé (variable d&rsquo;environnement)</span>'}
      </div>
      ${tg.own ? '' : '<p class="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded p-2 mb-3"><i class="fas fa-triangle-exclamation mr-1"></i><b>Ce bot est commun à toute la plateforme.</b> Les parents de cet établissement sont liés au même bot que ceux des autres écoles. Saisissez ci-dessous le jeton d&rsquo;un bot dédié pour les isoler.</p>'}
      <ol class="text-xs text-gray-500 list-decimal ml-4 space-y-1 mb-3">
        <li>Partagez ce lien aux parents : <a href="https://t.me/${esc(tg.bot||'')}" target="_blank" class="text-blue-600 font-semibold">t.me/${esc(tg.bot||'')}</a></li>
        <li>Le parent appuie sur <b>Démarrer</b> puis envoie son <b>numéro de téléphone</b> (celui enregistré à l'école)</li>
        <li>C'est tout ! Il reçoit ensuite absences, notes et rappels de frais gratuitement</li>
      </ol>
      <button onclick="setupTelegramWebhook()" class="${btnSecondary} text-xs"><i class="fas fa-rotate mr-1"></i> Reconfigurer le webhook</button>
    ` : `
      <p class="text-xs text-gray-500 mb-3">Aucun bot Telegram pour cet établissement. La création est <b>gratuite</b> et prend deux minutes.</p>
      <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3 text-xs text-blue-900 space-y-1">
        <p class="font-bold"><i class="fas fa-list-ol mr-1"></i>Créer le bot de l&rsquo;établissement (une seule fois)</p>
        <p><b>1.</b> Dans Telegram, ouvrez <b>@BotFather</b> (compte officiel, coche bleue) et envoyez <code>/newbot</code>.</p>
        <p><b>2.</b> Choisissez un <b>nom affiché</b> (ex. « Rahma Academy ») puis un <b>identifiant</b> unique finissant par <code>bot</code> (ex. <code>RahmaAcademyTN_bot</code>).</p>
        <p><b>3.</b> BotFather répond avec un <b>jeton</b> de la forme <code>123456789:AAE…</code>. C&rsquo;est ce jeton, et lui seul, qu&rsquo;il faut saisir ci-dessous.</p>
        <p><b>4.</b> Laissez le bot en mode <i>privacy</i> par défaut : il n&rsquo;a besoin que de recevoir le numéro de téléphone des parents.</p>
      </div>
      <button onclick="setupTelegramWebhook()" class="${btnSecondary} text-xs"><i class="fas fa-plug mr-1"></i> Tester la configuration</button>
    `}
    <details class="mt-3">
      <summary class="cursor-pointer text-sm font-semibold text-blue-700"><i class="fas fa-gear mr-1"></i>${tg.own ? 'Modifier le jeton du bot' : 'Saisir le jeton du bot'}</summary>
      <div class="mt-3">
        <label class="${lblCls}">Jeton du bot <span class="text-gray-400 font-normal">(fourni par @BotFather)</span></label>
        <input id="tg-bot-token" type="password" autocomplete="off" class="${inputCls} mb-3" placeholder="123456789:AAE…">
        <div class="flex gap-2 flex-wrap">
          <button data-act="saveTelegramBot" class="${btnPrimary}" id="tg-bot-save"><i class="fas fa-circle-check mr-1"></i> Vérifier &amp; enregistrer</button>
          ${tg.own ? `<button data-act="deleteTelegramBot" class="${btnSecondary} text-red-600" id="tg-bot-del"><i class="fas fa-trash mr-1"></i> Retirer ce bot</button>` : ''}
        </div>
        <p class="text-[11px] text-gray-400 mt-2">Le jeton est vérifié auprès de Telegram <b>avant</b> d&rsquo;être enregistré, puis stocké chiffré dans la base de cet établissement. Le webhook est configuré automatiquement. Le jeton n&rsquo;est jamais renvoyé au navigateur.</p>
      </div>
    </details>
    <div id="tg-bot-result" class="hidden mt-3"></div>
  </div>
  <div class="bg-white rounded-xl shadow p-5 max-w-xl mt-4">
    <h3 class="font-bold text-gray-700 mb-2"><i class="fab fa-whatsapp text-green-600 mr-2"></i>WhatsApp Business — canal de l'établissement</h3>
    ${wa.configured ? `
      <div class="flex items-center gap-2 mb-3 flex-wrap">
        <span class="px-2 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700"><i class="fas fa-circle-check mr-1"></i>Canal actif${wa.display_phone ? ' : ' + esc(wa.display_phone) : ''}</span>
        ${wa.verified_name ? `<span class="px-2 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700">${esc(wa.verified_name)}</span>` : ''}
        ${wa.own
          ? '<span class="px-2 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">propre à l\'établissement</span>'
          : '<span class="px-2 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800"><i class="fas fa-share-nodes mr-1"></i>canal partagé (variable d\'environnement)</span>'}
      </div>
      ${wa.signature_verified
        ? '<p class="text-xs text-green-700 mb-3"><i class="fas fa-shield-halved mr-1"></i>Signature des messages entrants vérifiée (App Secret enregistré).</p>'
        : '<p class="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded p-2 mb-3"><i class="fas fa-triangle-exclamation mr-1"></i><b>App Secret non renseigné</b> : les messages entrants ne peuvent pas être authentifiés. Renseignez-le ci-dessous (Meta → Paramètres de l\'application → De base → Clé secrète de l\'application).</p>'}
    ` : `
      <p class="text-xs text-gray-500 mb-3">Aucun canal WhatsApp n'est encore configuré pour cet établissement. Le service fonctionne sans : e-mail, SMS et Telegram restent actifs.</p>
      <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3 text-xs text-blue-900 space-y-1">
        <p class="font-bold"><i class="fas fa-list-ol mr-1"></i>Ce qu'il faut récupérer chez Meta (une seule fois)</p>
        <p><b>1.</b> <b>Phone number ID</b> — Meta → WhatsApp → <i>API Setup</i> : une suite de chiffres, <b>pas</b> le numéro de téléphone.</p>
        <p><b>2.</b> <b>Jeton d'accès permanent</b> — Meta → <i>Configuration du système</i> → utilisateur système → générer un jeton avec la permission <code>whatsapp_business_messaging</code>. Un jeton temporaire expire en 24 h : il ne convient pas.</p>
        <p><b>3.</b> <b>App Secret</b> — Meta → Paramètres de l'application → <i>De base</i>. Il sert à vérifier la signature des messages entrants.</p>
      </div>
    `}
    ${wa.configured && wa.phone_number_id ? `
      <label class="${lblCls}">Envoyer un message de test à</label>
      <div class="flex gap-2 mb-3">
        <input id="wa-test-to" class="${inputCls} flex-1" placeholder="+216 52 517 581">
        <button data-act="testWhatsApp" class="${btnSecondary} whitespace-nowrap" id="wa-test-btn"><i class="fas fa-paper-plane mr-1"></i> Tester</button>
      </div>
    ` : ''}
    <details class="mt-2">
      <summary class="cursor-pointer text-sm font-semibold text-blue-700"><i class="fas fa-gear mr-1"></i>${wa.configured ? 'Modifier les identifiants' : 'Saisir les identifiants'}</summary>
      <div class="mt-3">
        <label class="${lblCls}">Jeton d'accès permanent *</label>
        <input id="wa-token" type="password" autocomplete="off" class="${inputCls} mb-2" placeholder="EAAG…">
        <label class="${lblCls}">Phone number ID * <span class="text-gray-400 font-normal">(chiffres uniquement)</span></label>
        <input id="wa-phone-id" class="${inputCls} mb-2" placeholder="123456789012345" value="${esc(wa.phone_number_id || '')}">
        <label class="${lblCls}">WhatsApp Business Account ID <span class="text-gray-400 font-normal">(facultatif)</span></label>
        <input id="wa-waba-id" class="${inputCls} mb-2" placeholder="123456789012345">
        <label class="${lblCls}">App Secret <span class="text-gray-400 font-normal">(recommandé — vérifie la signature)</span></label>
        <input id="wa-app-secret" type="password" autocomplete="off" class="${inputCls} mb-3" placeholder="${wa.app_secret_set ? 'déjà enregistré — laisser vide pour conserver' : 'abc123…'}">
        <div class="flex gap-2 flex-wrap">
          <button data-act="saveWhatsAppConfig" class="${btnPrimary}" id="wa-save-btn"><i class="fas fa-circle-check mr-1"></i> Vérifier &amp; enregistrer</button>
          ${wa.own ? `<button data-act="deleteWhatsAppConfig" class="${btnSecondary} text-red-600" id="wa-del-btn"><i class="fas fa-trash mr-1"></i> Supprimer</button>` : ''}
        </div>
        <p class="text-[11px] text-gray-400 mt-2">Les identifiants sont vérifiés auprès de Meta <b>avant</b> d'être enregistrés, puis stockés chiffrés dans la base de cet établissement. Le jeton n'est jamais renvoyé au navigateur.</p>
      </div>
    </details>
    ${wa.configured ? `
    <details class="mt-2" ${wa.templates_configured_count === 0 ? 'open' : ''}>
      <summary class="cursor-pointer text-sm font-semibold text-amber-700"><i class="fas fa-file-lines mr-1"></i>Modèles de messages approuvés${wa.templates_configured_count ? ` (${wa.templates_configured_count}/4)` : ' — requis pour les envois automatiques'}</summary>
      <div class="mt-3">
        <div class="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-3 text-xs text-amber-900 space-y-1">
          <p><b>Pourquoi ?</b> Meta n'autorise le texte libre que pendant 24 h après le dernier message du parent. Une absence ou une relance de frais part hors de ce délai : sans modèle approuvé, Meta refuse l'envoi (code 131047) et le parent n'est jamais prévenu.</p>
          <p class="font-bold mt-2">Contrat de paramètres (fixe — à respecter lors de la création chez Meta)</p>
          <p><code>{{1}}</code> = nom de l'élève · <code>{{2}}</code> = détail · <code>{{3}}</code> = nom de l'établissement</p>
          <p class="mt-2">Créez les modèles dans <b>Meta → WhatsApp → Modèles de messages</b>, catégorie <i>Utilitaire</i>, langue <b>fr</b>. Saisissez ensuite leur nom exact ci-dessous : il sera vérifié auprès de Meta avant d'être enregistré.</p>
        </div>
        ${wa.templates_configured_count === 0 ? '<p class="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2 mb-3"><i class="fas fa-triangle-exclamation mr-1"></i>Aucun modèle enregistré : les notifications automatiques WhatsApp ne partiront pas (les autres canaux continuent).</p>' : ''}
        ${Object.entries(wa.templates || {}).map(([k, t]) => `
          <label class="${lblCls}">${esc(t.label)} <span class="text-gray-400 font-normal">— {{2}} : ${esc(t.detail)}</span></label>
          <div class="flex items-center gap-2 mb-2">
            <input id="wa-tpl-${k}" class="${inputCls} flex-1" placeholder="${esc(t.sample)}" value="${esc(t.name || '')}">
            ${t.name ? '<span class="text-green-600 text-xs whitespace-nowrap"><i class="fas fa-circle-check"></i> enregistré</span>' : '<span class="text-gray-300 text-xs whitespace-nowrap">non configuré</span>'}
          </div>
        `).join('')}
        <div class="flex gap-2 flex-wrap mt-1">
          <button data-act="saveWhatsAppTemplates" class="${btnPrimary}" id="wa-tpl-save"><i class="fas fa-circle-check mr-1"></i> Vérifier &amp; enregistrer les modèles</button>
        </div>
        <p class="text-[11px] text-gray-400 mt-2">Un champ vidé retire le modèle. Les modèles absents ne bloquent pas les envois des autres : chaque type utilise son modèle, avec repli sur le modèle « Information ».</p>
      </div>
    </details>` : ''}
    <div id="wa-setup-result" class="hidden mt-3"></div>
  </div>
  <div class="bg-white rounded-xl shadow p-5 max-w-xl mt-4" id="health-block">
    <h3 class="font-bold text-gray-700 mb-1"><i class="fas fa-heart-pulse text-rose-500 mr-2"></i>Monitoring & alertes de panne</h3>
    <p class="text-xs text-gray-500 mb-3">La page publique <code>/api/health</code> indique l'état du service (à surveiller avec un moniteur gratuit comme UptimeRobot, toutes les 5 min). Si la base Supabase devient inaccessible (projet en pause…), une <b>alerte Telegram</b> est envoyée à l'administrateur, puis un message de rétablissement.</p>
    <div id="health-status" class="text-sm text-gray-400"><i class="fas fa-spinner fa-spin mr-1"></i>Vérification…</div>
    <div class="flex gap-2 mt-3 flex-wrap">
      <button onclick="loadHealth()" class="${btnSecondary} text-sm"><i class="fas fa-rotate mr-1"></i> Vérifier maintenant</button>
      <button onclick="testHealthAlert()" class="${btnSecondary} text-sm" id="health-test-btn"><i class="fab fa-telegram mr-1"></i> Envoyer une alerte de test</button>
    </div>
  </div>
  <div class="bg-white rounded-xl shadow p-5 max-w-xl mt-4" id="exam-reminders-block">
    <h3 class="font-bold text-gray-700 mb-1"><i class="fas fa-alarm-clock text-red-500 mr-2"></i>Rappels automatiques avant examen</h3>
    <p class="text-xs text-gray-500 mb-3">Chaque examen du calendrier déclenche automatiquement un rappel <b>3 jours avant</b> et <b>la veille</b> : élèves, parents et enseignants du niveau sont notifiés dans l'application, les parents aussi sur Telegram. Les rappels partent une fois par jour, dès la première utilisation de la plateforme.</p>
    <div id="exam-upcoming" class="text-sm text-gray-400"><i class="fas fa-spinner fa-spin mr-1"></i>Chargement des examens à venir…</div>
    <button onclick="runExamReminders()" class="${btnSecondary} text-sm mt-3"><i class="fas fa-paper-plane mr-1"></i> Envoyer les rappels du jour maintenant</button>
  </div>
  <div class="bg-white rounded-xl shadow p-5 max-w-xl mt-4">
    <h3 class="font-bold text-gray-700 mb-2"><i class="fas fa-bullhorn text-amber-500 mr-2"></i>Canal d'annonces Telegram</h3>
    <div class="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3 text-xs text-blue-900 space-y-1">
      <p class="font-bold"><i class="fas fa-list-ol mr-1"></i>Mise en place (une seule fois)</p>
      <p><b>1.</b> Dans Telegram : <i>Nouveau message → Nouveau canal</i> → nom « ${esc(brandName())} » → <b>Canal public</b> → lien ex. <code>t.me/RahmaAcademyTN</code>.</p>
      <p><b>2.</b> Dans le canal : <i>Administrateurs → Ajouter un administrateur</i> → cherchez <b>@${esc(tg.bot||'RahmaEcoleBot')}</b> → cochez <b>« Publier des messages »</b>.</p>
      <p><b>3.</b> Saisissez ci-dessous le nom du <b>canal</b> (pas celui du bot) puis <b>Vérifier & enregistrer</b>.</p>
    </div>
    <label class="${lblCls}">Nom du canal <span class="text-gray-400 font-normal">(@nom, lien t.me/nom, ou identifiant -100… pour un canal privé)</span></label>
    <div class="flex gap-2 mb-2">
      <input id="tg-channel" class="${inputCls} flex-1" placeholder="@RahmaAcademyTN" value="${esc(chan.username || '')}">
      <button onclick="saveTelegramChannel()" class="${btnPrimary} whitespace-nowrap" id="tg-channel-save"><i class="fas fa-circle-check mr-1"></i> Vérifier & enregistrer</button>
    </div>
    <div id="tg-channel-msg" class="text-xs mb-3 ${chan.username && chan.username.toLowerCase() === ('@' + (tg.bot||'')).toLowerCase() ? 'text-red-600' : 'hidden'}">${chan.username && chan.username.toLowerCase() === ('@' + (tg.bot||'')).toLowerCase() ? '<i class="fas fa-triangle-exclamation mr-1"></i><b>Configuration incorrecte :</b> « ' + esc(chan.username) + ' » est le nom du bot, pas d\'un canal. Suivez les étapes ci-dessus puis saisissez le nom du canal.' : ''}</div>
    ${chan.username && chan.verified ? `
    <div class="flex items-center gap-2 mb-3 flex-wrap">
      <span class="px-2 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700"><i class="fas fa-circle-check mr-1"></i>Canal vérifié : ${esc(chan.title || chan.username)}${chan.members ? ' · ' + chan.members + ' abonné(s)' : ''}</span>
      ${chan.username.startsWith('@') ? `<a href="https://t.me/${esc(chan.username.replace('@',''))}" target="_blank" class="text-blue-600 text-xs font-semibold"><i class="fas fa-arrow-up-right-from-square mr-1"></i>Ouvrir le canal</a>` : ''}
    </div>
    <button onclick="showAnnounceForm()" class="${btnPrimary} text-sm"><i class="fas fa-bullhorn mr-1"></i> Publier une annonce</button>
    ${chan.username.startsWith('@') ? `<p class="text-xs text-gray-400 mt-3"><i class="fas fa-lightbulb text-amber-400 mr-1"></i>Partagez le lien <b>t.me/${esc(chan.username.replace('@',''))}</b> aux parents pour qu'ils s'abonnent au canal.</p>` : ''}
    ` : (chan.username ? `<p class="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2"><i class="fas fa-circle-info mr-1"></i>Canal enregistré mais non vérifié — cliquez sur <b>Vérifier & enregistrer</b> pour valider la configuration avant de publier.</p>` : '')}
  </div>`;
  loadExamUpcoming(); loadHealth();
}

async function loadExamUpcoming() {
  const el = document.getElementById('exam-upcoming'); if (!el) return;
  try {
    const r = (await api.get('/exams/upcoming')).data;
    if (!r.items.length) { el.innerHTML = '<i class="fas fa-circle-check text-green-500 mr-1"></i>Aucun examen dans les 14 prochains jours.'; return; }
    el.innerHTML = `<table class="w-full text-xs"><thead><tr class="text-gray-400"><th class="text-left py-1">Examen</th><th class="text-left">Date</th><th>J-3</th><th>J-1</th></tr></thead><tbody>${r.items.map(e => `<tr class="border-t">
      <td class="py-1.5 font-semibold text-gray-700">${esc(e.title)} ${e.level ? `<span class="badge badge-yellow">${esc(e.level)}</span>` : '<span class="badge badge-gray">Tous</span>'}</td>
      <td class="text-gray-600">${fmtDate(e.date)} <span class="text-gray-400">(${e.days_left === 0 ? "aujourd'hui" : e.days_left === 1 ? 'demain' : 'dans ' + e.days_left + ' j'})</span></td>
      <td class="text-center">${e.reminders.j3 ? '<i class="fas fa-check text-green-600" title="Envoyé le '+e.reminders.j3+'"></i>' : (e.days_left > 3 ? '<span class="text-gray-300">—</span>' : '<i class="fas fa-clock text-amber-500" title="En attente"></i>')}</td>
      <td class="text-center">${e.reminders.j1 ? '<i class="fas fa-check text-green-600" title="Envoyé le '+e.reminders.j1+'"></i>' : (e.days_left > 1 ? '<span class="text-gray-300">—</span>' : '<i class="fas fa-clock text-amber-500" title="En attente"></i>')}</td>
    </tr>`).join('')}</tbody></table>`;
  } catch (e) { el.innerHTML = '<span class="text-red-500">Erreur de chargement</span>'; }
}
async function runExamReminders() {
  try {
    const r = (await api.post('/exams/send-reminders')).data;
    toast(r.sent ? `${r.sent} rappel(s) envoyé(s) : ${r.details.join(', ')}` : (r.checked ? 'Rappels déjà envoyés aujourd\'hui' : 'Aucun examen à J-3 ou J-1'), r.sent ? 'success' : 'info');
    loadExamUpcoming();
  } catch (e) { toast(e.response?.data?.error || 'Erreur', 'error'); }
}

async function saveTelegramChannel() {
  const v = (document.getElementById('tg-channel').value || '').trim();
  const msg = document.getElementById('tg-channel-msg');
  const btn = document.getElementById('tg-channel-save');
  msg.className = 'text-xs mb-3 text-gray-500'; msg.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i>Vérification auprès de Telegram…';
  btn.disabled = true;
  try {
    if (!v) {
      await api.post('/db/settings', { key: 'telegram_channel', value: {} });
      toast('Canal effacé'); render(); return;
    }
    const r = (await api.post('/telegram/channel/verify', { channel: v })).data;
    await api.post('/db/settings', { key: 'telegram_channel', value: { username: r.username, chat_id: r.chat_id, title: r.title, members: r.members, verified: true, verified_at: new Date().toISOString() } });
    toast('Canal vérifié et enregistré : ' + (r.title || r.username) + ' ✅');
    render();
  } catch (e) {
    const err = e.response?.data?.error || 'Erreur de vérification';
    msg.className = 'text-xs mb-3 text-red-600'; msg.innerHTML = '<i class="fas fa-triangle-exclamation mr-1"></i>' + esc(err);
    btn.disabled = false;
  }
}

function showAnnounceForm() {
  openModal('<i class="fas fa-bullhorn text-amber-500 mr-2"></i>Publier une annonce sur le canal', `
    <form onsubmit="doAnnounce(event)">
      <label class="${lblCls}">Titre</label>
      <input id="an-title" class="${inputCls} mb-3" placeholder="Ex : Vacances d'hiver">
      <label class="${lblCls}">Message *</label>
      <textarea id="an-message" rows="5" class="${inputCls} mb-4" required placeholder="Votre annonce…"></textarea>
      <button type="submit" class="${btnPrimary} w-full"><i class="fas fa-paper-plane mr-1"></i> Publier sur le canal Telegram</button>
    </form>
  `);
}

async function doAnnounce(e) {
  e.preventDefault();
  const title = document.getElementById('an-title').value.trim();
  const message = document.getElementById('an-message').value.trim();
  if (!message) return;
  try {
    const r = (await api.post('/telegram/announce', { title, message })).data;
    if (r.ok) { toast('Annonce publiée sur le canal 📢'); closeModal(); }
    else toast(r.error || r.detail || 'Échec de publication', 'error');
  } catch (err) { toast(err.response?.data?.error || 'Erreur', 'error'); }
}

async function saveNotifSettings() {
  const value = {};
  for (const key of ['absence','frais','note','cours','evenement','examen']) {
    value['email_'+key] = document.getElementById('nf-email_'+key).checked;
    value['sms_'+key] = document.getElementById('nf-sms_'+key).checked;
    value['telegram_'+key] = document.getElementById('nf-telegram_'+key).checked;
    const waEl = document.getElementById('nf-whatsapp_'+key);
    if (waEl) value['whatsapp_'+key] = waEl.checked;
  }
  try { await db.update('settings', 'notifications', { value }); toast('Préférences enregistrées'); }
  catch (e) { toast('Erreur', 'error'); }
}

// Configurer le webhook Telegram auprès de l'API Telegram
async function setupTelegramWebhook() {
  try {
    const r = (await api.post('/telegram/setup', {})).data;
    if (r.ok) toast(`Webhook configuré ! Bot : @${r.bot || '?'}`, 'success');
    else toast(r.detail || r.error || 'Échec de configuration', 'error');
    render();
  } catch (e) { toast(e.response?.data?.error || 'Erreur', 'error'); }
}

// ================= F82 : bot Telegram propre à l'établissement =================
// Appelées par `data-act` (delegation.js cherche la fonction globale du même nom).
// Aucun attribut onclick ajouté : le cliquet F76 interdit d'en introduire de nouveaux.
async function saveTelegramBot(ev, el) {
  const btn = document.getElementById('tg-bot-save');
  const out = document.getElementById('tg-bot-result');
  const token = (document.getElementById('tg-bot-token')?.value || '').trim();
  if (!token) return toast('Collez le jeton fourni par @BotFather.', 'error');
  if (!/^\d{6,}:[A-Za-z0-9_-]{30,}$/.test(token)) {
    return toast('Ce jeton n’a pas la forme attendue (123456789:AAE…). Copiez-le tel quel, sans espace ni guillemets.', 'error');
  }
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Vérification auprès de Telegram…'; }
  try {
    const r = (await api.post('/telegram/bot', { token })).data;
    if (out) {
      out.classList.remove('hidden');
      out.innerHTML = `
        <div class="bg-green-50 border border-green-200 rounded-lg p-3 text-xs text-green-900 space-y-2">
          <p class="font-bold"><i class="fas fa-circle-check mr-1"></i>Bot enregistré : @${esc(r.bot || '')}</p>
          <p>Les parents de cet établissement se lient désormais à <b>ce</b> bot, et non plus à celui des autres écoles.</p>
          ${r.webhook_ok
            ? '<p><i class="fas fa-plug mr-1"></i>Webhook configuré automatiquement — rien d’autre à faire.</p>'
            : `<p class="text-amber-800"><i class="fas fa-triangle-exclamation mr-1"></i>Webhook non configuré : ${esc(r.webhook_detail || 'échec inconnu')}. Cliquez sur « Reconfigurer le webhook » ci-dessus.</p>`}
          <p>Lien à partager aux parents : <a href="https://t.me/${esc(r.bot || '')}" target="_blank" class="text-blue-700 font-semibold">t.me/${esc(r.bot || '')}</a></p>
        </div>`;
    }
    toast('Bot Telegram de l’établissement enregistré', 'success');
    render();
  } catch (err) {
    toast(err.response?.data?.error || 'Échec de l’enregistrement', 'error');
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-circle-check mr-1"></i> Vérifier &amp; enregistrer'; }
  }
}

async function deleteTelegramBot(ev, el) {
  if (!confirm('Retirer le bot Telegram de cet établissement ? Les parents liés à ce bot ne recevront plus de notifications Telegram.')) return;
  try {
    await api.delete('/telegram/bot');
    toast('Bot retiré — retour au bot partagé');
    render();
  } catch (err) { toast(err.response?.data?.error || 'Erreur', 'error'); }
}

// ================= F83 : canal WhatsApp de l'établissement =================
// Ces trois actions sont appelées par `data-act` (delegation.js cherche la fonction
// globale du même nom). On n'ajoute AUCUN attribut onclick : le cliquet F76 interdit
// d'en introduire de nouveaux, et un nom d'action ne peut pas devenir du code.
async function saveWhatsAppConfig(ev, el) {
  const btn = document.getElementById('wa-save-btn');
  const out = document.getElementById('wa-setup-result');
  const token = (document.getElementById('wa-token')?.value || '').trim();
  const phoneId = (document.getElementById('wa-phone-id')?.value || '').trim();
  const wabaId = (document.getElementById('wa-waba-id')?.value || '').trim();
  const appSecret = (document.getElementById('wa-app-secret')?.value || '').trim();
  if (!token) return toast('Collez le jeton d’accès permanent fourni par Meta.', 'error');
  if (!/^\d{6,}$/.test(phoneId)) return toast('Le Phone number ID est une suite de chiffres (Meta → WhatsApp → API Setup).', 'error');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Vérification auprès de Meta…'; }
  try {
    const r = (await api.post('/whatsapp/config', { token, phone_number_id: phoneId, waba_id: wabaId, app_secret: appSecret })).data;
    if (out) {
      out.classList.remove('hidden');
      out.innerHTML = `
        <div class="bg-green-50 border border-green-200 rounded-lg p-3 text-xs text-green-900 space-y-2">
          <p class="font-bold"><i class="fas fa-circle-check mr-1"></i>Identifiants vérifiés et enregistrés${r.display_phone ? ' — ' + esc(r.display_phone) : ''}</p>
          <p><b>Dernière étape, chez Meta</b> — WhatsApp → Configuration → Webhook :</p>
          <p>URL de rappel : <code class="bg-white px-1 rounded border">${esc(r.webhook_url || '')}</code></p>
          <p>Jeton de vérification : <code class="bg-white px-1 rounded border">${esc(r.verify_token || '')}</code></p>
          <p class="text-green-800">Abonnez-vous au champ <b>messages</b>, puis cliquez sur « Vérifier et enregistrer » chez Meta.</p>
          ${r.signature_verified ? '' : '<p class="text-amber-800"><i class="fas fa-triangle-exclamation mr-1"></i>App Secret non renseigné : la signature des messages entrants ne sera pas vérifiée.</p>'}
        </div>`;
    }
    toast('Configuration WhatsApp enregistrée', 'success');
    render();
  } catch (err) {
    toast(err.response?.data?.error || 'Échec de la configuration', 'error');
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-circle-check mr-1"></i> Vérifier &amp; enregistrer'; }
  }
}

// Enregistre les modèles approuvés. Chaque nom est VÉRIFIÉ auprès de Meta avant d'être
// retenu : un nom non approuvé ferait échouer chaque envoi un par un, sans que personne
// ne s'en aperçoive. Les refus sont donc affichés individuellement, avec la raison.
async function saveWhatsAppTemplates(ev, el) {
  const btn = document.getElementById('wa-tpl-save');
  const out = document.getElementById('wa-setup-result');
  const payload = {};
  for (const k of ['absence', 'frais', 'note', 'info']) {
    const input = document.getElementById('wa-tpl-' + k);
    if (input) payload[k] = (input.value || '').trim();
  }
  if (!Object.values(payload).some(Boolean)) {
    return toast('Saisissez au moins un nom de modèle approuvé chez Meta.', 'error');
  }
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Vérification auprès de Meta…'; }
  try {
    const r = (await api.post('/whatsapp/templates', payload)).data;
    if (out) {
      out.classList.remove('hidden');
      const rej = (r.rejected || []);
      out.innerHTML = `
        ${(r.verified || []).length ? `<div class="bg-green-50 border border-green-200 rounded-lg p-3 text-xs text-green-900 mb-2">
          <p class="font-bold"><i class="fas fa-circle-check mr-1"></i>${(r.verified || []).length} modèle(s) vérifié(s) et enregistré(s)</p>
          <ul class="list-disc ml-4 mt-1 space-y-0.5">${(r.verified || []).map(v => `<li><code>${esc(v.name)}</code> — approuvé${v.language ? ' (' + esc(v.language) + ')' : ''}</li>`).join('')}</ul>
        </div>` : ''}
        ${rej.length ? `<div class="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-900">
          <p class="font-bold"><i class="fas fa-triangle-exclamation mr-1"></i>${rej.length} modèle(s) refusé(s)</p>
          <ul class="list-disc ml-4 mt-1 space-y-0.5">${rej.map(x => `<li><code>${esc(x.name)}</code> — ${esc(x.detail)}</li>`).join('')}</ul>
          <p class="mt-2">Vérifiez dans Meta → WhatsApp → Modèles de messages que le nom est exact et le statut « Approuvé ».</p>
        </div>` : ''}
      `;
    }
    toast(rej.length ? 'Certains modèles ont été refusés — voir le détail' : 'Modèles WhatsApp enregistrés', rej.length ? 'error' : 'success');
    render();
  } catch (err) {
    toast(err.response?.data?.error || 'Échec de l’enregistrement des modèles', 'error');
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-circle-check mr-1"></i> Vérifier &amp; enregistrer les modèles'; }
  }
}

async function deleteWhatsAppConfig(ev, el) {
  if (!confirm('Supprimer la configuration WhatsApp de cet établissement ? Les notifications WhatsApp cesseront.')) return;
  try {
    await api.delete('/whatsapp/config');
    toast('Configuration WhatsApp supprimée');
    render();
  } catch (err) { toast(err.response?.data?.error || 'Erreur', 'error'); }
}

async function testWhatsApp(ev, el) {
  const btn = document.getElementById('wa-test-btn');
  const to = (document.getElementById('wa-test-to')?.value || '').trim();
  if (!to) return toast('Saisissez un numéro de destination.', 'error');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Envoi…'; }
  try {
    const r = (await api.post('/whatsapp/test', { to })).data;
    if (r.ok) toast('Message envoyé — vérifiez le téléphone', 'success');
    else toast(r.error || 'Échec de l’envoi', 'error');
  } catch (err) {
    toast(err.response?.data?.error || 'Échec de l’envoi', 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-paper-plane mr-1"></i> Tester'; }
  }
}


// ---- Monitoring ----
async function loadHealth() {
  const el = document.getElementById('health-status'); if (!el) return;
  try {
    const r = await fetch('/api/health'); const h = await r.json();
    const ok = h.status === 'ok';
    el.innerHTML = `<div class="flex items-center gap-2 flex-wrap">
      <span class="px-2 py-1 rounded-full text-xs font-bold ${ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}"><i class="fas ${ok ? 'fa-circle-check' : 'fa-triangle-exclamation'} mr-1"></i>${ok ? 'Service opérationnel' : 'Service dégradé'}</span>
      <span class="text-xs text-gray-500">Base de données : <b>${h.db === 'ok' ? 'OK' : h.db}</b> · latence ${h.db_latency_ms} ms · alertes Telegram ${h.telegram_alerts ? '<b class="text-green-700">activées</b>' : '<b class="text-red-600">non configurées</b>'}</span>
    </div>${h.db_error ? `<p class="text-xs text-red-600 mt-1">${esc(h.db_error)}</p>` : ''}${h.incident ? `<p class="text-xs text-amber-700 mt-1">Incident en cours depuis ${dayjs(h.incident.since).format('DD/MM HH:mm')} (${h.incident.failures} échecs)</p>` : ''}`;
  } catch (e) { el.innerHTML = '<span class="text-red-600 text-sm">Impossible de joindre /api/health</span>'; }
}
async function testHealthAlert() {
  const b = document.getElementById('health-test-btn'); b.disabled = true;
  try {
    const r = (await api.post('/admin/health/test-alert')).data;
    if (r.ok) toast(`Alerte de test envoyée à ${r.recipients} destinataire(s) Telegram`); else toast(r.reason || 'Échec', 'error');
  } catch (e) { toast('Erreur : ' + (e.response?.data?.error || e.message), 'error'); }
  b.disabled = false;
}

// ---- F73 L5 : Données de départ (provisionnement d'un établissement vierge) ----
// Le profil vient de l'édition (demo / minimal / none) mais reste modifiable une seule fois,
// tant que la base est vide. Non destructif côté serveur : jamais d'insertion si des élèves existent.
let _provData = null;
async function renderProvisionTab(el) {
  el.innerHTML = '<p class="text-gray-400"><i class="fas fa-spinner fa-spin mr-1"></i>Analyse de la base…</p>';
  let d;
  try { d = (await api.get('/admin/provision')).data; }
  catch (e) { el.innerHTML = emptyState('fa-triangle-exclamation', 'Provisionnement indisponible', friendlyError(e)); return; }
  _provData = d;
  const ed = d.edition || {};
  const counts = d.counts || {};
  const suggested = d.suggested || 'none';
  const profiles = d.profiles || [];

  const fmt = (code) => {
    const p = profiles.find(x => x.code === code);
    if (!p) return '';
    const s = p.summary || {};
    return Object.entries(s).filter(([, v]) => v > 0).map(([k, v]) => `${v} ${PROV_LABELS[k] || k}`).join(' · ') || 'aucune donnée';
  };

  el.innerHTML = `
  <section class="bg-white rounded-xl shadow p-5 mb-4">
    <h3 class="font-bold text-gray-700 mb-1"><i class="fas fa-seedling text-emerald-600 mr-2"></i>Données de départ</h3>
    <p class="text-xs text-slate-500 mb-3">Remplit l'établissement avec un jeu de données prêt à l'emploi (enseignants, classes, élèves, et selon le profil : notes, présences, frais, devoirs). L'opération n'est possible qu'une seule fois, sur une base vide — elle ne modifie jamais une base en service.</p>
    <div class="flex flex-wrap items-center gap-2 text-xs">
      <span class="badge ${d.empty ? 'badge-green' : 'badge-gray'}"><i class="fas ${d.empty ? 'fa-circle-check' : 'fa-database'} mr-1"></i>${d.empty ? 'Base vierge — provisionnement possible' : 'Base déjà remplie'}</span>
      ${counts.students ? `<span class="badge badge-blue">${counts.students} élève(s)</span>` : ''}
      ${counts.teachers ? `<span class="badge badge-blue">${counts.teachers} enseignant(s)</span>` : ''}
      ${counts.classes ? `<span class="badge badge-blue">${counts.classes} classe(s)</span>` : ''}
      <span class="badge badge-violet"><i class="fas fa-layer-group mr-1"></i>Édition ${esc(ed.label || '')}</span>
    </div>
    ${d.error ? `<p class="text-xs text-red-600 mt-2"><i class="fas fa-circle-exclamation mr-1"></i>${esc(d.error)}</p>` : ''}
  </section>

  ${d.empty && ed.read_only ? `
  <div class="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl p-4 text-sm">
    <p class="font-bold mb-1"><i class="fas fa-lock mr-1"></i>Édition « ${esc(ed.label || 'démo')} » : lecture seule</p>
    <p>Le provisionnement écrit en base et serait refusé par le serveur. Passez d'abord l'établissement en édition <b>Test</b> ou <b>Complète</b> (Paramètres → Établissement), puis revenez ici.</p>
  </div>`
  : d.empty ? `
  <div class="grid md:grid-cols-3 gap-3">
    ${profiles.map(p => {
      const on = p.code === suggested;
      const off = p.code === 'none';
      return `<div class="bg-white rounded-xl shadow p-4 border-2 ${on ? 'border-blue-500' : 'border-transparent'}">
        <div class="flex items-start justify-between gap-2 mb-1">
          <h4 class="font-bold text-slate-800">${esc(p.label)}</h4>
          ${on ? '<span class="badge badge-blue text-[10px]">Recommandé</span>' : ''}
        </div>
        <p class="text-[11px] text-slate-500 mb-3 min-h-[2.5rem]">${esc(PROV_DESC[p.code] || '')}</p>
        <p class="text-xs text-slate-600 bg-slate-50 rounded-lg px-2 py-1.5 mb-3"><i class="fas fa-list-ul mr-1 text-slate-400"></i>${esc(fmt(p.code))}</p>
        <button onclick="applyProvision('${esc(p.code)}', this)" class="${off ? btnSecondary : btnPrimary} w-full justify-center ${off ? 'opacity-60' : ''}" ${off ? 'disabled' : ''}>
          <i class="fas ${off ? 'fa-ban' : 'fa-download'} mr-1"></i> ${off ? 'Rien à insérer' : 'Appliquer'}
        </button>
      </div>`;
    }).join('')}
  </div>
  <p class="text-[11px] text-slate-400 mt-3"><i class="fas fa-shield-halved mr-1"></i>Vous pourrez supprimer ces données depuis la Corbeille, ou saisir vos propres données à la place. Le profil recommandé suit l'édition choisie dans Paramètres → Établissement.</p>`
  : `<div class="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 text-sm">
      <p class="font-bold mb-1"><i class="fas fa-lock mr-1"></i>Provisionnement verrouillé</p>
      <p>Cet établissement contient déjà des données. Pour repartir d'un jeu de démonstration, utilisez une base distincte (nouvel établissement) — aucune donnée existante n'est jamais écrasée ici.</p>
    </div>`}`;
}

const PROV_LABELS = {
  teachers: 'enseignant(s)', classes: 'classe(s)', students: 'élève(s)',
  student_year_levels: 'parcours', fees: 'frais', grades: 'note(s)',
  attendance: 'présence(s)', events: 'événement(s)', homeworks: 'devoir(s)'
};
const PROV_DESC = {
  none: "Aucune donnée : l'école saisit ses enseignants, classes et élèves elle-même. Recommandé pour la production.",
  minimal: 'Socle réel minimal : enseignants, classes et élèves de départ, sans historique. Idéal pour démarrer une vraie école.',
  demo: 'Démonstration complète : élèves, notes, présences, frais et devoirs. Parfait pour présenter la plateforme ou former les équipes.'
};

async function applyProvision(profile, btn) {
  const p = (_provData?.profiles || []).find(x => x.code === profile);
  const what = p ? `${p.label}` : profile;
  confirmDelete(`Insérer le jeu de données <b>${esc(what)}</b> ?<br><span class="text-sm text-slate-500">Cette action n'est possible qu'une fois et n'écrase aucune donnée existante.</span>`, async () => {
    setBusy(btn, true);
    try {
      const r = (await api.post('/admin/provision', { profile })).data;
      const n = Object.entries(r.counts || {}).filter(([, v]) => v > 0).map(([k, v]) => `${v} ${PROV_LABELS[k] || k}`).join(', ');
      toast(r.applied ? `Données insérées : ${n}` : (r.reason || 'Aucune donnée insérée'), r.applied ? 'success' : 'info');
      closeModal(); render();
    } catch (e) {
      setBusy(btn, false);
      toast(e.response?.data?.error || friendlyError(e), 'error');
    }
  }, { label: 'Insérer', icon: 'fa-download', color: 'bg-emerald-600 hover:bg-emerald-700', title: 'Données de départ' });
}

// ---- F60 : Documents & filigrane (registre d'authenticité, droits d'auteur) ----
async function renderDocsTab(el) {
  el.innerHTML = '<p class="text-gray-400"><i class="fas fa-spinner fa-spin mr-1"></i>Chargement…</p>';
  const r = (await api.get('/admin/documents')).data;
  if (!r.supported) { el.innerHTML = `<div class="bg-amber-50 border border-amber-300 text-amber-800 rounded-lg p-4 text-sm"><i class="fas fa-triangle-exclamation mr-2"></i>Exécutez <code>migrations/0018_document_registry.sql</code> dans Supabase pour activer le registre d'authenticité. Le filigrane PDF serveur et le filigrane image fonctionnent déjà ; seul l'enregistrement des codes est en attente.</div>`; return; }
  const items = r.items || []; const wm = items.filter(d => d.watermarked).length;
  el.innerHTML = `
  <div class="grid md:grid-cols-4 gap-3 mb-4 text-center text-xs">
    ${[[items.length,'documents enregistrés','fa-file-shield','text-blue-600'],[wm,'filigranés','fa-stamp','text-green-600'],[items.filter(d=>d.bucket==='courses').length,'cours','fa-book-open','text-purple-600'],[items.filter(d=>d.bucket==='homeworks').length,'devoirs','fa-paper-plane','text-amber-600']].map(([n,l,i,c]) => `<div class="bg-white rounded-xl border p-3"><i class="fas ${i} ${c}"></i><p class="text-2xl font-black text-gray-800">${n}</p><p class="text-gray-500">${l}</p></div>`).join('')}
  </div>
  <div class="bg-white rounded-xl shadow p-4 mb-4 text-sm">
    <h3 class="font-bold text-gray-700 mb-1"><i class="fas fa-copyright text-blue-600 mr-2"></i>Protection des droits d'auteur</h3>
    <ul class="list-disc ml-5 text-gray-600 text-xs space-y-1">
      <li><b>PDF</b> : filigrane appliqué par le serveur sur chaque page (logo de l'établissement, texte diagonal « ${esc(brandName().toUpperCase())} · auteur · code », bandeau © + lien de vérification) et métadonnées (auteur, producteur, mots-clés).</li>
      <li><b>Images</b> : logo transparent + texte diagonal + bandeau © appliqués dans le navigateur avant envoi ; refus du serveur si le filigrane échoue.</li>
      <li><b>Authentification</b> : chaque fichier reçoit un code unique et une empreinte SHA-256 ; vérification publique sur <a href="/verifier" target="_blank" class="text-blue-700 underline">/verifier</a> (par code ou en déposant le fichier).</li>
    </ul>
    <div class="flex flex-wrap gap-2 mt-3"><button onclick="docsRegularize()" class="${btnPrimary} text-xs"><i class="fas fa-rotate mr-1"></i>Régulariser les anciens cours (filigrane + registre, 10 par passe)</button><a href="/verifier" target="_blank" class="${btnSecondary} text-xs"><i class="fas fa-magnifying-glass mr-1"></i>Page de vérification</a></div>
    <div id="docs-reg-res" class="text-xs mt-2"></div>
  </div>
  <div class="bg-white rounded-xl shadow overflow-x-auto"><table class="data-table w-full text-sm">
    <thead><tr><th>Date</th><th>Code</th><th>Fichier</th><th>Espace</th><th>Propriétaire</th><th>Filigrane</th><th>SHA-256</th><th></th></tr></thead>
    <tbody>${items.map(d => `<tr><td class="whitespace-nowrap text-xs">${dayjs(d.created_at).format('DD/MM/YYYY HH:mm')}</td><td><code class="text-xs">${esc(d.code)}</code></td><td class="max-w-[220px] truncate" title="${esc(d.filename||'')}">${esc(d.filename||'')}</td><td><span class="badge badge-blue">${esc(d.bucket)}</span></td><td class="text-xs">${esc(d.owner_name||'')}<br><span class="text-gray-400">${esc(d.owner_role||'')}</span></td><td class="text-center">${d.watermarked ? '<i class="fas fa-circle-check text-green-600"></i>' : '<i class="fas fa-circle-minus text-gray-300"></i>'}</td><td><code class="text-[10px] text-gray-400">${esc((d.sha256||'').slice(0,16))}…</code></td><td class="whitespace-nowrap"><a href="${esc(d.url)}" target="_blank" class="text-blue-600 px-1" title="Ouvrir"><i class="fas fa-up-right-from-square"></i></a><a href="/verifier/${esc(d.code)}" target="_blank" class="text-green-600 px-1" title="Vérifier"><i class="fas fa-shield-halved"></i></a></td></tr>`).join('') || '<tr><td colspan="8" class="text-center text-gray-400 py-8">Aucun document enregistré pour l\'instant — les prochains envois seront automatiquement filigranés et enregistrés.</td></tr>'}</tbody></table></div>`;
}
async function docsRegularize() {
  const box = document.getElementById('docs-reg-res'); box.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i>Traitement (téléchargement, filigrane, réécriture)…';
  try { const r = (await api.post('/admin/documents/regularize?limit=10')).data; box.innerHTML = `<span class="text-green-700"><i class="fas fa-circle-check mr-1"></i>${r.done} document(s) régularisé(s), ${r.skipped} déjà enregistré(s), ${r.remaining} restant(s).</span>${r.errors?.length ? `<br><span class="text-red-600">${r.errors.map(esc).join(' · ')}</span>` : ''}`; if (r.remaining > 0) box.innerHTML += ' <button onclick="docsRegularize()" class="underline text-blue-700">Continuer</button>'; else setTimeout(render, 1500); }
  catch (e) { box.innerHTML = `<span class="text-red-600">${esc(e.response?.data?.error || e.message)}</span>`; }
}
