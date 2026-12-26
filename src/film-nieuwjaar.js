// Nieuwjaar: middernacht. Het dorp telt samen af, en dan barst het los. Tijd A = seconden na nul: van -20 tot 55.
// Op oudejaarsavond loopt het aftellen gelijk met de echte klok. Van 1 tot 6 januari telt de show zelf af.
// Plaatsen: het plein met de poort en het bord (het hoofdtoneel, telkens uit een andere hoek), en elk een keer: de vijver, de windmolen, het station, de toren, de hoofdweg en de daken
import { rekT } from './showklok.js';
// [tijd na nul, vorm, plaats van -1 tot 1, hoogte, kleur, grootte]: dezelfde knallen zitten in het geluid
const PLAN = [[4.0, 'bol', -0.85, 30.0, 0, 1.0], [4.5, 'chrysant', -0.6071428571428571, 31.3, 4, 1.0], [5.0, 'bol', -0.36428571428571427, 32.6, 1, 1.0], [5.5, 'chrysant', -0.12142857142857144, 33.9, 2, 1.0], [6.0, 'bol', 0.12142857142857144, 35.2, 3, 1.0], [6.5, 'chrysant', 0.3642857142857142, 36.5, 4, 1.0], [7.0, 'bol', 0.6071428571428571, 37.8, 5, 1.0], [7.5, 'chrysant', 0.85, 39.1, 0, 1.0], [12, 'chrysant', 0.55, 38, 3, 1.0], [13, 'goud', -0.55, 39, 4, 1.1], [14, 'bol', 0.1, 40, 1, 1.0], [15, 'chrysant', -0.4, 37, 4, 1.0], [16, 'goud', -0.7, 39, 4, 1.0], [17, 'bol', 0.75, 37, 2, 0.9], [18, 'chrysant', -0.7, 38, 1, 0.9], [19, 'ring', 0.7, 38, 0, 0.9], [20, 'goud', -0.6, 39, 4, 1.3], [21, 'goud', 0.6, 40, 7, 1.3], [22, 'goud', 0, 41, 4, 1.3], [23, 'goud', -0.75, 39, 7, 1.3], [24.0, 'bol', -0.7, 33, 1, 1.0999999999999999], [24.5, 'chrysant', 0.6, 38, 3, 0.95], [25.0, 'palm', 0, 34, 4, 0.95], [25.5, 'ring', -0.4, 39, 2, 0.95], [26.0, 'bol', 0.8, 35, 0, 1.0999999999999999], [26.5, 'goud', -0.8, 40, 5, 0.95], [27.0, 'bol', 0.3, 36, 4, 0.95], [27.5, 'chrysant', -0.1, 41, 1, 0.95], [32.0, 'bol', -0.7, 41, 1, 1.0999999999999999], [32.5, 'goud', 0.6, 37, 3, 0.95], [33.0, 'bol', 0, 33, 4, 0.95], [33.5, 'chrysant', -0.4, 38, 2, 0.95], [34.0, 'palm', 0.8, 34, 0, 1.0999999999999999], [34.5, 'ring', -0.8, 39, 5, 0.95], [35.0, 'bol', 0.3, 35, 4, 0.95], [35.5, 'goud', -0.1, 40, 1, 0.95]];
// De verre beelden, met zicht op heel het dorp, en de molen hebben hun eigen vuurwerkregie. Links en rechts van het midden gelijk of om de beurt, en op dezelfde knallen in het geluid: valt er een halve tel weg, dan is dat om het rustig te houden.
// [tijd na nul, vorm, afstand tot het midden (0 = een knal in het midden, anders een paar), hoogte in de vuurwerkzone (0 = onder, 1 = boven), kleur, grootte]
const GOUD = 4, BLAUW = 2, CHAMPAGNE = 7, ROOD = 0;
const REGIE = [
  // nul: vier over de hele breedte, met het midden vrij onder de grote nul, en een tel later nog een paar
  [0, 'goud', .84, .3, GOUD, 1], [0, 'bol', .46, .55, BLAUW, .85], [1, 'chrysant', .65, .5, CHAMPAGNE, .9],
  // de windmolen: links en rechts om de beurt, hoog boven de wieken
  [8, 'palm', -.42, .5, GOUD, 1], [9, 'bol', .42, .7, ROOD, .95], [10, 'chrysant', -.42, .7, BLAUW, 1], [11, 'bol', .42, .5, GOUD, 1],
  // de fonteinen op de daken: buiten goud, midden blauw, om de beurt
  [28, 'goud', .62, .35, GOUD, 1], [29, 'chrysant', 0, .8, BLAUW, 1.1], [30, 'goud', .62, .35, GOUD, 1], [31, 'chrysant', 0, .8, BLAUW, 1.1],
  // slot, een: links en rechts, dan het midden. Goud en blauw
  [36, 'goud', .62, .5, GOUD, 1], [37, 'chrysant', 0, .55, BLAUW, 1.05], [38, 'chrysant', .62, .5, BLAUW, .95], [39, 'goud', 0, .55, GOUD, 1.1],
  // slot, twee: een golf van links naar rechts. Goud
  [41, 'bol', -.8, .3, GOUD, .72], [41.5, 'bol', -.4, .5, CHAMPAGNE, .72], [42, 'bol', 0, .6, GOUD, .72], [42.5, 'bol', .4, .5, CHAMPAGNE, .72], [43, 'bol', .8, .3, GOUD, .72],
  // slot, drie: de fonteinen rond het dorp gaan aan, het vuurwerk ademt. Blauw en goud
  [44, 'goud', 0, .6, GOUD, 1.15], [45, 'chrysant', .62, .45, BLAUW, .95], [46, 'goud', 0, .6, GOUD, 1.15], [47, 'chrysant', .62, .45, BLAUW, .95],
  // slot, vier: van buiten naar binnen en terug, elke halve tel. Goud en rood
  [48, 'bol', .8, .3, GOUD, .72], [48.5, 'bol', .4, .5, ROOD, .72], [49, 'bol', 0, .6, GOUD, .8], [49.5, 'bol', .4, .5, ROOD, .72], [50, 'bol', .8, .3, GOUD, .72], [50.5, 'bol', .4, .5, ROOD, .72], [51, 'bol', 0, .6, GOUD, .8],
  // het boeket: een boog van gouden wilgen die traag over het dorp uitvalt
  [52, 'goud', 0, .55, GOUD, 1.05], [52, 'goud', .42, .2, CHAMPAGNE, 1.05], [52, 'goud', .84, -.2, GOUD, 1.05]
].flatMap(q => Math.abs(q[2]) > 0 && !(q[0] >= 41 && q[0] <= 43 || q[0] >= 8 && q[0] < 12) ? [q.map((w, i) => i === 2 ? -w : w), q] : [q]);
export default ({ F, k, X, VS, a: A_ }) => {
  const { V3, klem, glad, mx } = A_, a3 = (p, q, u) => p.map((v, i) => v + (q[i] - v) * u), zacht = u => u * u * (3 - 2 * u), MOL = [-34, -41];
  const breed = () => k.camera.aspect > .8, jaar = () => String(k.show.stand.P.jaar); let pn = 0, rn = 0;
  const orde = [], O = (naam, van, tot, o) => { orde.push(naam); F[naam] = { eigen: 1, trein: 2.6, A: van, duur: tot - van, van: -20, ...o, meer: { voeten: 1, ...o.meer }, naam: o.n || naam, /* voeten: iedereen staat van kop tot teen in beeld, of niet */
    zet(T, a) { const S = a.S, r = rekT; Object.assign(S, { van: -20, uit: -12, volk: -36, feestTot: 54, laser: [[0, r(19.6)], [r(24), r(54.6)]], boek: VS.basis.boek.filter(q => q[0] > -10.4 && q[0] < -.5) /* de cijfers 10 tot 1: op nul staat de wens in de lucht, geen 0 */, boom: [0, 1.4], golf: [0, 2.6], op: [0, 1.6], start: 0, ster: 0,
      kerk: [[-30, 0], [-29, 12], [.8, 15], [r(8), 17], [r(15.2), 13], [r(20), 18], [r(24), 16], [r(30), 17], [r(36), 15], [r(44), 17], [r(50), 15]],
      juich: [...Array.from({ length: 10 }, (_, i) => [i - 10, -.16, .42]), [0, -.1, 7.6], [r(8), -.1, 3.6], [r(12), 0, 3.6], [r(16), 0, 3.6], [r(20.2), -.1, 3.4], [r(24), 0, 7.6], [r(32), 0, 3.6], [r(36), -.1, 17]],
      sprong: [...Array.from({ length: 10 }, (_, i) => [i - 10, 1, .55 + i * .04]), [.05, 7, 1.2], [4, 7, 1.1], [r(12), 4, 1], [r(24), 6, 1.1], [r(30), 5, 1.1], [r(36), 7, 1.2], [r(44), 6, 1.1], [r(52), 5, 1.2]], roep: [] }); },
    begin(a) { pn = rn = 0; while (pn < PLAN.length && PLAN[pn][0] < van - .02) pn++; while (rn < REGIE.length && REGIE[rn][0] < van - .02) rn++; o.klaar?.(a); },
    voor(t, dt, a) { a.geenSlee(); const A = van + t; VS.titel = A > -19.85 && A < -17.25; VS.titelTekst = 'De grote nieuwjaarsshow'; /* openingstitel, zoals bij de kerstshow */ if (A < -10.5) { k.dronen.doel = 0; k.dronen.a = 0; } /* voor het aftellen staat er niets in de lucht, ook niet na het klaarzetten */ if (A >= 2.05 && A < 35.5) k.dronen.doel = 0; o.doe?.(t, dt, a, A); while (pn < PLAN.length && PLAN[pn][0] <= Math.min(A + 1, tot - .02)) { const [q, vorm, x, y, c, s] = PLAN[pn++], w = k.dronen.vast; k.dronen.vast = null; X.vuurOpScherm(rekT(q), vorm, x, y, X.VUURKLEUR[c], s * 1.2, klem(q - A, .03, 1)); k.dronen.vast = w; }
      while (rn < REGIE.length && REGIE[rn][0] <= Math.min(A + 1, tot - .02)) { const [q, vorm, x, y, c, s] = REGIE[rn++], [boven, onder, r] = (breed() ? o.zone[1] : o.zone[0]); X.vuurOpPunt(rekT(q), vorm, x, onder + (boven - onder) * y, r * s, X.VUURKLEUR[c], klem(q - A, .03, 1) + (q ? 0 : .07 * Math.abs(x))); } } }; };
  const TK = { tekst: 1 }, POORT = v => () => [-1, 1].flatMap(s => [[s * 2.75, 14.2, 4.75, 2.2, v[0]], [s * 4.15, 14.5, .1, 3.4, v[1]], [s * 5.7, 12.4, 3.05, 2.6, v[2]]]);
  // ---- de laatste seconden van het jaar: elke tel meer licht en meer lasers
  O('dorp', -20, -17, { wijd: 1, n: 'aftellen dorp', cam: u => X.heelDorp(.85 - .23 * zacht(u), -.12 + .14 * u, .26, .4) });
  O('ijs', -17, -15, { n: 'aftellen op het ijs', cam: u => [[-3.9 + .2 * u, 7.8, -8], [-14.6 + .5 * u, 3.2 + .1 * u, 34.8 - .4 * u], 62] , klaar() { k.IJSDANS.aan = null; k.IJS.tijd = k.IJS.n * k.IJS.C + 1.5; for (const m of X.dansers()) if (m.lichtspoor) m.lichtspoor.length = 0; }, doe() { VS.ijs = [1, 1, 1, 1, 0, 0, 0, 0, 0, 0]; } }); // twee koppels, altijd op hetzelfde punt van hun dans: zo blijven ze alle vier helemaal in beeld
  O('bord', -15, -12, { n: 'aftellen bord', meer: TK, cam: u => [[0, 5.9, 12], [-.4 + .4 * u, 4.4 + .1 * u, 25.5 - .6 * u], 58] });
  O('schouders', -12, -10, { n: 'aftellen schuin onder het bord', cam: u => [[-.3, 4.7, 12], [5 - .5 * u, 3.1, 26.4 - .4 * u], 58] });
  O('tien', -10, -7, { n: 'aftellen tien', meer: TK, cam: u => [[0, 9.5 + .2 * u, 0], [.3 - .3 * u, 4.6 - .2 * u, 34.6 - 1 * u], 56] });
  O('roep', -7, -5, { n: 'aftellen roep', meer: { tekst: 1, lamp: [0, 5, 18, 30] }, cam: u => [[.1, 4.5, 24], [-.5 + .7 * u, 3.8, 14.5 + .2 * u], 68] });
  O('hoog', -5, -3, { n: 'aftellen boven het plein', meer: TK, cam: u => [[.6, 8.1, 8], [7.4 - .8 * u, 8.5 - .3 * u, 34.5 - .8 * u], 60] });
  O('drie', -3, 0, { n: 'aftellen drie', meer: { ...TK, grond: POORT([-3, -2, -1]) }, cam: u => [[0, 9.8 + .2 * u, 0], [-.2 + .2 * u, 3.2 + .1 * u, 24.6 - 1 * u], 66] });
  // ---- middernacht
  O('nul', 0, 2.2, { wijd: 1, n: 'slot nul', meer: { ...TK, licht: .8, regie: { pool: .2, waaier: A => ({ k: 2.1, open: .15 + .75 * (1 - Math.exp(-A * 2.6)), hoog: breed() ? 26 : 34, a: '#ffb648', b: '#8fc0ff' }) } }, zone: [[.42, .52, .11], [.34, .5, .17]], cam: u => X.heelDorp(.74 + .06 * zacht(u), .02 - .03 * u, .54, .14), klaar() { this.w = 0; },
    doe(t, dt, a, A) { if (!this.w) { this.w = 1; X.dronenMidden(X.smalBeeld() ? [['Gelukkig', 'nieuwjaar', jaar()]] : [['Gelukkig nieuwjaar ' + jaar()]], .92, X.smalBeeld() ? .088 : .12, .12, 84, .3, ['#ffb638', '#ffe2a0'], rekT(.02), rekT(1), rekT(2.15)); } } }); // op nul: de wens in de lucht, samen met het publiek dat ze roept
  O('wens', 2.2, 4, { n: 'iedereen juicht', meer: { salvo: 'publiek', lamp: [0, 5, 18, 46] }, cam: u => [[.1 - .1 * u, 1.6, 28], [.4 - .5 * u, 9.4 + .3 * u, 15.6 - .2 * u], 61] });
  O('plein', 4, 8, { n: 'slot plein', meer: { ...TK, salvo: 'plein' }, cam: u => [[0, 12, 0], [-.3 + .6 * u, 2.5, 31.2 + .4 * u], 66] });
  // een gezin kijkt naar het vuurwerk: aan de voet van de molen, en later midden op de hoofdweg
  const KIJKT = (P, naar, a) => P.forEach(([x, z], i) => a.gz(i, { x, z, y: k.hoogte(x, z), ry: Math.atan2(naar[0] - x, naar[2] - z), blik: [naar[0] + (i - 1.5) * 6, 34, naar[2] - 40], ...(i % 2 ? { juich: 1 } : i ? { wijs: { k: 0, p: [naar[0], 34, naar[2] - 40] } } : {}) }));
  const BIJMOLEN = [[-32.3, -34.4], [-31.5, -34.9], [-30.8, -35.2], [-30.1, -35.6]];
  O('molen', 8, 12, { n: 'de windmolen', zone: [[.1, .27, .15], [.1, .27, .15]], meer: { lamp: [MOL[0] + 5.5, 8, MOL[1] + 9, 90], grond: () => [-3.4, 3.4].map(w => [MOL[0] + 1.9 + w * .91, MOL[1] + 4.1 - w * .42, .1, 3.4]) }, cam: u => [[MOL[0] - .6, 16, MOL[1]], [-26.2 - .3 * u, 3.8 + .3 * u, -26.6 - .3 * u], 85], doe(t, dt, a) { KIJKT(BIJMOLEN, [MOL[0], 0, MOL[1]], a); } });
  // enkel de locomotief met haar kolenwagen: zo staat alles wat er rijdt helemaal in beeld
  O('station', 12, 16, { n: 'het station feest mee', trein: 1.265, treinV: .02, /* de trein rijdt zichtbaar het station binnen: bijna stilstaan leek op een beeld dat bleef hangen */ meer: { grond: () => [85, 76, 88, 73.5].map(g => [Math.sin(g * Math.PI / 180) * 41, Math.cos(g * Math.PI / 180) * 41, 3.35]) }, cam: u => { const h = .932 + .004 * u, r = 35.6 - .2 * u; return [[39.7, 5.2, 10.1], [Math.sin(h) * r, 6.3 + .2 * u, Math.cos(h) * r], 77]; },
    klaar() { k.trein.delen.forEach((d, i) => { d.g.visible = i < 2; }); }, voorbij() { k.trein.delen.forEach(d => { d.g.visible = true; }); } });
  O('jaartal', 16, 20, { n: 'het jaartal op de toren', cam: u => [[.5, 10.6, -17.5], [5.3 - .3 * u, 8.8 + .4 * u, 2.6 - .4 * u], 68] });
  // ---- even adem: het goud valt op de gezichten
  O('gezichten', 20, 24, { n: 'slot gezichten', meer: { salvo: 'publiek' }, cam: u => [[-1.2, 2.5, 25], [4.4 - .3 * u, 2.4, 16.4], 58 - 2 * u], doe(t, dt, a, A) { if (A % 1 < dt + 1e-3) a.flits(new V3(Math.floor(A) % 2 ? -8 : 8, 18, 4), 110, '#ffc66a'); } });
  // ---- de grote show: waaiers over de hele hoofdweg, dan de daken, dan de lasers boven het plein
  const LAAN = [56, 52, 48, 44, 40]; // van dichtbij naar ver
  O('laan', 24, 28, { n: 'de hoofdweg vol fonteinen', weg: LAAN.flatMap(z => [[-3.6, z, 3.4], [3.6, z, 3.4]]), meer: { grond: () => LAAN.flatMap((z, i) => [[-2.1, z, .1, 4.2, rekT(24 + i * .5)], [2.1, z, .1, 4.2, rekT(24 + i * .5)]]) }, cam: u => [[0, 8, 10], [.1 - .2 * u, 3.4 - .5 * u, 66.8], 54], doe(t, dt, a) { KIJKT([[-1.1, 58.1], [-.4, 57.7], [.35, 58], [1, 57.6]], [0, 0, 0], a); } });
  O('daken', 28, 32, { n: 'fonteinen op de daken', zone: [[.09, .28, .15], [.1, .3, .22]], cam: u => [[0, 9.4, 0], [.6 - 1.2 * u, 12.4 + .8 * u, 52.5 - .5 * u], 70], meer: { regie: { pool: .45 }, grond: () => [48, 109, 139].flatMap(a => [-a, a]).map(a => { const h = X.HUIZEN.find(q => q.a === a); return [h.x, h.z, h.h + h.g + .15, 6]; }) } });
  O('lasers', 32, 36, { weg: [[-6.4, 25.4, .8]], n: 'lasers boven het plein', meer: { salvo: 'publiek' }, cam: u => [[.2 + .8 * u, 10.6 + .4 * u, 8], [-9.8 + .6 * u, 2.6 + .3 * u, 28.4 - .3 * u], 69] });
  // ---- alles samen, met de wens in de lucht
  const RING = [[-7.4, 31.2], [7.4, 31.2], [-13.5, 33.4], [13.5, 33.4], [-21, 29.2], [21, 29.2], [-29, 20.5], [29, 20.5], [-34, 9], [34, 9], [-35.4, -4], [35.4, -4]];
  // de regie: hooguit twee soorten licht tegelijk. Eerst vuurwerk met een lage waaier van lasers achter de huizen, vanaf 44 vuurwerk met de fonteinen rond het dorp. De wens staat erboven, in haar eigen stuk lucht
  const WAAIER = A => { const dip = w => 1 - .97 * Math.exp(-(((A - w) / .25) ** 2)), aan = glad(36, 36.6, A) * (1 - glad(53.6, 54.6, A)) * dip(40.5) * dip(44.5) * dip(48.5) /* even gedoofd terwijl de kleur wisselt: geen sprong */, blauw = A >= 40.5 && A < 44.5 || A >= 48.5; return { k: 2.7 * aan, open: .5 + .35 * zacht(.5 - .5 * Math.cos((A - 36) * Math.PI / 4)), hoog: breed() ? 30 : 40, a: blauw ? '#8fc0ff' : '#ffb648', b: blauw ? '#cfe2ff' : '#ffe0a0' }; }; // de lasers blijven het hele slot aan: een ordelijke waaier die ademt en om de vier tellen van kleur wisselt
  O('slot', 36, 55, { wijd: 1, n: 'groot slot', trein: 2.2, treinV: .06, zone: [[.385, .5, .112], [.33, .5, .18]], meer: { tekst: 1, licht: .78, regie: { pool: .3, waaier: WAAIER }, grond: () => RING.map(([x, z], i) => [x, z, .1, 12, rekT(44 + (i >> 1) * .25)]) },
    cam: u => X.heelDorp((breed() ? .68 : .76) + .2 * zacht(klem(u * 1.1, 0, 1)), .07 - .12 * u, .54, .14), klaar() { this.w = 0; },
    doe(t, dt, a, A) { if (!this.w) { this.w = 1; X.dronenMidden(X.smalBeeld() ? [['Gelukkig', 'nieuwjaar', jaar()]] : [['Gelukkig nieuwjaar ' + jaar()]], .92, X.smalBeeld() ? .088 : .12, .12, 84, .45, ['#ffb638', '#ffe2a0'], rekT(36.1), rekT(42), rekT(54.9)); } } });
  return { orde, van: -20, start() { X.feestvolk.begin(X.menigte, X.mensen); }, stop() { X.feestvolk.stop(); } };
};
