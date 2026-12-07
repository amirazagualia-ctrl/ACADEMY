/* ============================================================================
   Moteur de la vidéo démonstrative Rahma Academy — PARTAGÉ par /pub et /reel.
   Pourquoi un fichier séparé et non un script en ligne dans chaque page : la
   page publicitaire et sa version verticale doivent afficher EXACTEMENT les
   mêmes 8 scènes, les mêmes sous-titres et la même voix. Deux copies auraient
   divergé dès la première retouche.

   Le fichier est chargé en <script> classique (aucun module) : il n'expose
   rien dans `window` en dehors de ce que le HTML fournit déjà.
   ============================================================================ */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* Configuration fournie par la page avant ce script :
       defaultVert  – la page démarre en 9:16 (version WhatsApp/Instagram)
       videoH/videoV – chemin du MP4 tourné, si le Worker a constaté sa présence
       hideChrome   – masque les puces de chapitres (mise en page compacte) */
  var P = Object.assign({ defaultVert: false, hideChrome: false, videoH: '', videoV: '' }, window.PUB_SETUP || {});

  var cv = $('#demoCanvas'), ctx = cv ? cv.getContext('2d') : null;
  if (!cv || !ctx) return;

  var sc = document.createElement('canvas'); sc.width = 1280; sc.height = 720;
  var g = sc.getContext('2d');
  var W = 1280, H = 720;
/* Logo réel de l'établissement : dessiné dès qu'il est disponible, avec repli
   typographique tant qu'il n'est pas chargé (aucun trou visuel au premier rendu). */
const LOGO=new Image(); let LOGO_OK=false;
LOGO.onload=()=>{LOGO_OK=true;};
LOGO.src='/static/logo-rahma.png';
function logoMark(c,x,y,size,r){
  if(LOGO_OK){
    c.save(); rr(c,x,y,size,size,r); c.clip();
    c.drawImage(LOGO,x,y,size,size); c.restore();
  } else {
    box(c,x,y,size,size,r,'#1d4ed8',null);
    tx(c,'R',x+size/2,y+size*0.72,size*0.5,'#fff',800,'center');
  }
}

const SCENES=[
 {id:'intro',  d:4, ch:'Intro',        sub:"Rahma Academy — toute la gestion de votre centre, en une seule plateforme.", ar:"منصة رحمة أكاديمي لتسيير مركز التكوين",
  say:"Rahma Academy. Toute la gestion de votre centre de formation, dans une seule plateforme."},
 {id:'login',  d:8, ch:'Connexion',    sub:"Un simple e-mail suffit : la plateforme sait où vous connecter.", ar:"اتصال بالبريد الإلكتروني فقط",
  say:"Connectez-vous avec votre simple adresse e-mail. La plateforme vous ouvre le bon espace."},
 {id:'eleves', d:9, ch:'Élèves',       sub:"Fiches élèves complètes avec photo — du 1AP au 4AS, sur les 3 cycles.", ar:"ملفات التلاميذ كاملة، من الأولى ابتدائي إلى الرابعة ثانوي",
  say:"Chaque élève a sa fiche complète avec photo, du primaire au secondaire, sur les trois cycles."},
 {id:'pres',   d:8, ch:'Présence',     sub:"Présence quotidienne, emploi du temps et calendrier scolaire.", ar:"متابعة يومية للحضور وجدول التوقيت",
  say:"Enregistrez la présence du jour en quelques clics, et suivez l'emploi du temps de l'établissement."},
 {id:'notes',  d:9, ch:'Notes & PDF',  sub:"Notes par trimestre, carnet de notation et bulletins PDF téléchargeables.", ar:"النقاط الفصلية وكشوف النقاط بصيغة PDF",
  say:"Saisissez les notes par trimestre et générez les bulletins en PDF, prêts à imprimer."},
 {id:'frais',  d:8, ch:'Frais',        sub:"Suivi des paiements, quittances Telegram et relances automatiques.", ar:"متابعة الدفعات ووصولات عبر تيليغرام",
  say:"Suivez les mensualités, envoyez les quittances sur Telegram et laissez les relances se faire automatiquement."},
 {id:'notif',  d:8, ch:'Notifications',sub:"Parents, élèves et enseignants informés : cours, examens, absences, notes.", ar:"إشعارات للأولياء والتلاميذ والأساتذة",
  say:"Parents, élèves et enseignants reçoivent des notifications ciblées : cours, examens, absences et notes."},
 {id:'cta',    d:6, ch:'Démarrer',     sub:"Créez votre établissement dès aujourd'hui sur rahma-academy.pages.dev", ar:"أنشئ مؤسستك الآن",
  say:"Créez votre établissement dès aujourd'hui sur rahma academy point pages point dev."}
];
let acc=0; SCENES.forEach(s=>{s.start=acc; acc+=s.d;});
const DUR=acc;

const st={t:0,play:false,vert:false,voice:false,rec:false,last:-1};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=p=>1-Math.pow(1-clamp(p,0,1),3);
const seg=(p,a,b)=>clamp((p-a)/(b-a),0,1);
const F=(w,s)=>w+' '+s+"px 'Inter',system-ui,sans-serif";
const FA=s=>"700 "+s+"px 'Noto Kufi Arabic',sans-serif";

function rr(c,x,y,w,h,r){c.beginPath();if(c.roundRect){c.roundRect(x,y,w,h,r);}else{c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}}
function box(c,x,y,w,h,r,fill,stroke){rr(c,x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}}
function tx(c,s,x,y,size,color,weight,align,font){c.fillStyle=color||'#E8EFF9';c.font=font||F(weight||700,size);c.textAlign=align||'left';c.textBaseline='alphabetic';c.fillText(s,x,y);}
function bg(c){
  const gr=c.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#0B1526');gr.addColorStop(.55,'#0E1E33');gr.addColorStop(1,'#0A1A2A');
  c.fillStyle=gr;c.fillRect(0,0,W,H);
  const r=c.createRadialGradient(1050,120,20,1050,120,520);r.addColorStop(0,'rgba(29,78,216,.28)');r.addColorStop(1,'rgba(29,78,216,0)');
  c.fillStyle=r;c.fillRect(0,0,W,H);
  c.strokeStyle='rgba(255,255,255,.035)';c.lineWidth=1;
  for(let x=0;x<W;x+=40){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}
  for(let y=0;y<H;y+=40){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
}
const MENU=['Élèves','Présence','Notes','Frais','Cours','Notifications'];
function chrome(c,title,active){
  box(c,50,44,1180,632,20,'#0F1B2D','rgba(255,255,255,.12)');
  box(c,50,44,1180,46,20,'#132238',null); c.fillStyle='#132238';c.fillRect(50,74,1180,16);
  ['#e11d48','#f59e0b','#3b82f6'].forEach((col,i)=>{c.beginPath();c.arc(76+i*20,67,5.5,0,7);c.fillStyle=col;c.fill();});
  box(c,430,56,420,24,12,'rgba(255,255,255,.06)',null);
  tx(c,'🔒 rahma-academy.pages.dev',640,73,13,'#9FB2CC',600,'center');
  c.fillStyle='rgba(255,255,255,.04)';c.fillRect(50,90,210,586);
  box(c,72,112,34,34,10,'#1d4ed8',null); tx(c,'R',89,136,19,'#04231C',800,'center');
  tx(c,'RAHMA',116,127,14,'#E8EFF9',800); tx(c,'ACADEMY',116,143,11,'#9FB2CC',700);
  MENU.forEach((m,i)=>{
    const y=182+i*44, on=(m===active);
    if(on) box(c,64,y-22,182,36,10,'rgba(29,78,216,.18)','rgba(29,78,216,.5)');
    tx(c,m,80,y+2,14,on?'#3b82f6':'#9FB2CC',on?800:600);
  });
  tx(c,title,290,132,25,'#E8EFF9',800);
  c.strokeStyle='rgba(255,255,255,.08)';c.beginPath();c.moveTo(290,150);c.lineTo(1200,150);c.stroke();
}
const ELEVES=[['Amine B.','7e année','#3b82f6'],['Yasmine K.','1AS','#38bdf8'],['Mehdi S.','4AP','#f59e0b'],['Lina B.','9e année','#A78BFA'],['Riad H.','2AS','#F472B6'],['Sara M.','6e année','#22D3EE']];
function avatar(c,x,y,r,name,col,k){
  const s=ease(k); if(s<=0)return;
  c.save();c.globalAlpha=s;c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=col;c.fill();
  tx(c,name.split(' ').map(w=>w[0]).join('').slice(0,2),x,y+5,r*.8,'#04231C',800,'center');c.restore();
}

/* --- Scènes --- */
function sIntro(p){
  bg(g);
  const k=ease(seg(p,0,.45));
  g.save();g.globalAlpha=k;
  const s=90+18*k; logoMark(g,W/2-s/2,150-s/2+70,s,26);
  tx(g,'RAHMA ACADEMY',W/2,330,58,'#E8EFF9',800,'center');
  g.restore();
  g.save();g.globalAlpha=ease(seg(p,.25,.6));
  tx(g,'La gestion de votre centre de formation, simplifiée.',W/2,378,23,'#9FB2CC',600,'center');
  g.restore();
  const chips=['Primaire 1re → 6e','Base 7e → 9e','Secondaire 1re → 4e'];
  chips.forEach((t,i)=>{
    const k2=ease(seg(p,.4+i*.12,.72+i*.12)); if(k2<=0)return;
    g.save();g.globalAlpha=k2;const w=270,x=W/2-420+i*290,y=428+22*(1-k2);
    box(g,x,y,w,58,16,'rgba(255,255,255,.06)','rgba(29,78,216,.35)');
    tx(g,t,x+w/2,y+36,17,'#3b82f6',800,'center');g.restore();
  });
  g.save();g.globalAlpha=ease(seg(p,.7,1));
  tx(g,'منصة رحمة أكاديمي',W/2,524,26,'#f59e0b',700,'center',FA(26));g.restore();
}
function sLogin(p){
  bg(g);
  const k=ease(seg(p,0,.25));
  g.save();g.globalAlpha=k;g.translate(0,20*(1-k));
  box(g,340,96,600,486,24,'#101E33','rgba(255,255,255,.14)');
  logoMark(g,600,146,80,80,22);
  tx(g,'Accédez à votre espace',640,272,30,'#E8EFF9',800,'center');
  tx(g,'Votre e-mail suffit : nous savons où vous connecter.',640,304,16,'#9FB2CC',600,'center');
  const mail='direction@rahma-academy.tn';
  const n=Math.round(mail.length*seg(p,.2,.6));
  box(g,400,336,480,56,14,'rgba(255,255,255,.06)','rgba(255,255,255,.18)');
  tx(g,mail.slice(0,n),424,371,18,'#E8EFF9',600);
  if(n<mail.length && Math.floor(p*14)%2===0){const w=g.measureText(mail.slice(0,n)).width;g.fillStyle='#3b82f6';g.fillRect(426+w,352,2,26);}
  const press=seg(p,.66,.74), done=p>.74;
  box(g,400,412,480,56,14,done?'#3b82f6':'#1d4ed8',null);
  tx(g,done?'✓  Espace Direction ouvert':'Continuer',640,447+(press>0&&press<1?2:0),19,'#04231C',800,'center');
  ['Créer mon établissement',"J'ai le code de mon établissement",'QR Code inscription'].forEach((t,i)=>{
    const k2=ease(seg(p,.3+i*.08,.6+i*.08));g.save();g.globalAlpha=k2;
    box(g,400+i*160,492,150,40,12,'rgba(255,255,255,.05)','rgba(255,255,255,.14)');
    tx(g,t,475+i*160,517,11,'#9FB2CC',700,'center');g.restore();
  });
  g.restore();
}
function sEleves(p){
  bg(g);chrome(g,'Élèves inscrits','Élèves');
  const stats=[[148,'Élèves'],[1142,'Cours'],[104,'Enseignants'],[13,'Niveaux']];
  stats.forEach((s,i)=>{
    const k=ease(seg(p,i*.05,.3+i*.05)); if(k<=0)return;
    const x=290+i*230;g.save();g.globalAlpha=k;
    box(g,x,172,210,84,14,'rgba(255,255,255,.05)','rgba(255,255,255,.1)');
    tx(g,Math.round(s[0]*k).toLocaleString('fr-FR'),x+18,214,30,'#3b82f6',800);
    tx(g,s[1],x+18,238,13,'#9FB2CC',600);g.restore();
  });
  box(g,290,278,640,44,12,'rgba(255,255,255,.05)','rgba(255,255,255,.1)');
  tx(g,'🔍  Rechercher un élève…',308,306,14,'#9FB2CC',600);
  const kb=ease(seg(p,.15,.35));g.save();g.globalAlpha=kb;
  box(g,950,278,250,44,12,'#1d4ed8',null);tx(g,'+  Inscrire un élève',1075,306,15,'#04231C',800,'center');g.restore();
  ELEVES.forEach((e,i)=>{
    const k=ease(seg(p,.25+i*.08,.5+i*.08)); if(k<=0)return;
    const y=330+i*48;g.save();g.globalAlpha=k;g.translate(18*(1-k),0);
    box(g,290,y,640,42,12,'rgba(255,255,255,.04)',null);
    avatar(g,316,y+21,14,e[0],e[2],1);
    tx(g,e[0],344,y+27,15,'#E8EFF9',700);
    box(g,790,y+9,120,24,12,'rgba(56,189,248,.15)',null);
    tx(g,e[1],850,y+26,12,'#38bdf8',800,'center');
    tx(g,'Fiche ▸',905,y+27,12,'#9FB2CC',700,'right');g.restore();
  });
  const kf=ease(seg(p,.6,.9));
  if(kf>0){
    g.save();g.globalAlpha=kf;g.translate(0,20*(1-kf));
    box(g,950,330,250,262,16,'rgba(29,78,216,.08)','rgba(29,78,216,.35)');
    avatar(g,1075,382,32,'Amine B.','#3b82f6',1);
    tx(g,'Amine B.',1075,438,19,'#E8EFF9',800,'center');
    tx(g,'7e année · Cycle base',1075,460,13,'#9FB2CC',600,'center');
    ['📷 Photo de profil','👪 Contact parent','📊 Notes & présence','💳 Situation des frais'].forEach((t,i)=>{
      tx(g,t,978,492+i*26,13,'#9FB2CC',600);
    });
    g.restore();
  }
}
function sPres(p){
  bg(g);chrome(g,'Présence du jour — Lundi','Présence');
  tx(g,'6 classes · 148 élèves',290,178,14,'#9FB2CC',600);
  const cols=12,rows=6;
  for(let r=0;r<rows;r++){
    const y=210+r*62;
    tx(g,ELEVES[r][0],290,y+26,13,'#9FB2CC',600);
    for(let c2=0;c2<cols;c2++){
      const idx=r*cols+c2, k=ease(seg(p,.08+idx*.006,.2+idx*.006)); if(k<=0)continue;
      const x=430+c2*36, absent=(idx===27), late=(idx===14||idx===46);
      const col=absent?'rgba(225,29,72,.22)':late?'rgba(245,158,11,.22)':'rgba(29,78,216,.28)';
      const bd=absent?'#e11d48':late?'#f59e0b':'#3b82f6';
      g.save();g.globalAlpha=k;box(g,x,y,30,30,8,col,bd);
      tx(g,absent?'✕':late?'R':'✓',x+15,y+21,14,bd,800,'center');g.restore();
    }
  }
  const k=ease(seg(p,.55,.95));
  box(g,900,210,300,220,16,'rgba(255,255,255,.05)','rgba(255,255,255,.1)');
  tx(g,'Taux de présence',924,244,15,'#9FB2CC',700);
  const val=Math.round(96*k);
  g.lineCap='round';g.lineWidth=13;
  g.beginPath();g.arc(1050,330,58,0,7);g.strokeStyle='rgba(255,255,255,.07)';g.stroke();
  g.beginPath();g.arc(1050,330,58,-Math.PI/2,-Math.PI/2+Math.PI*2*(val/100));g.strokeStyle='#3b82f6';g.stroke();
  tx(g,val+' %',1050,340,30,'#E8EFF9',800,'center');
  tx(g,'142 présents · 6 absents',1050,410,13,'#9FB2CC',600,'center');
  box(g,900,442,300,158,16,'rgba(255,255,255,.05)','rgba(255,255,255,.1)');
  tx(g,'Emploi du temps',924,474,15,'#9FB2CC',700);
  ['08:00  Mathématiques','10:00  Physique','13:00  Français'].forEach((t,i)=>{
    const k2=ease(seg(p,.6+i*.08,.85+i*.08));g.save();g.globalAlpha=k2;
    box(g,924,488+i*36,252,30,9,'rgba(56,189,248,.12)',null);
    tx(g,t,938,508+i*36,13,'#38bdf8',700);g.restore();
  });
}
function sNotes(p){
  bg(g);chrome(g,'Notes & bulletins — Trimestre 1','Notes');
  const mat=[['Mathématiques',14,16],['Physique',13,15],['Français',12,14],['Arabe',16,17],['Histoire-Géo',15,13]];
  tx(g,'Matière',300,192,13,'#9FB2CC',700);tx(g,'Devoir',640,192,13,'#9FB2CC',700,'center');
  tx(g,'Composition',760,192,13,'#9FB2CC',700,'center');tx(g,'Moyenne',880,192,13,'#9FB2CC',700,'center');
  mat.forEach((m,i)=>{
    const k=ease(seg(p,.05+i*.09,.3+i*.09)); if(k<=0)return;
    const y=210+i*60;g.save();g.globalAlpha=k;
    box(g,290,y,650,50,12,'rgba(255,255,255,.04)',null);
    tx(g,m[0],308,y+31,15,'#E8EFF9',700);
    [m[1],m[2]].forEach((v,j)=>{
      const kv=ease(seg(p,.18+i*.09+j*.05,.42+i*.09+j*.05));
      tx(g,(v*kv).toFixed(2).replace('.',','),640+j*120,y+31,16,'#38bdf8',800,'center');
    });
    const km=ease(seg(p,.3+i*.09,.55+i*.09));
    tx(g,((m[1]+m[2])/2*km).toFixed(2).replace('.',','),880,y+31,17,'#3b82f6',800,'center');
    g.restore();
  });
  const kg=ease(seg(p,.5,.75));
  box(g,290,522,650,86,14,'rgba(29,78,216,.14)','rgba(29,78,216,.4)');
  tx(g,'Moyenne générale',312,556,15,'#9FB2CC',700);
  tx(g,(14.75*kg).toFixed(2).replace('.',',')+' / 20',312,590,30,'#3b82f6',800);
  tx(g,'Rang : 3e / 32',920,575,15,'#9FB2CC',700,'right');
  const kp=ease(seg(p,.6,1));
  if(kp>0){
    g.save();g.globalAlpha=kp;g.translate(0,40*(1-kp));
    box(g,970,196,230,300,14,'#F7FAFC',null);
    tx(g,'BULLETIN · T1',1085,232,15,'#0B1220',800,'center');
    tx(g,'Amine B. — 7e année',1085,254,11,'#475569',600,'center');
    for(let i=0;i<7;i++){g.fillStyle='#CBD5E1';g.fillRect(994,272+i*22,182*(i%2?.7:1),7);}
    box(g,994,432,182,36,8,'#1d4ed8',null);
    tx(g,'Moyenne 14,75',1085,456,14,'#04231C',800,'center');
    g.restore();
    const kd=ease(seg(p,.8,1));g.save();g.globalAlpha=kd;
    box(g,970,516,230,52,12,'#1d4ed8',null);
    tx(g,'⬇  Bulletin PDF',1085,548,16,'#04231C',800,'center');g.restore();
  }
}
function sFrais(p){
  bg(g);chrome(g,'Frais & mensualités','Frais');
  const mois=[['Octobre',true],['Novembre',true],['Décembre',true],['Janvier',false],['Février',false]];
  mois.forEach((m,i)=>{
    const k=ease(seg(p,.05+i*.08,.3+i*.08)); if(k<=0)return;
    const y=182+i*62;g.save();g.globalAlpha=k;
    box(g,290,y,600,52,12,'rgba(255,255,255,.04)',null);
    tx(g,m[0]+' · 350 DT',310,y+32,15,'#E8EFF9',700);
    box(g,740,y+12,130,28,14,m[1]?'rgba(29,78,216,.2)':'rgba(245,158,11,.18)',null);
    tx(g,m[1]?'Payé ✓':'En attente',805,y+31,12,m[1]?'#3b82f6':'#f59e0b',800,'center');
    g.restore();
  });
  const k=ease(seg(p,.4,.8));
  box(g,290,496,600,104,14,'rgba(255,255,255,.05)','rgba(255,255,255,.1)');
  tx(g,'Taux de recouvrement',310,528,14,'#9FB2CC',700);
  tx(g,Math.round(82*k)+' %',870,528,16,'#3b82f6',800,'right');
  box(g,310,542,560,14,7,'rgba(255,255,255,.08)',null);
  box(g,310,542,560*.82*k,14,7,'#1d4ed8',null);
  tx(g,'Relances automatiques activées',310,582,13,'#9FB2CC',600);
  const kt=ease(seg(p,.55,.9));
  if(kt>0){
    g.save();g.globalAlpha=kt;g.translate(30*(1-kt),0);
    box(g,920,200,280,150,16,'rgba(56,189,248,.12)','rgba(56,189,248,.4)');
    tx(g,'✈  Telegram',944,232,15,'#38bdf8',800);
    tx(g,'Quittance envoyée au parent',944,258,13,'#9FB2CC',600);
    box(g,944,272,232,58,10,'rgba(255,255,255,.07)',null);
    tx(g,'🧾 Reçu · Décembre',958,296,13,'#E8EFF9',700);
    tx(g,'350 DT — Payé ✅',958,318,13,'#3b82f6',700);
    g.restore();
    const kr=ease(seg(p,.72,1));g.save();g.globalAlpha=kr;
    box(g,920,380,280,120,16,'rgba(245,158,11,.1)','rgba(245,158,11,.35)');
    tx(g,'🔁 Relance automatique',944,412,14,'#f59e0b',800);
    tx(g,'2 mensualités en attente',944,438,13,'#9FB2CC',600);
    tx(g,'Rappel envoyé aux parents',944,466,13,'#9FB2CC',600);
    g.restore();
  }
}
function sNotif(p){
  bg(g);
  box(g,120,60,330,545,34,'#0F1B2D','rgba(255,255,255,.16)');
  box(g,235,76,100,16,8,'#0B1220',null);
  tx(g,'Espace parent',285,128,17,'#E8EFF9',800,'center');
  const notes=[['📊','Nouvelle note','Mathématiques : 15/20','#3b82f6'],
               ['⚠️','Absence signalée','Séance de physique · 10h','#f59e0b'],
               ['📝','Examen trimestriel','Dimanche 9h00 · Salle 3','#38bdf8'],
               ['📚','Nouveau cours PDF','Chapitre 4 — Fractions','#A78BFA']];
  notes.forEach((n,i)=>{
    const k=ease(seg(p,.08+i*.14,.34+i*.14)); if(k<=0)return;
    const y=152+i*106;g.save();g.globalAlpha=k;g.translate(0,26*(1-k));
    box(g,144,y,282,92,14,'rgba(255,255,255,.06)','rgba(255,255,255,.1)');
    tx(g,n[0],166,y+34,20,n[3],700);
    tx(g,n[1],200,y+32,14,'#E8EFF9',800);
    tx(g,n[2],166,y+60,12,'#9FB2CC',600);
    tx(g,'à l\'instant',166,y+82,11,n[3],700);g.restore();
  });
  tx(g,'Notifications ciblées',560,180,34,'#E8EFF9',800);
  tx(g,'Chacun reçoit ce qui le concerne.',560,216,18,'#9FB2CC',600);
  const roles=[['👪','Parents','absences, notes, frais'],['🎒','Élèves','cours, examens, résultats'],['🧑‍🏫','Enseignants','emploi du temps, événements']];
  roles.forEach((r,i)=>{
    const k=ease(seg(p,.25+i*.14,.55+i*.14)); if(k<=0)return;
    const y=252+i*116;g.save();g.globalAlpha=k;g.translate(30*(1-k),0);
    box(g,560,y,620,98,16,'rgba(255,255,255,.05)','rgba(29,78,216,.3)');
    tx(g,r[0],596,y+58,30,'#3b82f6',700);
    tx(g,r[1],650,y+44,20,'#E8EFF9',800);
    tx(g,r[2],650,y+72,14,'#9FB2CC',600);
    const pulse=(Math.sin((p*6+i)*2)+1)/2;
    g.beginPath();g.arc(1140,y+49,7+3*pulse,0,7);g.fillStyle='rgba(59,130,246,'+(.35+.5*pulse)+')';g.fill();
    g.restore();
  });
}
function sCta(p){
  bg(g);
  const k=ease(seg(p,0,.35));
  g.save();g.globalAlpha=k;
  logoMark(g,W/2-42,64,84,84,22);
  tx(g,'Créez votre établissement',W/2,214,46,'#E8EFF9',800,'center');
  tx(g,'en quelques minutes, depuis votre navigateur.',W/2,252,21,'#9FB2CC',600,'center');
  g.restore();
  const k2=ease(seg(p,.25,.6));g.save();g.globalAlpha=k2;
  box(g,W/2-300,288,600,62,31,'rgba(29,78,216,.15)','rgba(29,78,216,.55)');
  tx(g,'rahma-academy.pages.dev',W/2,328,27,'#3b82f6',800,'center');g.restore();
  ['🚀 Créer mon établissement','📲 Inscrire un élève','🔑 Code établissement'].forEach((t,i)=>{
    const k3=ease(seg(p,.4+i*.1,.7+i*.1)); if(k3<=0)return;
    g.save();g.globalAlpha=k3;const w=300,x=W/2-465+i*315,y=382+18*(1-k3);
    box(g,x,y,w,60,16,i===0?'#1d4ed8':'rgba(255,255,255,.06)',i===0?null:'rgba(255,255,255,.16)');
    tx(g,t,x+w/2,y+38,17,i===0?'#04231C':'#E8EFF9',800,'center');g.restore();
  });
  g.save();g.globalAlpha=ease(seg(p,.6,1));
  tx(g,'Élèves · Présence · Notes · Bulletins PDF · Frais · Notifications',W/2,492,17,'#9FB2CC',600,'center');
  tx(g,'رحمة أكاديمي — سجّل مؤسستك الآن',W/2,530,24,'#f59e0b',700,'center',FA(24));
  g.restore();
}
const DRAW={intro:sIntro,login:sLogin,eleves:sEleves,pres:sPres,notes:sNotes,frais:sFrais,notif:sNotif,cta:sCta};

  function wrapText(c, text, maxW, size, font) {
    c.font = font || F(700, size);
    var words = text.split(' '), lines = [], cur = '';
    words.forEach(function (w) {
      var test = cur ? cur + ' ' + w : w;
      if (c.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else { cur = test; }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  /* ---------- Composition : 16:9 (1280×720) ou 9:16 natif (1080×1920) ----------
     La version verticale n'est PAS un recadrage du paysage : elle recompose ses
     blocs pour l'écran d'un téléphone (logo et titre en haut, capture au centre,
     sous-titres, appel à l'action et adresse en bas). Un simple rognage du 16:9
     aurait coupé les libellés de la maquette et laissé des marges noires. */
  var VERT_W = 1080, VERT_H = 1920, VERT_VB = 800;

  function compose(i, p) {
    var s = SCENES[i];
    if (st.vert) {
      if (cv.width !== VERT_W) { cv.width = VERT_W; cv.height = VERT_H; }
      var gr = ctx.createLinearGradient(0, 0, VERT_W, VERT_H);
      gr.addColorStop(0, '#0B1526'); gr.addColorStop(1, '#0A1A2A');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, VERT_W, VERT_H);
      var r = ctx.createRadialGradient(540, 240, 30, 540, 240, 760);
      r.addColorStop(0, 'rgba(29,78,216,.28)'); r.addColorStop(1, 'rgba(29,78,216,0)');
      ctx.fillStyle = r; ctx.fillRect(0, 0, VERT_W, 1000);
      logoMark(ctx, 480, 96, 120, 120, 30);
      tx(ctx, 'RAHMA ACADEMY', 540, 286, 54, '#E8EFF9', 800, 'center');
      tx(ctx, 'Gérez votre centre de formation', 540, 330, 27, '#9FB2CC', 600, 'center');
      ctx.save(); rr(ctx, 30, 380, 1020, 574, 24); ctx.clip();
      ctx.drawImage(sc, 30, 380, 1020, 574); ctx.restore();
      box(ctx, 30, 380, 1020, 574, 24, null, 'rgba(255,255,255,.16)');
      var lines = wrapText(ctx, s.sub, 940, 34);
      lines.forEach(function (l, k) { tx(ctx, l, 540, VERT_VB + 40 + k * 44, 34, '#E8EFF9', 800, 'center'); });
      tx(ctx, s.ar, 540, VERT_VB + 40 + lines.length * 44 + 50, 30, '#f59e0b', 700, 'center', FA(30));
      ctx.save(); rr(ctx, 90, 1236, 900, 92, 46); ctx.clip();
      var cg = ctx.createLinearGradient(90, 1236, 990, 1328);
      cg.addColorStop(0, '#f59e0b'); cg.addColorStop(1, '#d97706');
      ctx.fillStyle = cg; ctx.fillRect(90, 1236, 900, 92); ctx.restore();
      tx(ctx, 'Créez votre établissement', 540, 1296, 33, '#1a1206', 800, 'center');
      tx(ctx, 'rahma-academy.pages.dev', 540, 1400, 36, '#3b82f6', 800, 'center');
      tx(ctx, 'Élèves · Présence · Notes · PDF · Frais', 540, 1450, 23, '#9FB2CC', 600, 'center');
    } else {
      if (cv.width !== 1280) { cv.width = 1280; cv.height = 720; }
      ctx.drawImage(sc, 0, 0);
      var grd = ctx.createLinearGradient(0, 600, 0, 720);
      grd.addColorStop(0, 'rgba(6,12,22,0)'); grd.addColorStop(.5, 'rgba(6,12,22,.9)'); grd.addColorStop(1, 'rgba(6,12,22,.98)');
      ctx.fillStyle = grd; ctx.fillRect(0, 600, 1280, 120);
      tx(ctx, s.sub, 640, 668, 24, '#E8EFF9', 800, 'center');
      tx(ctx, s.ar, 640, 702, 20, '#f59e0b', 700, 'center', FA(20));
      box(ctx, 40, 40, 150, 36, 18, 'rgba(0,0,0,.45)', 'rgba(255,255,255,.15)');
      tx(ctx, '● DÉMO', 115, 64, 14, '#3b82f6', 800, 'center');
    }
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(0, cv.height - 6, cv.width * (st.t / DUR), 6);
  }

  function sceneAt(t) { var i = 0; for (var k = 0; k < SCENES.length; k++) { if (t >= SCENES[k].start) i = k; } return i; }

  function render() {
    var i = sceneAt(st.t), s = SCENES[i], p = clamp((st.t - s.start) / s.d, 0, 1);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    DRAW[s.id](p);
    compose(i, p);
    var seek = $('#seek'); if (seek) seek.value = st.t.toFixed(1);
    var tm = $('#time'); if (tm) tm.textContent = fmt(st.t) + ' / ' + fmt(DUR);
    $$('.ch').forEach(function (b, k) { b.classList.toggle('on', k === i); });
    if (i !== st.last) { st.last = i; speak(s.say); }
  }

  function fmt(s) { var m = Math.floor(s / 60), r = Math.floor(s % 60); return m + ':' + (r < 10 ? '0' : '') + r; }

  /* Voix off — deux sources, dans cet ordre.
     1. `PUB_SETUP.voice` : la voix enregistrée (femme, ~30 ans) livrée AVEC le MP4
        tourné. Un fichier par scène, pour que l'audio reste calé même si l'on saute
        un chapitre. Le tableau est fourni par le Worker, donc aucune requête
        supplémentaire et aucun 404 tant que les fichiers n'existent pas.
     2. La synthèse vocale du navigateur (fr-FR) : dépannage uniquement. Elle ne
        part pas dans le fichier exporté et sa qualité varie d'un appareil à
        l'autre. Elle existe pour que la page ne soit jamais muette. */
  var VOICE = { byScene: {}, el: null };
  (function () {
    var list = P.voice || [];
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c && c.scene && c.url) VOICE.byScene[c.scene] = c.url;
    }
  })();

  function speak(text, sceneId) {
    if (!st.voice || !st.play) return;
    var url = sceneId ? VOICE.byScene[sceneId] : null;
    if (url) {
      try {
        if (VOICE.el) { VOICE.el.pause(); }
        VOICE.el = new Audio(url);
        VOICE.el.volume = 1;
        VOICE.el.play().catch(function () {});
        return;
      } catch (e) { /* repli ci-dessous */ }
    }
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR'; u.rate = 1.03; u.pitch = 1;
    var v = speechSynthesis.getVoices().filter(function (vv) { return vv.lang.indexOf('fr') === 0; })[0];
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  function stopVoice() {
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (VOICE.el) { try { VOICE.el.pause(); } catch (e) {} }
  }

  var prev = 0;
  function loop(now) {
    if (st.play && !REAL) {
      var dt = Math.min(.05, (now - prev) / 1000); prev = now;
      st.t += dt;
      if (st.t >= DUR) { st.t = DUR; setPlay(false); if (st.rec) stopRec(); }
      render();
      if (st.rec) {
        drawExport();
        var dl = $('#dl'); if (dl) dl.textContent = '⏺ Enregistrement… ' + Math.round(st.t / DUR * 100) + ' %';
      }
    } else { prev = now; }
    requestAnimationFrame(loop);
  }

  function setPlay(v) {
    st.play = v;
    var pl = $('#play'); if (pl) pl.textContent = v ? '❚❚' : '▶';
    var bp = $('#bigplay'); if (bp) bp.classList.toggle('hide', v);
    if (!v) stopVoice();
    if (v) { prev = performance.now(); if (st.t >= DUR) st.t = 0; }
  }

  /* ---------- Commandes (toutes optionnelles : /reel en masque certaines) ---------- */
  function on(sel, ev, fn) { var e = $(sel); if (e) e.addEventListener(ev, fn); }

  cv.addEventListener('click', function () { if (!REAL) setPlay(!st.play); });
  on('#play', 'click', function () { setPlay(!st.play); });
  on('#bigplay', 'click', function () { setPlay(true); });
  on('#restart', 'click', function () { st.t = 0; st.last = -1; render(); setPlay(true); });
  on('#seek', 'input', function (e) { st.t = +e.target.value; st.last = -1; stopVoice(); render(); });
  on('#voice', 'click', function (e) {
    st.voice = !st.voice; e.currentTarget.classList.toggle('on', st.voice);
    e.currentTarget.textContent = st.voice ? '🔊' : '🔇';
    if (!st.voice) stopVoice(); else speak(SCENES[sceneAt(st.t)].say, SCENES[sceneAt(st.t)].id);
  });
  on('#ratio', 'click', function (e) {
    if (st.rec) return;
    st.vert = !st.vert; e.currentTarget.classList.toggle('on', st.vert);
    var stage = $('#stage'); if (stage) stage.classList.toggle('vert', st.vert);
    syncUrl(); render();
  });
  on('#full', 'click', function () {
    var s = $('#stage');
    if (!s) return;
    if (s.requestFullscreen) s.requestFullscreen();
  });

  var seekEl = $('#seek'); if (seekEl) seekEl.max = DUR;

  /* Chapitres + script : construits ici, une seule fois, pour les deux pages. */
  SCENES.forEach(function (s, i) {
    var host = $('#chapters');
    if (host) {
      var b = document.createElement('button');
      b.className = 'ch'; b.type = 'button'; b.textContent = s.ch;
      b.addEventListener('click', function () { st.t = s.start; st.last = -1; render(); setPlay(true); });
      host.appendChild(b);
    }
    var ol = $('#script');
    if (ol) {
      var li = document.createElement('li');
      li.innerHTML = '<b>' + fmt(s.start) + ' → ' + fmt(s.start + s.d) + ' · ' + s.ch + '</b> — ' + s.say;
      ol.appendChild(li);
    }
  });

  /* ---------- Vraie vidéo MP4 tournée ----------
     Le Worker indique si le fichier est présent (`videoH` / `videoV`). S'il l'est,
     la balise prend le dessus, les commandes de l'animation se masquent et le
     rendu canvas s'arrête (aucun CPU gaspillé en arrière-plan). Sinon, `error`
     laisse l'animation visible : rien à modifier le jour du dépôt du fichier. */
  function mountReal() {
    var v = $('#realVideo'); if (!v) return false;
    var src = st.vert ? P.videoV : P.videoH;
    if (!src) { v.hidden = true; return false; }
    v.addEventListener('error', function () {
      v.hidden = true;
      var pl = $('#player') || document.querySelector('.player');
      if (pl) pl.classList.remove('real');
      REAL = false;
    });
    v.addEventListener('loadedmetadata', function () {
      v.hidden = false; REAL = true;
      var pl = $('#player') || document.querySelector('.player');
      if (pl) pl.classList.add('real');
      var stage = $('#stage'); if (stage) stage.classList.toggle('vert', !!st.vert);
      setPlay(false);
      cv.style.display = 'none';
      var bp = $('#bigplay'); if (bp) bp.style.display = 'none';
      // Le MP4 officiel remplace l'enregistrement du canvas : on propose son
      // téléchargement direct plutôt qu'un nouvel export de l'animation.
      var dm = $('#dlmp4');
      if (dm) { dm.href = src; dm.setAttribute('download', ''); dm.hidden = false; }
      var dl = $('#dl'), png = $('#png');
      if (dl) dl.style.display = 'none';
      if (png) png.style.display = 'none';
    });
    v.src = src;
    return true;
  }

  /* ---------- Export WebM : HD ou 2K, dans le format affiché ----------
     `ec` est un canvas dédié à la taille de sortie : le rendu 1080×1920 est
     rééchantillonné vers 1440×2560 pour le 2K vertical, sans relancer toutes les
     scènes. Le débit est relevé en 2K, sinon le texte fin devient illisible. */
  var REAL = false, recorder = null, chunks = [], ec = null, ectx = null;

  function targetSize() {
    var q = $('#qual'); var q2k = q && q.value === '2k';
    if (q2k) return st.vert ? [1440, 2560] : [2560, 1440];
    return st.vert ? [1080, 1920] : [1920, 1080];
  }
  function ensureExport() {
    var t = targetSize();
    if (!ec) { ec = document.createElement('canvas'); ectx = ec.getContext('2d'); }
    if (ec.width !== t[0] || ec.height !== t[1]) { ec.width = t[0]; ec.height = t[1]; }
  }
  function drawExport() {
    if (!ec) return;
    ectx.setTransform(1, 0, 0, 1, 0, 0);
    ectx.fillStyle = '#000612'; ectx.fillRect(0, 0, ec.width, ec.height);
    ectx.imageSmoothingQuality = 'high';
    ectx.drawImage(cv, 0, 0, cv.width, cv.height, 0, 0, ec.width, ec.height);
  }
  function stopRec() { if (recorder && recorder.state !== 'inactive') recorder.stop(); }

  on('#dl', 'click', function () {
    if (st.rec || REAL) return;
    if (!window.MediaRecorder || !cv.captureStream) {
      alert("Votre navigateur ne permet pas l'export vidéo. Utilisez Chrome ou Edge sur ordinateur.");
      return;
    }
    var types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    var mime = ''; for (var i = 0; i < types.length; i++) { if (MediaRecorder.isTypeSupported(types[i])) { mime = types[i]; break; } }
    if (!mime) { alert('Export non supporté par ce navigateur.'); return; }
    ensureExport();
    chunks = [];
    var t = targetSize(), bits = t[0] >= 1440 ? 24000000 : 8000000;
    recorder = new MediaRecorder(ec.captureStream(30), { mimeType: mime, videoBitsPerSecond: bits });
    recorder.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = function () {
      st.rec = false;
      var dl = $('#dl'); if (dl) dl.textContent = '⬇ Télécharger la vidéo (WebM)';
      var blob = new Blob(chunks, { type: 'video/webm' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'rahma-academy-' + (st.vert ? '9x16' : '16x9') + '-' + t[0] + 'x' + t[1] + '.webm';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    };
    st.rec = true; st.t = 0; st.last = -1; recorder.start(200); setPlay(true);
    var d = $('#dl'); if (d) d.textContent = '⏺ Enregistrement… 0 %';
  });

  on('#png', 'click', function () {
    var a = document.createElement('a'); a.href = cv.toDataURL('image/png');
    a.download = 'rahma-academy-affiche-' + (st.vert ? '9x16' : '16x9') + '.png';
    document.body.appendChild(a); a.click(); a.remove();
  });

  /* ---------- Format dans l'URL ----------
     `/reel` s'ouvre en 9:16 ; `?vert=1` force le vertical sur `/pub` et
     `?vert=0` force le paysage sur `/reel`. L'URL reste partageable telle quelle,
     ce qui compte pour un lien envoyé sur WhatsApp. */
  function syncUrl() {
    try {
      var u = new URL(location.href);
      if (st.vert) u.searchParams.set('vert', '1'); else u.searchParams.delete('vert');
      history.replaceState(null, '', u.toString());
    } catch (e) {}
  }

  /* ---------- Démarrage ---------- */
  var qs = new URLSearchParams(location.search);
  st.vert = !!P.defaultVert;
  if (qs.has('vert')) st.vert = qs.get('vert') === '1';
  if (st.vert) {
    var stage0 = $('#stage'); if (stage0) stage0.classList.add('vert');
    var rb = $('#ratio'); if (rb) rb.classList.add('on');
    cv.width = VERT_W; cv.height = VERT_H;
  }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
    mountReal();
    if (!REAL) render();
    requestAnimationFrame(loop);
    if (!reduce && !REAL) {
      var vio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting && !st.play && st.t < DUR && !st.rec) setPlay(true);
          else if (!e.isIntersecting && st.play && !st.rec) setPlay(false);
        });
      }, { threshold: .4 });
      var stg = $('#stage'); if (stg) vio.observe(stg);
    }
  });
})();
