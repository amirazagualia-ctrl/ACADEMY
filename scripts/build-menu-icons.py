#!/usr/bin/env python3
# F88 — génère public/static/menu-icons.js à partir du pack almourabi (icons.json).
# Les <defs> de chaque icône sont retirés et remplacés par un bloc de dégradés
# partagé, injecté une seule fois : 28 SVG identiques dans le DOM réutilisent
# ainsi 7 dégradés au lieu d'en dupliquer des dizaines.
import json, re, io, os

SRC = '/home/user/uploaded_files/icons.json.txt'
OUT = '/home/user/webapp/public/static/menu-icons.js'

pack = json.load(open(SRC, encoding='utf-8'))

defs = {}
bodies = {}
for it in pack:
    svg = it['svg']
    for m in re.finditer(r'<linearGradient id="([^"]+)"[^>]*>.*?</linearGradient>', svg, re.S):
        defs[m.group(0)] = None
    body = re.sub(r'<defs>.*?</defs>', '', svg, flags=re.S)
    body = re.sub(r'^<svg[^>]*>', '', body).replace('</svg>', '')
    bodies[it['id']] = (it['fr'], body.strip())

DEFS = ''.join(defs.keys())

# Icônes manquantes : dessinées dans le même langage (formes arrondies, dégradé
# vertical, trait blanc, petite étincelle). Le pack d'origine couvre 28 sujets
# mais pas la présence, le calendrier, les devoirs, les certificats, etc.
EXTRA = {
 'presence':      '<rect x="13" y="9" width="38" height="48" rx="9" fill="url(#g-green)"/><rect x="24" y="4" width="16" height="10" rx="5" fill="url(#g-yellow)"/><path class="k-pul" d="M22 33l8 8 13-15" stroke-width="5.5" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
 'carnet':        '<rect x="8" y="10" width="48" height="34" rx="7" fill="url(#g-purple)"/><rect x="8" y="10" width="48" height="8" rx="7" fill="#fff" opacity=".2"/><path class="k-grx" d="M16 26h22" stroke-width="3.5" stroke="#fff" stroke-linecap="round" fill="none"/><path class="k-grx" style="--d:.15s" d="M16 35h14" stroke-width="3.5" stroke="#fff" stroke-linecap="round" fill="none"/><path d="M32 44v6M23 56l9-6 9 6" stroke="#7a58e8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
 'calendrier':    '<rect x="7" y="13" width="50" height="44" rx="10" fill="url(#g-blue)"/><path d="M7 25h50" stroke="#fff" stroke-opacity=".45" stroke-width="3"/><rect x="17" y="6" width="7" height="12" rx="3.5" fill="url(#g-yellow)"/><rect x="40" y="6" width="7" height="12" rx="3.5" fill="url(#g-yellow)"/><circle class="k-pul" cx="22" cy="35" r="4" fill="#fff" opacity=".9"/><circle cx="32" cy="35" r="4" fill="#fff" opacity=".45"/><circle cx="42" cy="35" r="4" fill="#fff" opacity=".9"/><circle cx="22" cy="46" r="4" fill="#fff" opacity=".45"/><circle cx="32" cy="46" r="4" fill="#fff" opacity=".9"/>',
 'emploi':        '<rect x="7" y="11" width="50" height="46" rx="10" fill="url(#g-purple)"/><path d="M7 23h50M24 23v34M41 23v34" stroke="#fff" stroke-opacity=".4" stroke-width="2.5"/><rect class="k-grx" x="11" y="28" width="9" height="8" rx="3" fill="#fff" opacity=".85"/><rect class="k-grx" style="--d:.12s" x="28" y="28" width="9" height="8" rx="3" fill="#fff" opacity=".45"/><rect class="k-grx" style="--d:.24s" x="45" y="39" width="8" height="8" rx="3" fill="#fff" opacity=".85"/>',
 'devoirs':       '<path d="M12 12a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v40a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z" fill="url(#g-teal)"/><path d="M23 8v50" stroke="#fff" stroke-opacity=".45" stroke-width="4"/><path class="k-grx" d="M30 22h13" stroke-width="3.5" stroke="#fff" stroke-linecap="round" fill="none"/><path class="k-grx" style="--d:.15s" d="M30 32h9" stroke-width="3.5" stroke="#fff" stroke-linecap="round" fill="none"/><path d="M30 44l4 4 8-9" stroke-width="3.5" stroke="#ffd24a" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
 'devoirnote':    '<path d="M13 10h26l12 12v32a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z" fill="url(#g-blue)"/><path d="M39 10l12 12H39z" fill="#fff" opacity=".5"/><path class="k-draw" pathLength="60" d="M22 42c5-9 9 4 14-3s6 1 9-2" stroke-width="3.5" stroke="#fff" stroke-linecap="round" fill="none"/><path d="M22 26h11" stroke-width="3.5" stroke="#fff" stroke-opacity=".8" stroke-linecap="round" fill="none"/>',
 'baguette':      '<rect x="8" y="38" width="34" height="9" rx="4.5" transform="rotate(-42 25 42)" fill="url(#g-purple)"/><path class="k-pul" d="M46 8l2.6 6.4L55 17l-6.4 2.6L46 26l-2.6-6.4L37 17l6.4-2.6z" fill="url(#g-yellow)"/><circle cx="51" cy="34" r="3" fill="#ffd24a"/><circle cx="17" cy="14" r="2.6" fill="#ffd24a"/>',
 'certificat':    '<circle cx="32" cy="26" r="17" fill="url(#g-yellow)"/><circle cx="32" cy="26" r="9" fill="#fff" opacity=".85"/><path class="k-bob" d="M22 39l-4 19 14-7 14 7-4-19" fill="url(#g-green)"/>',
 'medaille':      '<path d="M20 6h9l3 16-9 3z" fill="url(#g-blue)"/><path d="M44 6h-9l-3 16 9 3z" fill="url(#g-red)"/><circle cx="32" cy="36" r="16" fill="url(#g-yellow)"/><path class="k-pul" d="M32 26l3.2 6.8 7.3 1-5.3 5.3 1.3 7.4L32 42.8l-6.5 3.7 1.3-7.4-5.3-5.3 7.3-1z" fill="#fff" opacity=".92"/>',
 'programme':     '<rect x="24" y="5" width="16" height="11" rx="4" fill="url(#g-yellow)"/><rect x="4" y="44" width="14" height="12" rx="4" fill="url(#g-green)"/><rect x="25" y="44" width="14" height="12" rx="4" fill="url(#g-green)"/><rect x="46" y="44" width="14" height="12" rx="4" fill="url(#g-green)"/><path d="M32 16v13M11 44v-9h42v9" stroke="url(#g-blue)" stroke-width="3.5" stroke-linecap="round" fill="none"/>',
 'profil':        '<circle cx="32" cy="32" r="24" fill="url(#g-blue)"/><circle class="k-pul" cx="32" cy="25" r="8.5" fill="#fff" opacity=".95"/><path d="M16 50c2-8 8-12 16-12s14 4 16 12" stroke="#fff" stroke-width="5.5" stroke-linecap="round" fill="none" opacity=".9"/>',
 'reglages':      '<circle cx="32" cy="32" r="19" fill="none" stroke="url(#g-purple)" stroke-width="8" stroke-dasharray="6 6"/><circle class="k-pul" cx="32" cy="32" r="12" fill="url(#g-purple)"/><circle cx="32" cy="32" r="5" fill="#fff" opacity=".9"/>',
 'jeu':           '<path d="M20 20h24a12 12 0 0 1 12 12c0 8-4 15-9 15-4 0-6-5-12-5s-8 5-12 5c-5 0-9-7-9-15a12 12 0 0 0 6-12z" fill="url(#g-purple)"/><circle cx="23" cy="31" r="3.4" fill="#fff" opacity=".9"/><circle class="k-wig" cx="41" cy="29" r="3" fill="url(#g-yellow)"/><circle cx="46" cy="36" r="3" fill="url(#g-yellow)"/>',
 'etoile':        '<path class="k-pul" d="M32 6l7.6 15.8 17.4 2.4-12.6 12.3 3 17.3L32 46l-15.4 7.8 3-17.3L7 24.2l17.4-2.4z" fill="url(#g-yellow)"/><path d="M32 15l4 8.4 9 1.2" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>',
 'ecole2':        '<path d="M32 6l26 13-26 13L6 19z" fill="url(#g-green)"/><path d="M16 28v12c0 6 7 10 16 10s16-4 16-10V28" stroke="url(#g-green)" stroke-width="7" fill="none"/><rect x="16" y="40" width="32" height="14" rx="4" fill="url(#g-green)" opacity=".85"/><circle class="k-bob" cx="58" cy="24" r="3.5" fill="url(#g-yellow)"/>',
 'inscription':   '<path d="M12 12a4 4 0 0 1 4-4h24l12 12v34a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z" fill="url(#g-green)"/><path d="M40 8l12 12H40z" fill="#fff" opacity=".5"/><path class="k-pul" d="M23 34h18M32 25v18" stroke-width="5" stroke="#fff" stroke-linecap="round" fill="none"/>',
}

for k, v in EXTRA.items():
    bodies[k] = (k, v)

# `bodies` porte (nom, corps) ; seule la table des LABELS a besoin du nom.
LABELS = {k: v[0] for k, v in bodies.items()}
SHAPES = {k: v[1] for k, v in bodies.items()}

# route du menu -> id d'icône
ROUTE_ICON = {
 'dashboard': 'accueil', 'students': 'eleve', 'attendance': 'presence',
 'notebook': 'carnet', 'gradebook': 'notes', 'analytics': 'notes',
 'calendar': 'calendrier', 'timetable': 'emploi', 'homeworks': 'devoirs',
 'evaluations': 'devoirnote', 'examwizard': 'baguette', 'bank': 'matieres',
 'grades': 'etoile', 'fees': 'abo', 'courses': 'matieres',
 'interactive': 'jeu', 'rafiq': 'prof', 'certificates': 'certificat',
 'badges': 'medaille', 'registrations': 'inscription', 'teachers': 'prof',
 'classes': 'ecole2', 'subjects': 'matieres', 'curriculum': 'programme',
 'notifications': 'cloche', 'chat': 'forum', 'parent': 'parent',
 'account': 'profil', 'settings': 'reglages',
}

def js_map(d):
    return ',\n'.join("  '%s': %s" % (k, json.dumps(v, ensure_ascii=False)) for k, v in d.items())

buf = io.StringIO()
buf.write("""/* F88 — Pack d'icônes de menu « bonbon 3D » (armourabi).
   Généré depuis le pack fourni (icons.json : 28 icônes, dégradés et parties
   animées d'origine), complété par les quelques sujets absents du pack
   (présence, calendrier, devoirs, certificats, etc.), dessinés dans le même
   langage graphique.

   Les <defs> de chaque icône sont factorisés en un seul bloc injecté une fois :
   les 40 SVG du DOM partagent 7 dégradés au lieu de les dupliquer.

   Le CSS d'animation est /static/almourabi-icons.css : survol, classe .on,
   ou survol d'un parent .icon-host. */
(function () {
  'use strict';

  var DEFS = %s;

  var ICONS = {
%s
  };

  var ROUTE_ICON = {
%s
  };

  var host = null;
  function ensureDefs() {
    if (host || typeof document === 'undefined' || !document.body) return;
    var box = document.createElement('div');
    box.id = 'alico-defs';
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" focusable="false"><defs>' + DEFS + '</defs></svg>';
    document.body.appendChild(box);
    host = box;
  }

  /* iconSvg(id) : SVG du pack, prêt à insérer (animations au survol via .ico). */
  function iconSvg(id) {
    var body = ICONS[id];
    if (!body) return '';
    ensureDefs();
    return '<svg xmlns="http://www.w3.org/2000/svg" class="ico a-' + id + '" viewBox="0 0 64 64" width="1em" height="1em" role="img" aria-hidden="true" focusable="false">' + body + '</svg>';
  }

  /* menuIcon(route, faClass) : icône de l'entrée de menu, ou repli Font
     Awesome si la route n'est pas encore couverte (aucun écran ne casse). */
  function menuIcon(route, fa) {
    var id = ROUTE_ICON[route];
    if (!id) return '<i class="fas ' + (fa || 'fa-circle') + '" aria-hidden="true"></i>';
    return iconSvg(id);
  }

  if (typeof window !== 'undefined') {
    window.ALICO = ICONS;
    window.ALICO_ROUTE = ROUTE_ICON;
    window.iconSvg = iconSvg;
    window.menuIcon = menuIcon;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureDefs);
    else ensureDefs();
  }
})();
""" % (json.dumps(DEFS, ensure_ascii=False), js_map(SHAPES), js_map(ROUTE_ICON)))

open(OUT, 'w', encoding='utf-8').write(buf.getvalue())
print('écrit', OUT, os.path.getsize(OUT), 'octets ;', len(bodies), 'icônes ;', len(ROUTE_ICON), 'routes')
