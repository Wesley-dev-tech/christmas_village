// Het elfendorp, tegenover de winterkermis: de speelgoedwerkplaats, de rendierwei, de elfenhuisjes en het sneeuwballenplein op de kermis zelf.
// kermis.js bouwt alles mee en bezorgt het volk: buiten beeld kost het elfendorp niets
import { BUURTVOLK, BUURTELF, bouwBuurt } from './elfenbuurt.js';
import { KOEK, KOEKELF, KOEKVOLK, bouwBakkerij } from './koekjes.js';
import { kleedElfendorp } from './elfensier.js';
import { BANDELF, bouwRolband } from './rolband.js';
import { bouwElfenboom } from './elfenboom.js';
import { fortPlek, FORT, HOEK, SNEEUWMAN, bouwSneeuwman } from './elfensneeuw.js';
const { sin, cos, PI, hypot, atan2, abs, min, max, floor, sqrt } = Math, TAU = PI * 2, HP = PI / 2;
const klem = (x, a, b) => min(b, max(a, x)), meng = (a, b, t) => a + (b - a) * t, glad = (a, b, x) => { const t = klem((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const EG = { aan: true }; // uit tijdens de verhalen die zelf op deze vlakte spelen
const Y1 = .12, VLAK = { x0: -45, x1: -1.7, z0: 44, z1: 78 }, UIT = { x: -66, z: 100 }; // rond de vlakte loopt de sneeuw traag uit in de heuvels
export function elfHoogte(x, z, h) { // h = de hoogte zonder elfendorp. Het dorpje ligt vlak, met zachte sneeuwranden errond
  if (!EG.aan || x < UIT.x || x > VLAK.x1 || z < VLAK.z0 || z > UIT.z) return h; const r = hypot(x, z); if (r < 46.8) return h;
  return meng(h, Y1, glad(46.8, 49.8, r) * glad(UIT.x, -37, x) * (1 - glad(-4.4, -1.7, x)) * glad(44, 49.6, z) * (1 - glad(69, UIT.z, z)));
}

// waar alles staat
const PE = { poort: { x: -4.6, z: 59.6 }, werk: { x: -10.8, z: 52.3 }, huis: [[-21.35, 52.3, -.06, '#b3283a'], [-27.0, 52.4, .24, '#2f7d57'], [-28.6, 56.7, .85, '#2f6fa8']], wei: { x0: -29.2, x1: -18.8, z0: 60.8, z1: 68.6 }, stal: { x: -27.2, z: 64.8 }, boom: { x: -12.2, z: 61.6 }, koek: KOEK, was: [[-24.2, 57.1], [-19.6, 57.5]], fortE: { x: 6.5, z: 64.6 }, fortK: { x: 14.6, z: 65.6 } };
const BANK = { y: .74, z: .72 }, WERKX = [3.75, 2.9, 2.05, .6, -.5, -2.7, -3.8]; // hameren, schilderen en zagen aan de werkbank, en dan de inpaklijn: vullen, sluiten, strikken en nakijken
const LIJN = { x0: 1.7, stap: 1.1, y: BANK.y, z: BANK.z, eind: -4.86, bak: -6.3, bakY: .3 }; // de doos schuift telkens een plaats verder: 1 vullen, 2 sluiten, 3 inpakmachine, 4 strik, 5 nakijken, 6 door het luik naar buiten, de rolband op
const RONDJE = [[-7.2, 58.4], [-10, 57.4], [-14, 57.5], [-16.3, 58.9], [-16.3, 61.3], [-16.1, 63.5], [-15.2, 65.2], [-12.7, 65.8], [-10.3, 65.3], [-8.3, 63.9], [-7.0, 61.8]]; // het rondje van de wandelaars, overal vier meter van de boom: binnenin dansen de elfen

/* ---------- Wie er in het elfendorp is ---------- */
const KIND = (vrouw, s, o = {}) => ({ kind: true, vrouw: !!vrouw, s, ...o }), GROOT = (vrouw, o = {}) => ({ vrouw: !!vrouw, s: vrouw ? .94 : 1.01, ...o });
const W_ = [-10.8, 1.2, 52.8];
export const ELFVOLK = [
  ...BUURTVOLK, // rond de huisjes
  // voor de werkplaats
  ...[[-14.9, 55.05, GROOT(1, { jas: '#8f2430', kapsel: 'lang' })], [-20.9, 46.8, KIND(0, .68, { jas: '#e0a63c' })], [-15.75, 55.35, GROOT(0, { jas: '#27496d', tel: 'pop' })], [-21.5, 46, KIND(1, .7, { jas: '#2f8f63', kapsel: 'staart' })], [-12.6, 55.7, GROOT(1, { jas: '#2f6f73' })], [-10.5, 55.35, KIND(1, .64, { jas: '#e06ab8' })], [-9.05, 55.7, GROOT(0, { jas: '#7c4a35' })], [-8.35, 55.4, KIND(0, .72, { jas: '#3f8fdc' })], [-7.9, 55.9, GROOT(1, { haar: '#d8d6d2', jas: '#6b3f5c', s: .92 })], [-7.2, 55.7, GROOT(0, { haar: '#8f8f92', jas: '#4a5a48' })]].map(([x, z, o], nr) => ({ taak: 'edkijk', nr, plekje: [x, z], naar: nr < 4 ? [-18.1, 1, 49.3] : [W_[0] + (x - W_[0]) * .75, W_[1], W_[2]], ...o })), // de eerste vier staan bij de rolband
  // bij de rendieren: drie kinderen voeren, de anderen kijken
  ...[[-17.75, 62.5, KIND(1, .7, { jas: '#c8324a', haar: '#b98546', kapsel: 'staart' })], [-17.75, 64.2, KIND(0, .66, { jas: '#2f6fb0' })], [-17.75, 66.0, KIND(1, .69, { jas: '#e8c14a' })]].map(([x, z, o], nr) => ({ taak: 'edvoer', nr, plekje: [x, z], ...o })),
  ...[[-17.0, 63.3, GROOT(1, { jas: '#a33b4a', kapsel: 'lang' })], [-17.05, 65.2, GROOT(0, { jas: '#33364f', tel: 'pop' })], [-20.0, 60.24, GROOT(0, { jas: '#2f5d46' })], [-21.2, 60.18, KIND(0, .7, { jas: '#d0752e' })], [-20.6, 60.22, GROOT(1, { jas: '#b98a4a', kapsel: 'staart' })]].map(([x, z, o], i) => ({ taak: i > 1 ? 'edaai' : 'edkijk', nr: 10 + i, plekje: [x, z], naar: [-23, .9, 64.2], ...o })),
  ...KOEKVOLK, // aan de bakkerij
  // aan de huisjes
  ...[[-19.95, 57.2, GROOT(1, { jas: '#3f6f5a' }), [-23.2, 1.1, 56]], [-20.35, 57.75, KIND(1, .63, { jas: '#5b56b8' }), [-23.2, .9, 56]]].map(([x, z, o, naar], i) => ({ taak: 'edkijk', nr: 15 + i, plekje: [x, z], naar, ...o })),
  // rond de boom, samen met de elfen
  ...[KIND(1, .7, { jas: '#e06ab8' }), KIND(0, .72, { jas: '#2f8f63' }), KIND(1, .7, { jas: '#e0a63c' })].map((o, nr) => ({ taak: 'edring', nr, ...o })), // nog zeven staan achteraan
  // wandelaars
  ...[[GROOT(0, { jas: '#1f2a38' }), GROOT(1, { jas: '#c23a4e', kapsel: 'lang' })], [GROOT(1, { jas: '#2f8f92' }), KIND(0, .68, { jas: '#d8353a' })], [GROOT(0, { haar: '#d8d6d2', jas: '#5a4632' }), GROOT(1, { haar: '#e4e1dc', jas: '#7a4a86', s: .92 })], [GROOT(0, { jas: '#8f1d2c' }), KIND(1, .64, { jas: '#7fb2d8' })]].flatMap((g, stel) => g.map((o, nr) => ({ taak: 'edwandel', stel, nr, ...o }))),
  // de treinhalte: twee gezinnen die om beurten een rondje rijden, en wie hen uitwuift
  ...[[0, 0, GROOT(0, { jas: '#3f5f8a' })], [0, 1, KIND(1, .67, { jas: '#e0a63c', kapsel: 'staart' })], [1, 0, GROOT(1, { jas: '#a33b4a', kapsel: 'lang' })], [1, 1, KIND(0, .7, { jas: '#2f8f63' })]].map(([gezin, nr, o]) => ({ taak: 'edhalte', gezin, nr, ...o })),
  ...[[-4.05, 1.75, GROOT(1, { haar: '#e4e1dc', jas: '#6b3f7c', s: .92 })], [4.1, 1.75, KIND(1, .64, { jas: '#e06ab8' })], [.35, 2.05, GROOT(0, { jas: '#5a4632', tel: 'pop' })]].map(([hs, hq, o], nr) => ({ taak: 'edwuift', hs, hq, nr, ...o })),
  // het sneeuwballenplein: vier kinderen in hun fort, en supporters
  ...[KIND(0, .73, { jas: '#3b78b8' }), KIND(1, .7, { jas: '#e8a531', kapsel: 'staart' }), KIND(0, .67, { jas: '#c4263a' }), KIND(1, .72, { jas: '#8a4b9a' })].map((o, nr) => ({ taak: 'edfort', nr, plekje: fortPlek(FORT[1], HOEK[nr]), ...o })),
  ...[[6.75, 61.2, KIND(1, .64, { jas: '#d98a9a' })], [7.45, 60.85, GROOT(1, { jas: '#8a4b2a' })], [13.15, 61.35, KIND(0, .69, { jas: '#2f8f63' })], [13.85, 61.0, GROOT(0, { jas: '#4f5a63' })], [14.55, 61.55, KIND(1, .7, { jas: '#e0a63c', kapsel: 'staart' })]].map(([x, z, o], nr) => ({ taak: 'edsup', nr, plekje: [x, z], ...o })),
  ...[[8.6, 59.35, GROOT(1, { jas: '#5b56b8', kapsel: 'lang' })], [9.4, 59.3, KIND(1, .62, { jas: '#c8324a' })]].map(([x, z, o], i) => ({ taak: 'edkijk', nr: 20 + i, plekje: [x, z], naar: [10.4, 1, 64.6], fort: true, ...o })),
  // de andere kinderen in de kring rond de boom: achteraan, zo verandert er niemand anders in het elfendorp
  ...[KIND(0, .74, { jas: '#2f6fb0', haar: '#4a2f1d', huid: '#f1c7a8', hoed: 'muts' }), KIND(1, .71, { jas: '#c4263a', haar: '#1a1618', huid: '#b87a52', hoed: 'oor', kapsel: 'lang' }), KIND(0, .73, { jas: '#7a4a9a', haar: '#8c3b1e', huid: '#f5d3b8', hoed: 'baret' }), KIND(1, .75, { jas: '#2f8f92', haar: '#d9b36c', huid: '#f1c7a8', hoed: 'kerstmuts', kapsel: 'staart' }),
    KIND(0, .7, { jas: '#e8852f', haar: '#1a1618', huid: '#8a5636', hoed: 'ster' }), KIND(1, .73, { jas: '#f0ece2', haar: '#7a4d2a', huid: '#e9b592', hoed: 'muts', kapsel: 'lang' }), KIND(0, .72, { jas: '#b3283a', haar: '#d9b36c', huid: '#f0bf9d', hoed: 'gewei' })].map((o, i) => ({ taak: 'edring', nr: 3 + i, ...o }))
];
// De elfen zelf: rol, tuniek, kraag, muts, beenkleding, laarzen, kapsel, haar, huid, ogen, extra (zoals in main.js)
const R = '#a32534', G = '#2f6a45', C = '#e6dcc8', O = '#c2923a', B = '#2f5a72', M = '#66703a', D = '#4a2f22', Br = '#5b4131';
export const DORPELFEN = [
  [R, C, G, G, '#6b4a30', 'kort', '#a9743a', '#efc3a3', '#4a6f93', { taak: 'hamer', over: 'schort' }], [G, O, R, Br, D, 'vlecht', '#c08a45', '#f3cdb0', '#4c7a56', { taak: 'schilder', vrouw: true, over: 'schort' }], [B, C, B, R, '#5a3a26', 'los', '#6b3a1f', '#f0c5a6', '#5c8a5a', { taak: 'strik', vrouw: true }], [M, R, R, G, D, 'kort', '#a9a6a1', '#ecbd9d', '#5a7f95', { taak: 'vul', baard: true, over: 'vest', vestKleur: '#6d2a30' }], [O, G, G, Br, '#5a3a26', 'kort', '#211713', '#9a6242', '#4a3020', { taak: 'zaag', over: 'schort' }],
  [G, R, R, '#3c3d42', '#6b4a30', 'kort', '#8a4a28', '#eebf9e', '#5c8a5a', { taak: 'kar', sjaal: C }], [B, O, O, M, D, 'vlecht', '#1f1614', '#7e4f33', '#3a2418', { taak: 'borstel', vrouw: true, sjaal: R }], [R, G, G, Br, '#5a3a26', 'kort', '#5a3620', '#dba27c', '#6a4a2c', { taak: 'hooi', over: 'vest', vestKleur: '#2f4438' }], [M, C, R, R, '#6b4a30', 'los', '#a8542b', '#f3d0b6', '#5c8a5a', { taak: 'was', vrouw: true }],
  [R, O, R, G, D, 'kort', '#a9a6a1', '#ecbd9d', '#5a7f95', { taak: 'gast', baard: true, over: 'vest', vestKleur: '#3f4a35' }], ...KOEKELF,
  [O, R, R, G, D, 'kort', '#6b3a1f', '#e6b28f', '#4c7a56', { taak: 'ring', nr: 0, sjaal: G }], [B, C, G, Br, '#5a3a26', 'vlecht', '#3a2418', '#c58c66', '#4a3020', { taak: 'ring', nr: 1, vrouw: true }], [G, O, O, R, '#6b4a30', 'kort', '#d97a2e', '#f6cfb2', '#4c8a56', { taak: 'ring', nr: 2 }], [R, C, C, M, D, 'los', '#211713', '#8a5638', '#3a2418', { taak: 'ring', nr: 3, vrouw: true, sjaal: O }],
  [G, R, G, Br, D, 'kort', '#b98546', '#f3cdb0', '#4a6f93', { taak: 'fort', nr: 2, sjaal: R }], [M, O, R, B, '#5a3a26', 'vlecht', '#9a4a26', '#f3d0b6', '#5c8a5a', { taak: 'fort', nr: 3, vrouw: true, sjaal: C }],
  [R, C, R, G, D, 'kort', '#8a4a28', '#eebf9e', '#5a7f95', { taak: 'halte', over: 'vest', vestKleur: '#3f4a35' }],
  // de inpaklijn, en de ploeg die de pakjes naar de slee draagt
  [O, G, R, R, '#6b4a30', 'kort', '#d97a2e', '#f6cfb2', '#4c8a56', { taak: 'sluit', over: 'schort' }], [R, C, G, B, D, 'vlecht', '#211713', '#c58c66', '#4a3020', { taak: 'keur', vrouw: true, over: 'vest', vestKleur: '#2f4438' }],
  [G, O, R, Br, '#5a3a26', 'kort', '#3a2418', '#e6b28f', '#6a4a2c', { taak: 'drager', nr: 0, sjaal: C }], [R, G, R, G, D, 'los', '#c08a45', '#f3cdb0', '#4a6f93', { taak: 'drager', nr: 1, vrouw: true }], [B, C, G, R, '#6b4a30', 'kort', '#1f1614', '#7e4f33', '#3a2418', { taak: 'drager', nr: 2, sjaal: O }], [M, R, G, Br, D, 'vlecht', '#9a4a26', '#f3d0b6', '#5c8a5a', { taak: 'drager', nr: 3, vrouw: true, sjaal: R }],
  // nog twee verzorgers in de rendierwei: water in de drinkbak, en een flesje voor de kleintjes
  [B, C, R, G, D, 'kort', '#b98546', '#f3cdb0', '#4a6f93', { taak: 'emmer', over: 'schort' }], [R, C, R, Br, '#6b4a30', 'los', '#6b3a1f', '#f0c5a6', '#5c8a5a', { taak: 'fles', vrouw: true, over: 'vest', vestKleur: '#e6dcc8' }]
].map(q => ['dorp', ...q]).concat(BUURTELF, BANDELF, [ // de ploeg van de rolband achteraan, en dan de zes andere elfen in de kring rond de boom: zo verandert niemand anders
  [B, C, R, Br, '#5a3a26', 'kort', '#a9743a', '#efc3a3', '#4a6f93', { taak: 'ring', nr: 4, sjaal: R }], [M, C, R, G, D, 'vlecht', '#a8542b', '#f3d0b6', '#5c8a5a', { taak: 'ring', nr: 5, vrouw: true }], [R, G, G, B, '#6b4a30', 'kort', '#211713', '#9a6242', '#4a3020', { taak: 'ring', nr: 6, over: 'vest', vestKleur: '#2f4438' }],
  [G, R, G, R, D, 'los', '#c08a45', '#f3cdb0', '#4c7a56', { taak: 'ring', nr: 7, vrouw: true, sjaal: C }], [O, G, B, G, '#5a3a26', 'kort', '#a9a6a1', '#ecbd9d', '#5a7f95', { taak: 'ring', nr: 8, baard: true }], [B, O, O, Br, D, 'los', '#1f1614', '#7e4f33', '#3a2418', { taak: 'ring', nr: 9, vrouw: true }]
].map(q => ['dorp', ...q]));

/* ====================================================================
   Wat vaststaat. gereedschap = de bouwstenen van kermis.js
   ==================================================================== */
export function bouwElfendorp(g) {
  const { THREE, b, groep, op, licht, reeks, gloed, bord, spar, raak, hoop, pakje, bank, zuurstok, stok, kogel, rol, ring, groen, strik, sneeuwdek, plat, sterVorm, HART, ton, kist, lamp, beer, hangster, vlok, vlaggetjes, hoogte, hoogte0, stoom, toeval, PLANK, WIT, HOUT, GOUD, DENGROEN, KERSTROOD, HERMELIJN, WARMWIT, BONT, grondVlak } = g;

  /* ---- De grond: paden en platgelopen sneeuw op een eigen net, zodat niets door elkaar flikkert ---- */
  const rand = (x, z) => min(hypot(x, z) - 46.8, x - VLAK.x0, VLAK.x1 - x, VLAK.z1 - z, z - VLAK.z0);
  {
    const W = VLAK.x1 - VLAK.x0, L = VLAK.z1 - VLAK.z0, S = 30, c = document.createElement('canvas'), q = c.getContext('2d'); c.width = Math.round(W * S); c.height = Math.round(L * S); const X = x => (x - VLAK.x0) * S, Z = z => (z - VLAK.z0) * S; q.fillStyle = '#f3f6fd'; q.fillRect(0, 0, c.width, c.height); q.lineCap = q.lineJoin = 'round';
    const vlek = (x, z, r, kl, sterk) => { const v = q.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * S); v.addColorStop(0, kl + sterk); v.addColorStop(1, kl + '00'); q.fillStyle = v; q.fillRect(X(x - r), Z(z - r), 2 * r * S, 2 * r * S); };
    const pad = (p, br, kl) => { q.strokeStyle = kl; q.lineWidth = br * S; q.beginPath(); q.moveTo(X(p[0][0]), Z(p[0][1])); for (let i = 1; i < p.length - 1; i++) q.quadraticCurveTo(X(p[i][0]), Z(p[i][1]), X((p[i][0] + p[i + 1][0]) / 2), Z((p[i][1] + p[i + 1][1]) / 2)); const e = p[p.length - 1]; q.lineTo(X(e[0]), Z(e[1])); q.stroke(); };
    const PADEN = [[[[-1.7, 59.6], [-5, 59.6], [-7.4, 59.2], [-10, 58]], 2.8], [[...RONDJE, RONDJE[0], RONDJE[1]], 2.3], [[[-7, 56.1], [-11, 56.1], [-15.4, 56.1]], 2.6], [[[-16.6, 58.6], [-19.6, 59.5], [-23.2, 59.8], [-26.2, 59.2], [-27.3, 58.4]], 1.6], [[[-21.2, 59.4], [-21.1, 57], [-21.4, 54.5]], 1.0], [[[-26.4, 58.9], [-26.6, 56.8], [-26.5, 54.6]], 1.0], [[[-17.4, 61], [-17.5, 67.4]], 1.9], [[[-19.4, 59.6], [-24, 59.7]], 1.3], [[[-17.4, 54], [-18.6, 51.6], [-18, 49.2], [-17.4, 47.5]], 1.3], [[[-25.4, 59.6], [-29.4, 59.4], [-31.6, 59.0], [-32.9, 57.4], [-33.0, 55.6]], 1.7], [[[-6.4, 64.9], [-4.9, 67.4], [-4.75, 70.4], [-6.2, 72.0], [-10.2, 72.2], [-15.4, 72.3]], 1.9], [[[-6.6, 74.3], [-5.4, 74.9], [-5.9, 76.2], [-8.8, 76.4], [-14, 76.35], [-17.4, 76.2], [-19.0, 75.4], [-18.9, 74.4]], 1.0]];
    for (const [f, kl] of [[1.4, '#e6eaf3'], [1.18, '#dadeea'], [1, '#d0d4e1'], [.62, '#c9cbd9']]) for (const [p, br] of PADEN) pad(p, br * f + (f > 1 ? .12 : 0), kl);
    vlek(PE.boom.x, PE.boom.z, 3.9, '#c9cedd', 'cc'); for (let i = 0; i < 80; i++) vlek(-6 - toeval(i) * 11, 55.4 + toeval(i + 200) * 11, .5 + toeval(i + 400) * 1.3, i % 3 ? '#c9cedd' : '#ffffff', '38');
    for (let i = 0; i < 60; i++) vlek(meng(PE.wei.x0, PE.wei.x1, toeval(i + 11)), meng(PE.wei.z0, PE.wei.z1, toeval(i + 311)), .6 + toeval(i + 60) * 1.2, i % 4 ? '#d3d6e2' : '#cfc6b4', '55');
    for (let i = 0; i < 70; i++) { q.strokeStyle = i % 2 ? '#d9bd74' : '#c9a75a'; q.lineWidth = .02 * S; const x = PE.stal.x + .6 + toeval(i + 5) * 2.6, z = PE.stal.z - 1.6 + toeval(i + 95) * 3.2, a = toeval(i + 45) * TAU; q.beginPath(); q.moveTo(X(x), Z(z)); q.lineTo(X(x + cos(a) * .22), Z(z + sin(a) * .22)); q.stroke(); }
    const schaduw = (x, z, ry, w, d) => { q.save(); q.translate(X(x), Z(z)); q.rotate(-ry); for (let i = 5; i > 0; i--) { q.fillStyle = 'rgba(70,70,120,.09)'; const m = i * .2; q.beginPath(); q.roundRect(-(w / 2 + m) * S, -(d / 2 + m) * S, (w + 2 * m) * S, (d + 2 * m) * S, m * S); q.fill(); } q.restore(); };
    schaduw(PE.werk.x, PE.werk.z, 0, 8.6, 3.3); for (const [x, z, ry] of PE.huis) schaduw(x, z, ry, 2.2, 2.2); schaduw(PE.stal.x, PE.stal.z, 0, 1.8, 3.8); schaduw(PE.koek.x, PE.koek.z, PE.koek.ry, 4.9, 3.3);
    for (let i = 0; i < 30; i++) { let a = toeval(i + 60) * TAU, x = -6 - toeval(i + 70) * 20, z = 55 + toeval(i + 80) * 14; for (let s = 0; s < 12; s++) { x += sin(a) * .4; z += cos(a) * .4; a += (toeval(i * 13 + s) - .5) * .3; const k = s % 2 ? .12 : -.12; q.fillStyle = '#ccd4e7'; q.beginPath(); q.ellipse(X(x + cos(a) * k), Z(z - sin(a) * k), .06 * S, .11 * S, -a, 0, TAU); q.fill(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.vast = true; const nx = 105, nz = 82, pos = [], uv = [], ix = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = meng(VLAK.x0, VLAK.x1, i / nx), z = meng(VLAK.z0, VLAK.z1, j / nz), e = rand(x, z); pos.push(x, hoogte(x, z) + .025 - .3 * (1 - glad(0, .8, e)), z); uv.push(i / nx, 1 - j / nz); }
    const goed = n => rand(pos[n * 3], pos[n * 3 + 2]) > -.6; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, d = a + 1, v = a + nx + 1, w = v + 1; if (goed(a) || goed(d) || goed(v) || goed(w)) ix.push(a, v, d, v, w, d); }
    const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); n.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); n.setIndex(ix); { const no = []; for (let i = 0; i < pos.length; i += 3) { const x = pos[i], z = pos[i + 2], a = hoogte(x - .5, z) - hoogte(x + .5, z), c2 = hoogte(x, z - .5) - hoogte(x, z + .5), l = hypot(a, 1, c2); no.push(a / l, 1 / l, c2 / l); } n.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); } /* het licht volgt de heuvel zelf, ook waar de rand onder de gewone sneeuw duikt: zo zie je geen naad */ const grondMat = new THREE.MeshStandardMaterial({ map: t, roughness: .95 }), m = new THREE.Mesh(n, grondMat); m.receiveShadow = true; groep.add(m); g.vlak = { mat: grondMat, uv: (x, z) => [(x - VLAK.x0) / W, 1 - (z - VLAK.z0) / L] };
  }

  /* ---- Het poortje aan de weg: twee zuurstokken die naar elkaar buigen, met lampjes en een ster ---- */
  op(PE.poort.x, PE.poort.z, HP, () => {
    for (const s of [-1, 1]) {
      const P = []; for (let i = 0; i <= 26; i++) { const u = i / 26, h = klem((u - .66) / .34, 0, 1) * PI * .62; P.push([s * (2.0 - (1 - cos(h)) * .95), u < .66 ? u * 4.1 : 2.7 + sin(h) * .95, 0]); }
      for (let i = 0; i < 26; i++) stok(b, P[i], P[i + 1], .125, i % 2 ? HERMELIJN : KERSTROOD, 'vast', 10); for (let i = 0; i < 13; i++) { const [x, y] = P[i * 2]; licht(x + .14 * sin(i * 1.3), y + .1, .14 * cos(i * 1.3), BONT[i % 5]); }
      b.geo(new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, HP), WIT, s * 2.0, -.05, 0, { schaal: [.55, .28, .55] }); strik(b, s * 1.98, 1.75, .15, 1.6); strik(b, s * 1.98, 1.75, -.15, 1.6);
      pakje_(s * 2.55, .3, .42, .36, s > 0 ? '#c22b3c' : '#2f7d57', '#ffe9a8'); 
    }
    b.doos(3.3, .1, .14, 0, 2.55, 0, '#6b4630'); b.doos(3.3, .1, .14, 0, 3.18, 0, '#6b4630'); bord(15, 2.7, .54, 0, 2.89, .09); bord(15, 2.7, .54, 0, 2.89, -.09, PI); b.sneeuw(3.2, .14, .26, 0, 3.27, 0); groen(b, [-1.6, 2.52, .1], [1.6, 2.52, .1], 11, .12); reeks([-1.6, 2.5, .14], [1.6, 2.5, .14], 13, BONT, .14); groen(b, [-1.6, 2.52, -.1], [1.6, 2.52, -.1], 11, .12);
    plat(b, sterVorm(.36, .16), .08, '#ffd27a', 0, 3.86, -.04, {}, 'licht'); licht(0, 3.86, .1, '#ffd27a'); gloed.push([b.punt(0, 0, .4), 3.2]);
  });
  function pakje_(x, z, m, h, kl, l, y = 0) { b.doos(m, h, m, x, y, z, kl); b.doos(m + .02, h + .02, m * .16, x, y, z, l); b.doos(m * .16, h + .02, m + .02, x, y, z, l); for (const w of [-1, 1]) kogel(b, m * .13, x + w * m * .13, y + h + .03, z, l, 'vast', [1.25, .7, .6]); }
  raak('epoort', .8, 4, 4.4, PE.poort.x, PE.poort.z);

  /* ---- A. De speelgoedwerkplaats: open aan de voorkant, 8,8 breed, met rechts de werkbank en links de inpaklijn ---- */
  op(PE.werk.x, PE.werk.z, 0, () => {
    const W = 4.35, A = -1.6, V = 1.45, G_ = 2.62, N = 4.05, hoek = atan2(N - G_, (V - A) / 2 + .55), L = ((V - A) / 2 + .62) / cos(hoek), zm = (V + A) / 2, pl = i => PLANK[(i * 7 + 2) % 5];
    b.doos(2 * W + .3, .1, V - A + .5, 0, -.085, zm + .1, '#6b4630'); for (let i = 0; i < 14; i++) b.doos(.605, .015, V - A + .4, -W + .32 + i * .62, .012, zm + .1, lamp(['#a5713f', '#96653a', '#b07c48'][i % 3], .74), {}, 'licht');
    for (let i = 0; i < 7; i++) { const y = .04 + i * .375; b.doos(2 * W, .365, .07, 0, y, A, pl(i)); b.doos(.07, .365, V - A, W, y, zm, pl(i + 2)); b.doos(.07, .365, V - A, -W, y, zm, pl(i + 4)); }
    for (let i = 0; i < 24; i++) b.doos(.355, 2.5, .02, -W + .22 + i * .36, .06, A + .05, lamp(['#a86b3b', '#96602f', '#b67a45'][(i * 5) % 3], .74), {}, 'licht'); for (const s of [-1, 1]) b.doos(.02, 2.4, V - A - .1, s * (W - .05), .06, zm, lamp('#a06637', .6), {}, 'licht');
    for (const x of [-W, -3.25, 1.45, W]) { b.doos(.17, G_ + .1, .17, x, 0, V, '#5f3a24'); if (abs(x) < 4) groen(b, [x, .1, V + .1], [x, G_, V + .1], 9, .02, .8); } for (const x of [-W, W]) b.doos(.17, G_, .17, x, 0, A, '#5f3a24'); b.doos(2 * W + .2, .2, .18, 0, G_ - .06, V, '#5f3a24'); b.doos(2 * W + .2, .16, .16, 0, G_ - .06, A, '#5f3a24');
    for (const s of [-1, 1]) for (const x of [-3.25, 1.45, s * W]) stok(b, [x - s * .02, 2.18, V], [x - s * .42, G_ - .02, V], .045, '#6b4530');
    // het dak loopt van voor naar achter: rode leien met een dik pak sneeuw, en een ronde dakkapel met een venster
    b.met(0, 0, zm, HP, () => {
      for (const s of [-1, 1]) { b.vorm([[-(V - A) / 2, G_], [(V - A) / 2, G_], [0, N - .06]], .06, '#8a5a38', s * W - .03); for (let r = 0; r < 6; r++) { const l = (r + .5) / 6 * L; b.geo(new THREE.BoxGeometry(L / 6 + .08, .06, 2 * W + .9), r % 2 ? '#8f2434' : '#7c1c2b', s * cos(hoek) * l, N - sin(hoek) * l + .03, 0, { rz: -s * (hoek - .09) }); } for (const z of [W + .47, -W - .47]) b.geo(new THREE.BoxGeometry(L + .04, .18, .06), '#e9d9bd', s * cos(hoek) * L / 2, N - sin(hoek) * L / 2, z, { rz: -s * hoek });
        sneeuwdek(b, s, L * .96, 2 * W + .8, hoek, 0, N + .1, 0, 3 + s); }
      b.geo(new THREE.CapsuleGeometry(.16, 2 * W + .5, 3, 8), WIT, 0, N + .19, 0, { rx: HP, schaal: [1.35, 1, .8] });
    });
    const yv = N - sin(hoek) * L, zv = zm + cos(hoek) * L; for (let i = 0; i < 24; i++) b.geo(new THREE.ConeGeometry(.032, .1 + abs(sin(i * 2.3)) * .26, 4), '#dbe9fb', -W + .15 + i * .37, yv - .1, zv, { rx: PI });
    reeks([-W - .3, yv + .02, zv + .06], [W + .3, yv + .02, zv + .06], 34, BONT); reeks([-W, G_ - .16, V + .12], [W, G_ - .16, V + .12], 30, WARMWIT, .0); for (let i = 0; i < 4; i++) { const x0 = -W + i * W / 2, x1 = x0 + W / 2; groen(b, [x0, G_ - .05, V + .13], [x1, G_ - .05, V + .13], 8, .16, 1.1); strik(b, x0, G_ - .05, V + .2, 1.2); } strik(b, W, G_ - .05, V + .2, 1.2);
    b.doos(4.7, 1.0, .1, 0, 2.98, zv - .24, '#6b4630'); bord(16, 4.5, .8, 0, 3.46, zv - .17); b.sneeuw(4.8, .2, .34, 0, 3.96, zv - .24); reeks([-2.2, 4.02, zv - .1], [2.2, 4.02, zv - .1], 14, WARMWIT); 
    // schouw met rook
    b.doos(.66, 1.9, .66, 3.2, 2.9, zm - .8, '#9a4a3a'); for (let i = 0; i < 5; i++) b.doos(.7, .05, .7, 3.2, 3.2 + i * .3, zm - .8, '#7d382c'); b.doos(.8, .12, .8, 3.2, 4.78, zm - .8, '#6b4630'); b.sneeuw(.84, .16, .84, 3.2, 4.88, zm - .8); stoom.push([b.punt(3.2, 5.0, zm - .8), 1]); stoom.push([b.punt(3.1, 5.1, zm - .8), 1]);
    // de werkbank met alles wat erop ligt
    b.doos(2.56, .07, .62, 3.05, BANK.y - .07, BANK.z, '#b98353'); b.doos(2.48, .5, .05, 3.05, .16, BANK.z + .22, '#7b4d30'); for (let i = 0; i < 4; i++) { b.doos(.1, BANK.y - .08, .5, 1.86 + i * .79, 0, BANK.z, '#5f3a24'); if (i < 3) plat(b, i % 2 ? HART(.09) : sterVorm(.13, .058), .02, i % 2 ? '#e0263c' : '#ffd27a', 2.25 + i * .79, .41, BANK.z + .25); }
    const T = BANK.y, w = WERKX; // houten trein, notenkraker en een bootje, telkens voor de elf die eraan werkt
    b.met(w[0] - .08, T, BANK.z + .06, .1, () => { b.doos(.3, .1, .14, 0, .05, 0, '#c4263a'); b.doos(.11, .13, .13, -.09, .15, 0, '#2f8f63'); b.cil(.045, .045, .15, .07, .13, 0, '#e0a030', 10, { rz: HP }); b.cil(.02, .028, .08, .12, .19, 0, '#2a2430', 8); for (const x of [-.09, .02, .11]) for (const z of [-.075, .075]) b.cil(.035, .035, .02, x, .025, z, '#f0e6da', 10, { rx: HP }); });
    b.met(w[1] - .1, T, BANK.z + .04, 0, () => { b.cil(.045, .05, .12, 0, .02, 0, '#1f2a38', 8); b.cil(.055, .05, .13, 0, .14, 0, '#c4263a', 10); kogel(b, .045, 0, .31, 0, '#f0c5a6'); b.cil(.05, .045, .08, 0, .34, 0, '#1f2a38', 10); kogel(b, .015, 0, .29, .045, '#ffffff'); b.doos(.03, .03, .01, 0, .2, .055, GOUD); }); for (const [x, kl] of [[.16, '#d8263a'], [.27, '#2f8f63'], [.38, '#e0a030']]) { b.cil(.045, .04, .07, w[1] + x, T, BANK.z + .16, '#d9dde4', 10); b.cil(.038, .038, .01, w[1] + x, T + .064, BANK.z + .16, kl, 10); }
    b.met(w[2] - .05, T, BANK.z + .04, .2, () => { b.vorm([[-.17, .1], [.17, .1], [.11, 0], [-.11, 0]], .1, '#3b78b8', -.05); b.cil(.008, .008, .24, 0, .1, 0, '#8a5a38', 5); b.vorm([[.015, .14], [.13, .15], [.015, .32]], .006, '#f6ece0', 0); });
    // planken vol speelgoed, en daarboven de rollen inpakpapier en lint
    for (let i = 0; i < 15; i++) { const x = -3.9 + i * .56, y = .95; if (i % 5 === 4) continue; if (i % 3 === 0) beer(x, y + .15, A + .24, .95, ['#c98a4a', '#e9e0d2', '#8a5a38', '#d98a9a'][i % 4]); else if (i % 3 === 1) { kogel(b, .1, x, y + .1, A + .24, lamp(BONT[i % 5], .8), 'licht'); } else { b.doos(.17, .17, .17, x, y, A + .24, lamp(['#c4263a', '#2f8f63', '#3b78b8'][i % 3], .9), { ry: .3 }, 'licht'); b.doos(.12, .12, .12, x + .01, y + .17, A + .24, lamp('#e0a030', .9), { ry: -.3 }, 'licht'); } } b.doos(8.4, .04, .34, 0, .93, A + .25, lamp('#b9804c', .8), {}, 'licht');
    b.doos(8.3, .04, .34, 0, 1.52, A + .25, lamp('#b9804c', .8), {}, 'licht'); for (const x of [-3.9, -1.95, 0, 1.95, 3.9]) stok(b, [x, 1.5, A + .4], [x, 1.32, A + .05], .02, '#5f3a24');
    for (let i = 0; i < 11; i++) { const x = -3.82 + i * .76, k = lamp(['#c4263a', '#2f8f63', '#3b78b8', '#e0a030', '#8a4b9a'][i % 5], .9), c = lamp(['#ffe9a8', '#ffffff', '#ffd0dc'][i % 3], .95); if (i % 3 === 2) { for (const [q, y] of [[-.13, .07], [.09, .07], [-.02, .19]]) { b.cil(.07, .07, .11, x + q, 1.56 + y - .07, A + .25, k, 12, {}, 'licht'); for (const t of [0, .1]) b.cil(.082, .082, .012, x + q, 1.56 + y - .07 + t, A + .25, c, 12, {}, 'licht'); } } else for (const [q, y, z] of [[0, .07, -.07], [0, .07, .07], [0, .19, 0]]) { b.geo(new THREE.CylinderGeometry(.066, .066, .56, 12), y > .1 ? c : k, x + q, 1.56 + y, A + .25 + z, { rz: HP }, 'licht'); for (const o of [-.18, 0, .18]) b.geo(new THREE.CylinderGeometry(.068, .068, .04, 12), y > .1 ? k : c, x + q + o, 1.56 + y, A + .25 + z, { rz: HP }, 'licht'); b.geo(new THREE.CylinderGeometry(.028, .028, .575, 8), '#6b4630', x + q, 1.56 + y, A + .25 + z, { rz: HP }); } }
    { // de inpaklijn: een lage band vooraan, zodat je elke stap ziet. Wat erop beweegt, staat in elfenleven.js
      const { y: Y, z: Z, eind } = LIJN, x0 = 1.52, lb = x0 - eind, xm = (x0 + eind) / 2; b.doos(lb, .05, .46, xm, Y - .065, Z, '#23262b'); b.doos(lb - .1, .05, .4, xm, Y - .2, Z, '#3a3f47'); for (const z of [-.27, .27]) { b.doos(lb + .06, .05, .05, xm, Y - .06, Z + z, '#c4263a'); b.doos(lb + .06, .05, .05, xm, Y - .235, Z + z, '#c4263a'); b.doos(lb + .06, .012, .054, xm, Y - .01, Z + z, GOUD); } for (const x of [x0, eind]) b.geo(new THREE.CylinderGeometry(.095, .095, .5, 14), '#4a4f57', x, Y - .11, Z, { rx: HP });
      for (const x of [1.3, .05, -1.05, -2.15, -3.25, -4.2, -4.78]) for (const z of [-.24, .24]) { b.doos(.08, Y - .2, .08, x, 0, Z + z, '#8f2434'); b.doos(.13, .04, .13, x, 0, Z + z, GOUD); } b.doos(5.5, .04, .4, -1.45, .14, Z, '#96653f'); // onderaan een plank met rollen papier en opgevouwen dozen
      for (let i = 0; i < 8; i++) { const x = 1.0 - i * .72, k = ['#c4263a', '#2f8f63', '#e0a030', '#3b78b8'][i % 4]; if (i % 4 === 3) { for (let q = 0; q < 4; q++) b.doos(.42, .03, .3, x + q * .012, .18 + q * .034, Z, q % 2 ? '#c79a63' : '#b78a55'); continue; } for (const [z, y] of [[-.1, .07], [.08, .07], [-.01, .2]]) { b.geo(new THREE.CylinderGeometry(.072, .072, .5, 11), y > .1 ? '#f6ece0' : k, x, .18 + y, Z + z, { rz: HP }); for (const o of [-.16, 0, .16]) b.geo(new THREE.CylinderGeometry(.074, .074, .05, 11), y > .1 ? k : '#ffe9a8', x + o, .18 + y, Z + z, { rz: HP }); } }
      b.doos(1.75, .15, .46, .05, .02, .2, '#7b4d30'); b.doos(1.79, .03, .5, .05, .15, .2, '#a9774a'); b.doos(1.75, .15, .46, -3.25, .02, .2, '#7b4d30'); b.doos(1.79, .03, .5, -3.25, .15, .2, '#a9774a'); // opstapjes voor de elfen
      b.met(1.5, Y - .02, Z, 0, () => { b.doos(.44, .5, .56, 0, 0, 0, '#2f6a45'); for (const y of [0, .47]) b.doos(.47, .05, .59, 0, y, 0, GOUD); b.doos(.02, .36, .44, -.222, .04, 0, '#15110f'); for (let i = 0; i < 5; i++) b.doos(.4 - i * .015, .035, .46, (i % 2) * .02, .53 + i * .037, 0, i % 2 ? '#c79a63' : '#b78a55'); plat(b, sterVorm(.12, .054), .02, '#ffd27a', 0, .25, .285, {}, 'licht'); }); // hier komen de lege dozen uit
      b.met(LIJN.x0 - 3 * LIJN.stap, Y - .02, Z, 0, () => { // de inpakmachine: karton erin, een pakje eruit
        const h = .56, D_ = .7; for (const z of [-1, 1]) b.doos(.98, h, .07, 0, 0, z * (D_ / 2 - .035), '#c4263a'); b.doos(1.02, .42, D_ + .04, 0, h - .1, 0, '#c4263a'); for (let i = 0; i < 5; i++) for (const z of [-1, 1]) b.doos(.1, .43, .02, -.42 + i * .21, h - .105, z * (D_ / 2 + .022), HERMELIJN); for (const s of [-1, 1]) { b.doos(.02, h - .1, D_ - .14, s * .3, 0, 0, '#15110f'); b.doos(.05, .05, D_ + .06, s * .5, h - .12, 0, GOUD); for (let i = 0; i < 7; i++) b.doos(.012, .3 + (i % 2) * .03, .075, s * .47, .16 - (i % 2) * .03, -.24 + i * .08, i % 2 ? '#ffe9a8' : '#2f8f63'); } b.doos(1.08, .05, D_ + .1, 0, h + .3, 0, GOUD);
        b.doos(.5, .26, .012, 0, .08, D_ / 2 + .004, '#ffd48c', {}, 'licht'); for (const x of [-.27, 0, .27]) b.doos(.03, .3, .03, x, .06, D_ / 2 + .01, GOUD); for (const y of [.06, .34]) b.doos(.57, .03, .03, 0, y, D_ / 2 + .01, GOUD); // verlicht venstertje
        for (const s of [-1, 1]) { b.doos(.05, .42, .08, s * .5, h + .33, 0, '#8f2434'); kogel(b, .05, s * .5, h + .78, 0, GOUD); } b.doos(1.34, .28, .04, 0, h + .72, .2, '#3d2417'); bord(21, 1.28, .227, 0, h + .86, .225); for (let i = 0; i < 9; i++) licht(-.6 + i * .15, h + 1.02, .23, BONT[i % 5]); for (const s of [-1, 1]) { b.doos(.03, .3, .03, s * .5, h + .7, .06, '#8f2434'); licht(s * .52, h + .18, D_ / 2 + .05, s > 0 ? '#ff5a4a' : '#7fe08a'); }
      });
      b.met(-W, 0, Z, 0, () => { for (const s of [-1, 1]) { b.doos(.05, .62, .62, s * .05, Y - .3, 0, '#15110f'); for (const z of [-.34, .34]) b.doos(.09, .74, .07, s * .05, Y - .32, z, '#c4263a'); b.doos(.09, .07, .75, s * .05, Y + .36, 0, '#c4263a'); } }); // het luik in de zijmuur
    }
    for (const x of [-2.9, 0, 2.9]) { stok(b, [x, G_ + .5, .3], [x, 2.36, .3], .012, '#2b2a30'); b.geo(new THREE.ConeGeometry(.19, .17, 12, 1, true), '#c4263a', x, 2.32, .3); kogel(b, .07, x, 2.24, .3, '#ffe2a8', 'licht'); licht(x, 2.22, .3, '#ffcf8a'); } gloed.push([b.punt(-2.2, 0, 2.7), 3.6], [b.punt(2.2, 0, 2.7), 3.6]);
    for (const s of [1]) { ton(b, s * 4.95, 1.35, .3, .75, .08); b.met(s * 4.95, .78, 1.35, 0, () => { b.geo(new THREE.ConeGeometry(.3, .75, 9), DENGROEN, 0, .45, 0); b.geo(new THREE.ConeGeometry(.21, .45, 9), WIT, 0, .66, 0); for (let i = 0; i < 9; i++) licht(sin(i * 2.4) * .28 * (1 - i / 11), .16 + i * .07, cos(i * 2.4) * .28 * (1 - i / 11), BONT[i % 5]); }); }
  });
  raak('werk', 9.2, 4.6, 3.8, PE.werk.x, PE.werk.z);

  /* ---- C. De elfenhuisjes: rond, met een puntdak, een rond deurtje, licht achter de ramen en rook uit de schouw ---- */
  PE.huis.forEach(([x, z, ry, dak], nr) => {
    op(x, z, ry, () => {
      const r = 1.28, h = 1.42; b.cil(r + .08, r + .14, .3, 0, -.1, 0, '#8d8794', 18); b.cil(r - .04, r, h, 0, .18, 0, ['#f1e4cc', '#ecd9c0', '#e6dfd6'][nr], 20); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .31; b.met(sin(a) * r, 0, cos(a) * r, a, () => b.doos(.1, h, .07, 0, .18, -.01, '#7b4d30')); }
      const D_ = [[2.02, 1.36], [1.5, 2.0], [.92, 2.72], [.42, 3.38], [.1, 3.9]]; for (let i = 0; i < 4; i++) { const [r0, y0] = D_[i], [r1, y1] = D_[i + 1]; b.geo(new THREE.CylinderGeometry(r1, r0, y1 - y0 + .04, 20, 1), i % 2 ? '#' + new THREE.Color(dak).multiplyScalar(.82).getHexString() : dak, 0, (y0 + y1) / 2, 0); } b.geo(new THREE.CircleGeometry(2.0, 20), '#6b4630', 0, 1.37, 0, { rx: HP });
      for (const [r0, y0, r1, y1] of [[1.66, 1.93, 1.05, 2.72], [1.06, 2.66, .5, 3.44], [.5, 3.4, .12, 3.98]]) b.geo(new THREE.CylinderGeometry(r1, r0, y1 - y0, 14, 1), WIT, 0, (y0 + y1) / 2 + .03, 0); b.geo(new THREE.TorusGeometry(1.98, .1, 6, 26), WIT, 0, 1.42, 0, { rx: HP, schaal: [1, 1, 1.1] }); kogel(b, .14, 0, 4.02, 0, GOUD); 
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; licht(sin(a) * 2.03, 1.3, cos(a) * 2.03, BONT[i % 5]); if (i % 2) b.geo(new THREE.ConeGeometry(.028, .12 + .1 * abs(sin(i * 3.1)), 4), '#dbe9fb', sin(a + .1) * 1.99, 1.26, cos(a + .1) * 1.99, { rx: PI }); }
      b.met(0, 0, r - .05, 0, () => { b.geo(new THREE.CylinderGeometry(.56, .56, .16, 22), '#7b4d30', 0, .72, .02, { rx: HP }); /* het deurtje beweegt: zie elfenbuurt.js */ b.doos(.95, .08, .45, 0, .02, .25, '#9a9098'); b.cil(.06, .06, .1, .75, 1.05, .1, '#2b2a30', 8); kogel(b, .07, .75, 1.0, .1, '#ffe2a8', 'licht'); licht(.75, 1.0, .16, '#ffcf8a'); });
      for (const a of [-1.05, 1.05, 2.3, -2.3, PI]) b.met(sin(a) * (r - .03), 0, cos(a) * (r - .03), a, () => { b.geo(new THREE.CylinderGeometry(.27, .27, .1, 18), '#7b4d30', 0, .98, 0, { rx: HP }); b.geo(new THREE.CylinderGeometry(.21, .21, .12, 18), '#ffd48c', 0, .98, .005, { rx: HP }, 'licht'); b.doos(.03, .42, .03, 0, .77, .06, '#7b4d30'); b.doos(.42, .03, .03, 0, .965, .06, '#7b4d30'); b.sneeuw(.5, .07, .14, 0, .7, .06); });
      b.met(1.0, 2.0, -.45, 0, () => { b.cil(.17, .2, 1.05, 0, 0, 0, '#9a4a3a', 9, { rz: -.12 }); b.cil(.23, .23, .09, .06, 1.02, 0, '#6b4630', 9); b.sneeuw(.44, .12, .44, .06, 1.1, 0); stoom.push([b.punt(.06, 1.24, 0), .9]); stoom.push([b.punt(.02, 1.4, 0), .8]); });
      gloed.push([b.punt(0, 0, 1.9), 2.6]);
    });
    zuurstok(x + sin(ry) * 1.75 + cos(ry) * .8, z + cos(ry) * 1.75 - sin(ry) * .8, ry); zuurstok(x + sin(ry) * 1.75 - cos(ry) * .8, z + cos(ry) * 1.75 + sin(ry) * .8, ry + PI); raak('huis' + nr, 3.2, 3.9, 3.2, x, z, ry);
  });

  /* ---- B. De rendierwei: een stal, een omheining, hooi en een drinkbak ---- */
  {
    const { x0, x1, z0, z1 } = PE.wei, P = []; for (let i = 0; i <= 6; i++) P.push([meng(x1, x0, i / 6), z0]); for (let i = 1; i <= 4; i++) P.push([x0, meng(z0, z1, i / 4)]); for (let i = 1; i <= 6; i++) P.push([meng(x0, x1, i / 6), z1]); for (let i = 1; i <= 4; i++) P.push([x1, meng(z1, z0, i / 4)]);
    P.forEach(([x, z], i) => { if (i < P.length - 1) op(x, z, 0, () => { b.cil(.065, .08, 1.02, 0, -.15, 0, '#7b4d30', 7); b.sneeuw(.2, .09, .2, 0, .85, 0); }); if (!i) return; const [xv, zv] = P[i - 1], y = Y1, dx = x - xv, dz = z - zv; for (const h of [.36, .7]) stok(b, [xv, y + h, zv], [x, y + h + .02 * (i % 2 ? 1 : -1), z], .035, '#9a6b42', 'vast', 6); groen(b, [xv, y + .74, zv], [x, y + .74, z], 7, .14, .9); for (let j = 1; j < 5; j++) { const u = j / 5; licht(xv + dx * u, y + .78 - .14 * 4 * u * (1 - u), zv + dz * u, BONT[(i + j) % 5]); } if (i % 2) strik(b, x, y + .74, z + (z === z1 ? .1 : z === z0 ? -.1 : 0), .8); });
    op(PE.stal.x, PE.stal.z, HP, () => { // open aan de kant van de wei
      const W = 1.75, A = -.95, V = .85, G_ = 1.95, N = 2.95, hoek = atan2(N - G_, W + .18), L = (W + .42) / cos(hoek); for (let i = 0; i < 6; i++) { const y = -.05 + i * .33; b.doos(2 * W, .32, .07, 0, y, A, PLANK[i % 5]); for (const s of [-1, 1]) b.doos(.07, .32, V - A, s * W, y, (V + A) / 2, PLANK[(i + 2) % 5]); } b.doos(2 * W - .1, 1.8, .02, 0, 0, A + .06, lamp('#a86b3b', .5), {}, 'licht');
      for (const x of [-W, 0, W]) b.doos(.14, G_, .14, x, 0, V, '#5f3a24'); b.doos(2 * W + .2, .16, .16, 0, G_ - .02, V, '#5f3a24'); for (const z of [A, V]) b.vorm([[-W, G_], [W, G_], [0, N]], .06, '#8a5a38', z - .03); for (const s of [-1, 1]) { for (let r = 0; r < 5; r++) { const l = (r + .5) / 5 * L; b.geo(new THREE.BoxGeometry(L / 5 + .07, .05, V - A + .6), r % 2 ? '#2c6b49' : '#245a3d', s * cos(hoek) * l, N - sin(hoek) * l + .05, (V + A) / 2, { rz: -s * (hoek - .09) }); } b.geo(new THREE.BoxGeometry(L, .16, .05), '#e9d9bd', s * cos(hoek) * L / 2, N - sin(hoek) * L / 2 + .02, V + .32, { rz: -s * hoek }); sneeuwdek(b, s, L * .95, V - A + .55, hoek, 0, N + .12, (V + A) / 2, 8 + s); const y = N - sin(hoek) * L; reeks([0, N + .06, V + .38], [s * cos(hoek) * L, y + .06, V + .38], 9, BONT); }
      b.doos(2.5, .6, .06, 0, 1.98, V + .36, '#3d2417'); bord(17, 2.4, .5, 0, 2.28, V + .41); groen(b, [-1.7, G_ - .06, V + .1], [1.7, G_ - .06, V + .1], 13, .14); reeks([-1.7, G_ - .1, V + .14], [1.7, G_ - .1, V + .14], 13, WARMWIT, .1); plat(b, sterVorm(.24, .1), .05, '#ffd27a', 0, N + .32, V + .3, {}, 'licht'); licht(0, N + .32, V + .4, '#ffd27a'); kogel(b, .07, 0, 1.72, .1, '#ffe2a8', 'licht'); licht(0, 1.7, .12, '#ffcf8a');
      for (let i = 0; i < 40; i++) b.doos(.02, .02, .3 + toeval(i) * .3, (toeval(i + 40) - .5) * 3.1, .01 + toeval(i + 9) * .03, (toeval(i + 80) - .5) * 1.7, i % 2 ? '#e3c063' : '#c99f43', { ry: toeval(i + 20) * 6 }); gloed.push([b.punt(0, 0, 1.3), 2.8]);
    });
    const baal = (x, z, ry, y = 0) => op(x, z, ry, () => { b.doos(1.0, .46, .56, 0, y, 0, '#d8b052'); for (const q of [-.26, .26]) b.doos(.05, .475, .575, q, y - .005, 0, '#a5402f'); }); baal(-25.0, 67.6, .2); baal(-24.0, 67.75, -.1); baal(-24.5, 67.65, .05, .46); baal(-20.0, 67.6, .3);
    op(-24.6, 61.55, 0, () => { b.doos(1.5, .1, .5, 0, .2, 0, '#7a4e32'); for (const z of [-.26, .26]) b.doos(1.56, .3, .06, 0, .2, z, '#8a5a38'); for (const x of [-.76, .76]) { b.doos(.07, .34, .54, x, .18, 0, '#7a4e32'); b.doos(.1, .22, .44, x * .8, 0, 0, HOUT); } b.doos(1.42, .02, .46, 0, .42, 0, '#7fb2d6'); }); // drinkbak
    ton(b, -28.35, 61.6, .34, .72, .1); // de regenton naast de stal: hier schept de elf water
    raak('wei', 9, 1.6, 7, (x0 + x1) / 2, (z0 + z1) / 2, 0, { laag: 1 });
  }

  /* ---- Het plein: de boom, de lichtslingers, de koekjestafel en veel pakjes ---- */
  spar.push([-6.6, 56.4, .52, 'warm'], [-21.6, 71.4, .75, 'warm'], [-19.0, 69.9, .8, 'rood'], [-38.4, 67.4, .6, 'warm'], [-32.9, 71.2, .42, 'bont'], [-28.4, 70.8, 1.15, 'rood'], [-24.4, 71.2, 1.3, 'ijs'], [-38.7, 70.6, 1.4], [-30.6, 73.0, .62, 'warm'], [-35.6, 72.9, .66, 'ijs'], [-27.0, 74.6, 1.4], [-22.8, 74.4, 1.2, 'bont'],
    [-20.2, 77.4, .95, 'ijs'], [-16.9, 71.2, .8, 'rood'], [-37.6, 58.0, 1.3, 'bont'], [-37.0, 62.6, 1.2, 'warm']); // ook de dennen achter de wei en de huisjes zijn versierd
  bouwElfenboom(g); // de grote kerstboom, zie elfenboom.js
  for (const [x, z, k, l] of [[-7.2, 56.9, '#c22b3c', '#ffe9a8'], [-3.6, 65.5, '#3f77ad', '#ffffff'], [-15.0, 67.9, '#e0a63c', '#c22b3c']]) pakje(x, z, .4, .34, k, l, x);
  // boven het plein hangt niets: zo blijft het zicht op elk onderdeel vrij, van waar je ook kijkt. De lichtjes zitten in de bomen, aan de daken en langs de hekken
  bouwBakkerij(g); // de bakkerij in het peperkoekenhuis, zie koekjes.js
  bank(-14.9, 66.75, 2.6); /* achter het wandelpad, met zicht op de boom */ for (const [x, z, r, h, d] of [[-5.4, 55.6, .8, .4, .6], [-19.4, 58.0, .6, .3, .5], [-17.6, 69.3, 1.1, .5, .8], [-23.4, 51.4, .8, .35, .6], [-5.6, 61.9, .6, .3, .5]]) hoop(x, z, r, h, d);
  raak('eboom', 3.4, 6, 3.4, PE.boom.x, PE.boom.z);
  for (const [x, z] of [[-5.2, 60.6 + 1.9], [-5.2, 58.6 - 1.9], [-3.4, 57.2], [-3.4, 62.1]]) zuurstok(x, z, x);

  bouwBuurt(g); // het buurtje rond de elfenhuisjes, zie elfenbuurt.js
  raak('spop', 1.5, 2.2, 1.5, SNEEUWMAN.x, SNEEUWMAN.z); bouwSneeuwman(g); // die de elfen aan het versieren zijn, zie elfensneeuw.js
  bouwRolband(g); // de rolband naar de slee, zie rolband.js
  kleedElfendorp(g); // alles wat er hangt, ligt en blinkt, zie elfensier.js

  /* ---- De gewone sneeuw zakt onder de eigen grond ---- */
  const P = grondVlak.geometry.attributes.position, N = grondVlak.geometry.attributes.normal, net = []; let rijen = [1e9, 0];
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (x < VLAK.x0 - 3 || x > VLAK.x1 + 1 || z < VLAK.z0 - 3 || z > VLAK.z1 + 3 || hypot(x, z) < 44) continue; const e = rand(x, z), h = hoogte(x, z), nx = hoogte(x - 1, z) - hoogte(x + 1, z), nz = hoogte(x, z - 1) - hoogte(x, z + 1), l = hypot(nx, 2, nz); net.push([i, hoogte0(x, z), e > 3 ? h - .7 : e > .3 ? h - .07 : h, [N.getX(i), N.getY(i), N.getZ(i)], [nx / l, 2 / l, nz / l]]); rijen = [min(rijen[0], i), max(rijen[1], i)]; }
  return aan => { for (const [i, uit, in_, n0, n1] of net) { P.setY(i, aan ? in_ : uit); N.setXYZ(i, ...(aan ? n1 : n0)); } for (const a of [P, N]) { a.addUpdateRange(rijen[0] * 3, (rijen[1] - rijen[0] + 1) * 3); a.needsUpdate = true; } };
}
const sok = (b, kl, y = 0) => { b.doos(.13, .2, .05, 0, y - .24, 0, kl); b.doos(.21, .09, .05, .04, y - .31, 0, kl); b.doos(.15, .06, .06, 0, y - .06, 0, '#f6f1ea'); };
export { PE, LIJN, WERKX, RONDJE, sok, Y1 };
