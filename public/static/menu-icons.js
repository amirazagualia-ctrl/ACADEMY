/* F88 — Pack d'icônes de menu « bonbon 3D » (armourabi).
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

  var DEFS = "<linearGradient id=\"g-blue\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7fd4ff\"/><stop offset=\"1\" stop-color=\"#2f8cf0\"/></linearGradient><linearGradient id=\"g-red\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ff9a8f\"/><stop offset=\"1\" stop-color=\"#ef5350\"/></linearGradient><linearGradient id=\"g-orange\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffc47a\"/><stop offset=\"1\" stop-color=\"#f08a24\"/></linearGradient><linearGradient id=\"g-purple\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#b9a2ff\"/><stop offset=\"1\" stop-color=\"#7a58e8\"/></linearGradient><linearGradient id=\"g-teal\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#6fe6d8\"/><stop offset=\"1\" stop-color=\"#14b3a2\"/></linearGradient><linearGradient id=\"g-green\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#5fe0b0\"/><stop offset=\"1\" stop-color=\"#12a979\"/></linearGradient><linearGradient id=\"g-yellow\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffe27a\"/><stop offset=\"1\" stop-color=\"#f5b400\"/></linearGradient>";

  var ICONS = {
  'eleve': "<g class=\"k-bob\"><path d=\"M32 12 5 25l27 13 27-13z\" fill=\"url(#g-blue)\"/><path d=\"M16 33v10c0 5 7 9 16 9s16-4 16-9V33l-16 7z\" fill=\"url(#g-blue)\" opacity=\".8\"/><path d=\"M54 26v15\" stroke=\"#f5b400\" stroke-width=\"2.5\" stroke-linecap=\"round\"/><circle class=\"k-wig\" cx=\"54\" cy=\"44\" r=\"3.5\" fill=\"#f5b400\"/></g><g transform=\"translate(52 9) scale(0.9)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g><g transform=\"translate(10 50) scale(0.6)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'parent': "<g class=\"k-pul\"><circle cx=\"24\" cy=\"24\" r=\"8\" fill=\"url(#g-red)\"/><path d=\"M8 50c0-10 7-16 16-16s16 6 16 16z\" fill=\"url(#g-red)\"/><circle cx=\"44\" cy=\"27\" r=\"6.5\" fill=\"url(#g-orange)\"/><path d=\"M33 52c0-8 5-13 11-13s11 5 11 13z\" fill=\"url(#g-orange)\"/></g><path class=\"k-bob\" d=\"M34 14c-2-4-7-1-4 2.5L34 21l4-4.5c3-3.5-2-6.5-4-2.5z\" fill=\"#ff6b81\"/><g transform=\"translate(55 10) scale(0.8)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'prof': "<g class=\"k-tilt\"><rect x=\"7\" y=\"9\" width=\"50\" height=\"35\" rx=\"8\" fill=\"url(#g-purple)\"/><rect x=\"12\" y=\"14\" width=\"40\" height=\"25\" rx=\"4\" fill=\"#fff\" opacity=\".22\"/><path class=\"k-draw\" pathLength=\"60\" d=\"M17 34l9-9 7 6 12-13\" stroke-width=\"3.5\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path d=\"M32 44v8M22 55l10-6 10 6\" stroke=\"#7a58e8\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/></g><g transform=\"translate(56 8) scale(0.8)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'facebook': "<g class=\"k-pul\"><circle cx=\"32\" cy=\"32\" r=\"23\" fill=\"url(#g-blue)\"/><path d=\"M35 49V35h4.5l1-5.5H35v-3c0-1.600.700-2.700 2.800-2.700H41v-5c-.5-.1-2.200-.3-4.100-.3-4.300 0-7.200 2.600-7.200 7.400v3.600H25V35h4.700v14z\" fill=\"#fff\"/></g><g transform=\"translate(56 8) scale(0.7)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'instagram': "<g class=\"k-wig\"><rect x=\"9\" y=\"9\" width=\"46\" height=\"46\" rx=\"14\" fill=\"url(#g-purple)\"/><circle cx=\"32\" cy=\"32\" r=\"9.5\" stroke-width=\"4\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><circle cx=\"43\" cy=\"21\" r=\"2.8\" fill=\"#fff\"/></g><g transform=\"translate(58 8) scale(0.7)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'tiktok': "<g class=\"k-wig\"><rect x=\"9\" y=\"9\" width=\"46\" height=\"46\" rx=\"14\" fill=\"url(#g-teal)\"/><path d=\"M34 19v18a6 6 0 1 1-6-6M34 19c1 5 4 8 9 8.500\" stroke-width=\"4.500\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/></g><g transform=\"translate(58 8) scale(0.7)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'youtube': "<rect x=\"6\" y=\"14\" width=\"52\" height=\"36\" rx=\"11\" fill=\"url(#g-red)\"/><path class=\"k-pul\" d=\"M27 23v18l15-9z\" fill=\"#fff\"/><g transform=\"translate(56 10) scale(0.7)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'ami': "<g class=\"k-pul\"><circle cx=\"24\" cy=\"24\" r=\"8\" fill=\"url(#g-green)\"/><path d=\"M8 50c0-10 7-16 16-16s16 6 16 16z\" fill=\"url(#g-green)\"/><circle cx=\"44\" cy=\"27\" r=\"6.5\" fill=\"url(#g-teal)\"/><path d=\"M33 52c0-8 5-13 11-13s11 5 11 13z\" fill=\"url(#g-teal)\"/></g><g transform=\"translate(55 10) scale(0.8)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'ecole': "<g class=\"k-bob\"><path d=\"M32 12 5 25l27 13 27-13z\" fill=\"url(#g-yellow)\"/><path d=\"M16 33v10c0 5 7 9 16 9s16-4 16-9V33l-16 7z\" fill=\"url(#g-yellow)\" opacity=\".8\"/><path d=\"M54 26v15\" stroke=\"#ef5350\" stroke-width=\"2.5\" stroke-linecap=\"round\"/><circle class=\"k-wig\" cx=\"54\" cy=\"44\" r=\"3.5\" fill=\"#ef5350\"/></g><g transform=\"translate(52 9) scale(0.9)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g><g transform=\"translate(10 50) scale(0.6)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'web': "<g class=\"k-wig\"><circle cx=\"27\" cy=\"27\" r=\"16\" fill=\"#fff\" fill-opacity=\".4\" stroke=\"url(#g-blue)\" stroke-width=\"7\"/><path d=\"M39 39l14 14\" stroke=\"url(#g-blue)\" stroke-width=\"8\" stroke-linecap=\"round\"/><path d=\"M18 24a10 10 0 0 1 8-8\" stroke-width=\"3\" opacity=\".85\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/></g><g transform=\"translate(54 12) scale(0.8)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'autre': "<circle cx=\"32\" cy=\"32\" r=\"23\" fill=\"url(#g-purple)\"/><circle class=\"k-bob\" cx=\"21\" cy=\"32\" r=\"3.5\" fill=\"#fff\"/><circle class=\"k-bob\" style=\"--d:.15s\" cx=\"32\" cy=\"32\" r=\"3.5\" fill=\"#fff\"/><circle class=\"k-bob\" style=\"--d:.3s\" cx=\"43\" cy=\"32\" r=\"3.5\" fill=\"#fff\"/><g transform=\"translate(56 8) scale(0.7)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'accueil': "<rect class=\"k-pul\" x=\"8\" y=\"8\" width=\"22\" height=\"22\" rx=\"7\" fill=\"url(#g-green)\"/><rect class=\"k-pul\" style=\"--d:.1s\" x=\"34\" y=\"8\" width=\"22\" height=\"22\" rx=\"7\" fill=\"url(#g-blue)\"/><rect class=\"k-pul\" style=\"--d:.2s\" x=\"8\" y=\"34\" width=\"22\" height=\"22\" rx=\"7\" fill=\"url(#g-orange)\"/><rect class=\"k-pul\" style=\"--d:.3s\" x=\"34\" y=\"34\" width=\"22\" height=\"22\" rx=\"7\" fill=\"url(#g-purple)\"/>",
  'matieres': "<rect x=\"13\" y=\"7\" width=\"38\" height=\"50\" rx=\"8\" fill=\"url(#g-green)\"/><path class=\"k-grx\" d=\"M21 22h22\" stroke-width=\"3.5\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path class=\"k-grx\" style=\"--d:.15s\" d=\"M21 31h22\" stroke-width=\"3.5\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path class=\"k-grx\" style=\"--d:.3s\" d=\"M21 40h13\" stroke-width=\"3.5\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><g transform=\"translate(54 10) scale(0.7)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'direct': "<circle cx=\"32\" cy=\"32\" r=\"23\" fill=\"url(#g-orange)\"/><circle class=\"k-pul\" cx=\"32\" cy=\"32\" r=\"5\" fill=\"#fff\"/><path class=\"k-wave\" d=\"M24 25a10 10 0 0 0 0 14M40 25a10 10 0 0 1 0 14\" stroke-width=\"3.5\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path class=\"k-wave\" style=\"--d:.3s\" d=\"M18 20a18 18 0 0 0 0 24M46 20a18 18 0 0 1 0 24\" stroke-width=\"3.5\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/>",
  'forum': "<g class=\"k-wig\"><path d=\"M10 14a6 6 0 0 1 6-6h32a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6H30L18 54V42h-2a6 6 0 0 1-6-6z\" fill=\"url(#g-orange)\"/></g><circle class=\"k-bob\" cx=\"22\" cy=\"25\" r=\"3\" fill=\"#fff\"/><circle class=\"k-bob\" style=\"--d:.15s\" cx=\"32\" cy=\"25\" r=\"3\" fill=\"#fff\"/><circle class=\"k-bob\" style=\"--d:.3s\" cx=\"42\" cy=\"25\" r=\"3\" fill=\"#fff\"/><g transform=\"translate(56 8) scale(0.7)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'notes': "<rect class=\"k-grw\" x=\"10\" y=\"34\" width=\"12\" height=\"20\" rx=\"4\" fill=\"url(#g-purple)\"/><rect class=\"k-grw\" style=\"--d:.12s\" x=\"26\" y=\"18\" width=\"12\" height=\"36\" rx=\"4\" fill=\"url(#g-purple)\"/><rect class=\"k-grw\" style=\"--d:.24s\" x=\"42\" y=\"27\" width=\"12\" height=\"27\" rx=\"4\" fill=\"url(#g-purple)\"/><g transform=\"translate(50 12) scale(0.8)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'abo': "<g class=\"k-tilt\"><rect x=\"5\" y=\"14\" width=\"54\" height=\"36\" rx=\"9\" fill=\"url(#g-yellow)\"/><rect x=\"5\" y=\"22\" width=\"54\" height=\"8\" fill=\"#d98a00\" opacity=\".5\"/><rect x=\"12\" y=\"38\" width=\"17\" height=\"5\" rx=\"2.5\" fill=\"#fff\" opacity=\".85\"/></g><g transform=\"translate(56 9) scale(0.8)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'ete': "<g class=\"k-spn\"><path d=\"M32 5v8M32 51v8M5 32h8M51 32h8M13 13l5.500 5.500M45.500 45.500L51 51M13 51l5.500-5.500M45.500 18.500L51 13\" stroke=\"#f5a000\" stroke-width=\"4\" stroke-linecap=\"round\"/></g><circle class=\"k-pul\" cx=\"32\" cy=\"32\" r=\"12\" fill=\"url(#g-yellow)\"/>",
  'historique': "<circle cx=\"32\" cy=\"32\" r=\"24\" fill=\"url(#g-blue)\"/><circle cx=\"32\" cy=\"32\" r=\"18\" fill=\"#fff\" opacity=\".92\"/><path d=\"M32 21v11\" stroke=\"#2f8cf0\" stroke-width=\"3.5\" stroke-linecap=\"round\"/><path class=\"k-hand\" d=\"M32 32l8 5\" stroke=\"#2f8cf0\" stroke-width=\"3.5\" stroke-linecap=\"round\"/><circle cx=\"32\" cy=\"32\" r=\"2.5\" fill=\"#2f8cf0\"/>",
  'maths': "<rect x=\"6\" y=\"6\" width=\"52\" height=\"52\" rx=\"16\" fill=\"url(#g-orange)\"/><path d=\"M14 20a14 14 0 0 1 14-8\" stroke=\"#fff\" stroke-opacity=\".55\" stroke-width=\"3\" stroke-linecap=\"round\" fill=\"none\"/><path class=\"k-pul\" d=\"M17 24h30M25 24v16c0 4-1 6-3 7M39 24v16c0 4 2 6 5 6\" stroke-width=\"4.5\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><g transform=\"translate(58 8) scale(0.8)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'sciences': "<rect x=\"6\" y=\"6\" width=\"52\" height=\"52\" rx=\"16\" fill=\"url(#g-teal)\"/><path d=\"M14 20a14 14 0 0 1 14-8\" stroke=\"#fff\" stroke-opacity=\".55\" stroke-width=\"3\" stroke-linecap=\"round\" fill=\"none\"/><g class=\"k-pul\"><circle cx=\"32\" cy=\"27\" r=\"11\" fill=\"#fff\"/><path d=\"M27 38h10v5a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z\" fill=\"#fff\" opacity=\".85\"/></g><g transform=\"translate(58 8) scale(0.8)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'francais': "<rect x=\"6\" y=\"6\" width=\"52\" height=\"52\" rx=\"16\" fill=\"url(#g-blue)\"/><path d=\"M14 20a14 14 0 0 1 14-8\" stroke=\"#fff\" stroke-opacity=\".55\" stroke-width=\"3\" stroke-linecap=\"round\" fill=\"none\"/><path class=\"k-wig\" d=\"M21 42V23h12M21 32h9M38 42V31M38 35c0-4 2-5 6-5\" stroke-width=\"4\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><g transform=\"translate(58 8) scale(0.8)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'anglais': "<rect x=\"6\" y=\"6\" width=\"52\" height=\"52\" rx=\"16\" fill=\"url(#g-red)\"/><path d=\"M14 20a14 14 0 0 1 14-8\" stroke=\"#fff\" stroke-opacity=\".55\" stroke-width=\"3\" stroke-linecap=\"round\" fill=\"none\"/><path class=\"k-wig\" d=\"M32 23H21v19h11M21 32h9M38 42V31M38 36c0-4 2-5 5-5s5 1 5 5v6\" stroke-width=\"4\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><g transform=\"translate(58 8) scale(0.8)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'arabe': "<rect x=\"6\" y=\"6\" width=\"52\" height=\"52\" rx=\"16\" fill=\"url(#g-purple)\"/><path d=\"M14 20a14 14 0 0 1 14-8\" stroke=\"#fff\" stroke-opacity=\".55\" stroke-width=\"3\" stroke-linecap=\"round\" fill=\"none\"/><path class=\"k-wig\" fill=\"#fff\" d=\"M25.7 45.1Q23.5 45.1 21.8 44.3Q20 43.5 19 42Q18 40.6 18 38.8Q18 38.3 18.1 37.5Q18.2 36.6 18.3 35.6Q18.4 34.6 18.6 33.6Q18.7 32.5 18.9 31.5L22.7 32Q22.4 33.7 22.2 35.1Q22 36.4 21.9 37.4Q21.8 38.3 21.8 38.8Q21.8 39.7 22.3 40.4Q22.7 41.1 23.6 41.4Q24.5 41.8 25.7 41.8Q27.1 41.8 27.9 41.4Q28.6 41 29 40.4Q29.3 39.8 29.3 39V26.3H33.1V29.9Q33.8 29.2 34.3 28.5Q35.1 27.8 35.8 27.3Q36.6 26.8 37.5 26.5Q38.5 26.3 39.7 26.3Q41.3 26.3 42.5 26.8Q43.7 27.4 44.5 28.4Q45.2 29.3 45.6 30.6Q46 31.9 46 33.3V38.9H33.1V39Q33.1 40.8 32.2 42.2Q31.2 43.6 29.5 44.3Q27.9 45.1 25.7 45.1ZM33.1 33.5V35.6H42.2V33.3Q42.2 31.9 41.8 31.1Q41.4 30.3 40.8 29.9Q40.1 29.6 39.2 29.6Q38.2 29.6 37.2 30Q36.2 30.5 35.4 31.2Q34.5 31.9 33.8 32.7Q33.4 33.1 33.1 33.5ZM36 24V20.9H39.9V24Z\"/><g transform=\"translate(58 8) scale(0.8)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'coran': "<rect x=\"6\" y=\"6\" width=\"52\" height=\"52\" rx=\"16\" fill=\"url(#g-green)\"/><path d=\"M14 20a14 14 0 0 1 14-8\" stroke=\"#fff\" stroke-opacity=\".55\" stroke-width=\"3\" stroke-linecap=\"round\" fill=\"none\"/><path class=\"k-tilt\" d=\"M38 18a15 15 0 1 0 6 26 14 14 0 1 1-6-26z\" fill=\"#fff\"/><g transform=\"translate(47 25) scale(1)\"><path class=\"sp w\" fill=\"#fff\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'info': "<rect x=\"7\" y=\"9\" width=\"50\" height=\"36\" rx=\"8\" fill=\"url(#g-blue)\"/><path class=\"k-pul\" d=\"M26 21l-7 7 7 7M38 21l7 7-7 7\" stroke-width=\"4\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path d=\"M32 45v8M23 54h18\" stroke=\"#2f8cf0\" stroke-width=\"4\" stroke-linecap=\"round\"/><g transform=\"translate(56 8) scale(0.7)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'cloche': "<g class=\"k-ring\"><path d=\"M32 8c-9 0-15 7-15 16v9l-5 8h40l-5-8v-9c0-9-6-16-15-16z\" fill=\"url(#g-yellow)\"/><path d=\"M25 47a7 7 0 0 0 14 0z\" fill=\"#e99a00\"/></g><g transform=\"translate(54 10) scale(0.8)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'nuit': "<path class=\"k-tilt\" d=\"M44 12a22 22 0 1 0 8 30 18 18 0 0 1-8-30z\" fill=\"url(#g-purple)\"/><g transform=\"translate(50 16) scale(0.9)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g><g transform=\"translate(14 14) scale(0.6)\"><path class=\"sp\" fill=\"#ffd24a\" d=\"M0-6L1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z\"/></g>",
  'presence': "<rect x=\"13\" y=\"9\" width=\"38\" height=\"48\" rx=\"9\" fill=\"url(#g-green)\"/><rect x=\"24\" y=\"4\" width=\"16\" height=\"10\" rx=\"5\" fill=\"url(#g-yellow)\"/><path class=\"k-pul\" d=\"M22 33l8 8 13-15\" stroke-width=\"5.5\" stroke=\"#fff\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/>",
  'carnet': "<rect x=\"8\" y=\"10\" width=\"48\" height=\"34\" rx=\"7\" fill=\"url(#g-purple)\"/><rect x=\"8\" y=\"10\" width=\"48\" height=\"8\" rx=\"7\" fill=\"#fff\" opacity=\".2\"/><path class=\"k-grx\" d=\"M16 26h22\" stroke-width=\"3.5\" stroke=\"#fff\" stroke-linecap=\"round\" fill=\"none\"/><path class=\"k-grx\" style=\"--d:.15s\" d=\"M16 35h14\" stroke-width=\"3.5\" stroke=\"#fff\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M32 44v6M23 56l9-6 9 6\" stroke=\"#7a58e8\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/>",
  'calendrier': "<rect x=\"7\" y=\"13\" width=\"50\" height=\"44\" rx=\"10\" fill=\"url(#g-blue)\"/><path d=\"M7 25h50\" stroke=\"#fff\" stroke-opacity=\".45\" stroke-width=\"3\"/><rect x=\"17\" y=\"6\" width=\"7\" height=\"12\" rx=\"3.5\" fill=\"url(#g-yellow)\"/><rect x=\"40\" y=\"6\" width=\"7\" height=\"12\" rx=\"3.5\" fill=\"url(#g-yellow)\"/><circle class=\"k-pul\" cx=\"22\" cy=\"35\" r=\"4\" fill=\"#fff\" opacity=\".9\"/><circle cx=\"32\" cy=\"35\" r=\"4\" fill=\"#fff\" opacity=\".45\"/><circle cx=\"42\" cy=\"35\" r=\"4\" fill=\"#fff\" opacity=\".9\"/><circle cx=\"22\" cy=\"46\" r=\"4\" fill=\"#fff\" opacity=\".45\"/><circle cx=\"32\" cy=\"46\" r=\"4\" fill=\"#fff\" opacity=\".9\"/>",
  'emploi': "<rect x=\"7\" y=\"11\" width=\"50\" height=\"46\" rx=\"10\" fill=\"url(#g-purple)\"/><path d=\"M7 23h50M24 23v34M41 23v34\" stroke=\"#fff\" stroke-opacity=\".4\" stroke-width=\"2.5\"/><rect class=\"k-grx\" x=\"11\" y=\"28\" width=\"9\" height=\"8\" rx=\"3\" fill=\"#fff\" opacity=\".85\"/><rect class=\"k-grx\" style=\"--d:.12s\" x=\"28\" y=\"28\" width=\"9\" height=\"8\" rx=\"3\" fill=\"#fff\" opacity=\".45\"/><rect class=\"k-grx\" style=\"--d:.24s\" x=\"45\" y=\"39\" width=\"8\" height=\"8\" rx=\"3\" fill=\"#fff\" opacity=\".85\"/>",
  'devoirs': "<path d=\"M12 12a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v40a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z\" fill=\"url(#g-teal)\"/><path d=\"M23 8v50\" stroke=\"#fff\" stroke-opacity=\".45\" stroke-width=\"4\"/><path class=\"k-grx\" d=\"M30 22h13\" stroke-width=\"3.5\" stroke=\"#fff\" stroke-linecap=\"round\" fill=\"none\"/><path class=\"k-grx\" style=\"--d:.15s\" d=\"M30 32h9\" stroke-width=\"3.5\" stroke=\"#fff\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M30 44l4 4 8-9\" stroke-width=\"3.5\" stroke=\"#ffd24a\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/>",
  'devoirnote': "<path d=\"M13 10h26l12 12v32a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z\" fill=\"url(#g-blue)\"/><path d=\"M39 10l12 12H39z\" fill=\"#fff\" opacity=\".5\"/><path class=\"k-draw\" pathLength=\"60\" d=\"M22 42c5-9 9 4 14-3s6 1 9-2\" stroke-width=\"3.5\" stroke=\"#fff\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M22 26h11\" stroke-width=\"3.5\" stroke=\"#fff\" stroke-opacity=\".8\" stroke-linecap=\"round\" fill=\"none\"/>",
  'baguette': "<rect x=\"8\" y=\"38\" width=\"34\" height=\"9\" rx=\"4.5\" transform=\"rotate(-42 25 42)\" fill=\"url(#g-purple)\"/><path class=\"k-pul\" d=\"M46 8l2.6 6.4L55 17l-6.4 2.6L46 26l-2.6-6.4L37 17l6.4-2.6z\" fill=\"url(#g-yellow)\"/><circle cx=\"51\" cy=\"34\" r=\"3\" fill=\"#ffd24a\"/><circle cx=\"17\" cy=\"14\" r=\"2.6\" fill=\"#ffd24a\"/>",
  'certificat': "<circle cx=\"32\" cy=\"26\" r=\"17\" fill=\"url(#g-yellow)\"/><circle cx=\"32\" cy=\"26\" r=\"9\" fill=\"#fff\" opacity=\".85\"/><path class=\"k-bob\" d=\"M22 39l-4 19 14-7 14 7-4-19\" fill=\"url(#g-green)\"/>",
  'medaille': "<path d=\"M20 6h9l3 16-9 3z\" fill=\"url(#g-blue)\"/><path d=\"M44 6h-9l-3 16 9 3z\" fill=\"url(#g-red)\"/><circle cx=\"32\" cy=\"36\" r=\"16\" fill=\"url(#g-yellow)\"/><path class=\"k-pul\" d=\"M32 26l3.2 6.8 7.3 1-5.3 5.3 1.3 7.4L32 42.8l-6.5 3.7 1.3-7.4-5.3-5.3 7.3-1z\" fill=\"#fff\" opacity=\".92\"/>",
  'programme': "<rect x=\"24\" y=\"5\" width=\"16\" height=\"11\" rx=\"4\" fill=\"url(#g-yellow)\"/><rect x=\"4\" y=\"44\" width=\"14\" height=\"12\" rx=\"4\" fill=\"url(#g-green)\"/><rect x=\"25\" y=\"44\" width=\"14\" height=\"12\" rx=\"4\" fill=\"url(#g-green)\"/><rect x=\"46\" y=\"44\" width=\"14\" height=\"12\" rx=\"4\" fill=\"url(#g-green)\"/><path d=\"M32 16v13M11 44v-9h42v9\" stroke=\"url(#g-blue)\" stroke-width=\"3.5\" stroke-linecap=\"round\" fill=\"none\"/>",
  'profil': "<circle cx=\"32\" cy=\"32\" r=\"24\" fill=\"url(#g-blue)\"/><circle class=\"k-pul\" cx=\"32\" cy=\"25\" r=\"8.5\" fill=\"#fff\" opacity=\".95\"/><path d=\"M16 50c2-8 8-12 16-12s14 4 16 12\" stroke=\"#fff\" stroke-width=\"5.5\" stroke-linecap=\"round\" fill=\"none\" opacity=\".9\"/>",
  'reglages': "<circle cx=\"32\" cy=\"32\" r=\"19\" fill=\"none\" stroke=\"url(#g-purple)\" stroke-width=\"8\" stroke-dasharray=\"6 6\"/><circle class=\"k-pul\" cx=\"32\" cy=\"32\" r=\"12\" fill=\"url(#g-purple)\"/><circle cx=\"32\" cy=\"32\" r=\"5\" fill=\"#fff\" opacity=\".9\"/>",
  'jeu': "<path d=\"M20 20h24a12 12 0 0 1 12 12c0 8-4 15-9 15-4 0-6-5-12-5s-8 5-12 5c-5 0-9-7-9-15a12 12 0 0 0 6-12z\" fill=\"url(#g-purple)\"/><circle cx=\"23\" cy=\"31\" r=\"3.4\" fill=\"#fff\" opacity=\".9\"/><circle class=\"k-wig\" cx=\"41\" cy=\"29\" r=\"3\" fill=\"url(#g-yellow)\"/><circle cx=\"46\" cy=\"36\" r=\"3\" fill=\"url(#g-yellow)\"/>",
  'etoile': "<path class=\"k-pul\" d=\"M32 6l7.6 15.8 17.4 2.4-12.6 12.3 3 17.3L32 46l-15.4 7.8 3-17.3L7 24.2l17.4-2.4z\" fill=\"url(#g-yellow)\"/><path d=\"M32 15l4 8.4 9 1.2\" stroke=\"#fff\" stroke-width=\"3\" stroke-linecap=\"round\" fill=\"none\" opacity=\".7\"/>",
  'ecole2': "<path d=\"M32 6l26 13-26 13L6 19z\" fill=\"url(#g-green)\"/><path d=\"M16 28v12c0 6 7 10 16 10s16-4 16-10V28\" stroke=\"url(#g-green)\" stroke-width=\"7\" fill=\"none\"/><rect x=\"16\" y=\"40\" width=\"32\" height=\"14\" rx=\"4\" fill=\"url(#g-green)\" opacity=\".85\"/><circle class=\"k-bob\" cx=\"58\" cy=\"24\" r=\"3.5\" fill=\"url(#g-yellow)\"/>",
  'inscription': "<path d=\"M12 12a4 4 0 0 1 4-4h24l12 12v34a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z\" fill=\"url(#g-green)\"/><path d=\"M40 8l12 12H40z\" fill=\"#fff\" opacity=\".5\"/><path class=\"k-pul\" d=\"M23 34h18M32 25v18\" stroke-width=\"5\" stroke=\"#fff\" stroke-linecap=\"round\" fill=\"none\"/>"
  };

  var ROUTE_ICON = {
  'dashboard': "accueil",
  'students': "eleve",
  'attendance': "presence",
  'notebook': "carnet",
  'gradebook': "notes",
  'analytics': "notes",
  'calendar': "calendrier",
  'timetable': "emploi",
  'homeworks': "devoirs",
  'evaluations': "devoirnote",
  'examwizard': "baguette",
  'bank': "matieres",
  'grades': "etoile",
  'fees': "abo",
  'courses': "matieres",
  'interactive': "jeu",
  'rafiq': "prof",
  'certificates': "certificat",
  'badges': "medaille",
  'registrations': "inscription",
  'teachers': "prof",
  'classes': "ecole2",
  'subjects': "matieres",
  'curriculum': "programme",
  'notifications': "cloche",
  'chat': "forum",
  'parent': "parent",
  'account': "profil",
  'settings': "reglages"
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
