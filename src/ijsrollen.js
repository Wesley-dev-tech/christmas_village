// Wie er in de nieuwjaarsfilm op het ijs is. Iedereen is iemand: een eigen soort, een eigen snelheid en een eigen manier om over het ijs te trekken.
// lid: d0 tot d9 = de tien in kostuum, b1 tot b22 = de anderen. vorm = hoe de leden bij elkaar horen. v = snelheid (m/s). weg = hoe ze trekken. slag = seconden per twee slagen (de mars telt 120 per minuut), tel = op welke tel ze afzetten
// stil = [begin, duur]: dan staan ze stil of draaien ze op hun plaats, sprong = tijden waarop ze loskomen
export const VAN = -21.5, STAP = .25, N = 370, DEEL = [39.25, 39], LAAG = [27.25, 23]; // het hele verloop, en de aparte stukken voor het lange beeld van 40 tot 48 en voor het lage beeld van 28 tot 32 (begin, aantal stappen)
const sier = 'oversteken', S = (naam, lid, vorm, v, weg, slag, tel, o = {}) => ({ naam, lid, vorm, v, weg, slag, tel, ...o });
export const ROLLEN = [
  S('wals', ['d0', 'd1'], 'dans', 1.5, 'zwerf', 1, 0),
  S('hand', ['d2', 'd3'], 'naast', 1.9, 'acht', 2, .5),
  S('draai', ['d4', 'd5'], 'naast', 1.4, sier, 2, 1, { stil: [[-15.5, 2], [9, 2.4], [25.5, 2.4], [30, 2.2], [34, 2.4], [52.5, 2.4], [58, 2.4]] }),
  S('zwaan', ['d6'], 'alleen', 2, 'acht', 2, 0),
  S('axel', ['d7'], 'alleen', 2.4, sier, 1, .5, { sprong: [-15, -10.8, 9, 11, 25.5, 27.5, 30, 33.5, 35, 50, 53, 58, 60, 66] }),
  S('tol', ['d8'], 'alleen', 1.7, 'zwerf', 2, 1.5, { stil: [[-15.4, 2.6], [-11.6, 2.4], [9.4, 2.6], [26, 2.6], [30.2, 2.6], [34, 2.6], [50, 2.6], [57, 2.6], [66, 2.6]] }),
  S('leunt', ['d9'], 'alleen', 2.1, 'slinger', 2, .25),
  S('snel', ['b1'], 'alleen', 2.9, sier, 2, 0),
  S('sier', ['b2'], 'alleen', 1.8, 'slinger', 2, 1),
  S('achteruit', ['b3'], 'alleen', 1.5, 'zwerf', 1, .5, { van: -13 }),
  S('onhandig', ['b5'], 'alleen', 1.05, 'zwerf', 1, .25, { van: -15 }),
  S('trekt', ['b7', 'b10'], 'voor', .85, 'zwerf', 2, .5),
  S('stel', ['b9', 'b4'], 'naast', 1.25, 'acht', 2, 1.5, { van: -14 }),
  S('sliert', ['b11', 'b6', 'b13'], 'sliert', 1.7, 'slinger', 1, 0, { van: -11.5 }),
  S('valt', ['b17'], 'alleen', 1.7, sier, 1, .75, { van: -16, stil: [[-11.4, 3.2], [8.9, 3.2], [25.1, 3.2], [34, 3.2], [51, 3.2], [58, 3.2]] }),
  S('opa', ['b19'], 'alleen', .75, 'acht', 4, 0),
  S('uitslover', ['b21'], 'alleen', 2.2, 'zwerf', 1, 0, { van: -15.5, sprong: [-11, 8.5, 10.5, 24.5, 26.5, 29, 32.5, 34.5, 49, 52, 57, 60], stil: [[11, 1.4], [27, 1.4], [35, 1.4], [52.5, 1.4], [60.5, 1.4]] }),
  S('jacht', ['b15', 'b20'], 'jacht', 2, 'zwerf', .5, 0, { van: -9 }),
  S('remt', ['b8'], 'alleen', 2.3, sier, 1, .25, { van: -12.5, stil: [[-10.6, 1.6], [9.7, 1.8], [26, 1.8], [30.4, 1.6], [35, 1.6], [50, 1.6], [57, 1.6]] }),
  S('rondje', ['b12', 'b14'], 'rondje', .35, 'zwerf', 2, 0, { van: -8 }),
  S('filmt', ['b16'], 'alleen', .55, 'zwerf', 4, 1, { van: -10 }),
  S('beginner', ['b18'], 'alleen', .3, 'rand', 2, .5, { van: -17 }),
  S('slalom', ['b22'], 'alleen', 1.9, 'slinger', 1, .75, { van: -7 }),
];
// het lange beeld van 40 tot 48: twee van hen zijn dan het schaatspaar vooraan (ijsduo.js), de anderen blijven achteraan
export const ACHTERAAN = [
  S('wals', ['d0', 'd1'], 'dans', 1.1, 'zwerf', 1, 0), S('hand', ['d2', 'd3'], 'naast', 1.2, 'zwerf', 2, .5), S('leunt', ['d5'], 'alleen', 1.4, 'zwerf', 2, 1), S('zwaan', ['d6'], 'alleen', 1.5, 'zwerf', 2, 0), S('axel', ['d7'], 'alleen', 1.5, 'zwerf', 1, .5, { sprong: [41, 43.5, 46] }), S('tol', ['d9'], 'alleen', 1.1, 'zwerf', 2, 1.5, { stil: [[41.5, 2.4], [45.5, 2.4]] }),
  S('opa', ['b19'], 'alleen', .6, 'zwerf', 4, 0), S('trekt', ['b7', 'b10'], 'voor', .6, 'zwerf', 2, .5), S('beginner', ['b18'], 'alleen', .25, 'rand', 2, .5),
];
// het lage beeld van 28 tot 32: drie van hen zoeken de lens op (ijslens.js), de anderen laten daar het ijs vrij
export const LENSVRIJ = ROLLEN.filter(r => !['b2', 'b3', 'b5'].includes(r.lid[0]));
export const ruimte = vorm => vorm === 'alleen' ? [[0, .5]] : vorm === 'naast' ? [[0, .82]] : vorm === 'dans' ? [[0, .72]] : vorm === 'rondje' ? [[0, .95]] : vorm === 'voor' ? [[0, .86]] : vorm === 'sliert' ? [[0, .5], [.78, .5], [1.56, .5]] : [[0, .5], [1.35, .5]]; // [meter achter de eerste, straal]
