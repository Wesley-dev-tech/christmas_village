// Wie er in het gewone dorp mee op het ijs staat, naast de tien kunstschaatsers. Iedereen is iemand: een eigen soort, een eigen snelheid, een eigen tred en een eigen weg. Ze komen er een voor een bij naarmate het donkerder wordt.
// naam = welk karakter (de houding staat in ijsvolk.js), vorm = hoe de leden bij elkaar horen, v = snelheid (m/s), weg = hoe ze trekken, tred = [om de hoeveel tellen een slag, op welke tel], plek = waar ze aan de rand staan tijdens de kür (graden), rand = hoe ver van de sneeuw
// wie = [lichaam, muts, jas, broek, muts- of sjaalkleur, huid, haar]: lichaam m, v of k (kind), muts 0 = geen, 1 = met pompon, 2 = punt. stil = [begin, duur]: dan staan ze stil of draaien ze op hun plaats, sprong = tijden waarop ze loskomen
export const STIL = [32.2, 39.8]; // de kür van de kunstschaatsers: iedereen kijkt en klapt mee
const G = (naam, vorm, v, weg, tred, plek, wie, o = {}) => ({ naam, vorm, v, weg, tred, plek, wie, ...o });
export const POORT = { az: 211.5, r: 6.6 }; // hier stappen ze het ijs op en af, via het plankje over de sneeuwrand tussen de twee banken: die plek blijft vrij
export const GROEPEN = [
  G('opa', 'alleen', .75, 'acht', [4, 0], 236, [['m', 1, '#6b4a30', '#3a3f52', '#c23a52', '#f1c9a5', '#b9b4ae']]),
  G('beginner', 'alleen', .35, 'rand', [2, 1], 90, [['v', 1, '#e0a63c', '#4c4a55', '#f4efe6', '#f7d8be', '#9a4a26']], { rand: .02 }),
  G('trekt', 'voor', .85, 'zwerf', [2, 0], 262, [['m', 1, '#27496d', '#3a4468', '#d8293c', '#eebd9c', '#3a261b'], ['k', 1, '#ff7a26', '#39507a', '#5fd0ff', '#f5cfb2', '#a8713a']]),
  G('leunt', 'alleen', 1.9, 'slinger', [2, 1], 312, [['v', 0, '#2f8f92', '#26324a', '#f4efe6', '#d99f78', '#231c1a']]),
  G('hand', 'naast', 1.5, 'acht', [2, 0], 30, [['m', 2, '#33364f', '#2a3a66', '#1f8a55', '#8f5c3c', '#231c1a'], ['v', 1, '#e88fa6', '#4c4a55', '#ffffff', '#b87a52', '#231c1a']]),
  G('onhandig', 'alleen', 1.05, 'zwerf', [1, 0], 150, [['m', 1, '#8fb84a', '#6a5642', '#e0662f', '#f5cfb2', '#9a4a26']]),
  G('sliert', 'sliert', 1.5, 'slinger', [2, 1], 180, [['v', 2, '#5b56b8', '#3a4468', '#d5202f', '#f7d8be', '#d9b36c'], ['m', 1, '#d4283a', '#39507a', '#f0b03a', '#eebd9c', '#6b452a'], ['v', 1, '#2fa3a0', '#4c4a55', '#e88fa6', '#8f5c3c', '#231c1a']]),
  G('tol', 'alleen', 1.6, 'zwerf', [2, 0], 120, [['v', 0, '#b8478f', '#3a2f4a', '#f4efe6', '#f5cfb2', '#8c3b1e']], { stil: [[4, 2.6], [15.4, 2.8], [25, 2.6]] }),
  G('wals', 'dans', 1.1, 'zwerf', [2, 0], 4, [['m', 0, '#1f5a41', '#2a3a66', '#d8293c', '#f1c9a5', '#6b452a'], ['v', 1, '#f0e6d6', '#7a2a4a', '#d8293c', '#f5cfb2', '#d9b36c']]),
  G('valt', 'alleen', 1.5, 'oversteken', [2, 1], 60, [['k', 2, '#ffd23a', '#3f7fc4', '#d5202f', '#d99f78', '#3a261b']], { stil: [[9.2, 3.2], [23.6, 3.2]] }),
  G('zwaan', 'alleen', 1.8, 'acht', [2, 0], 288, [['v', 0, '#d9d2c2', '#5a6be0', '#f4efe6', '#f7d8be', '#4a2f1d']]),
  G('remt', 'alleen', 2.1, 'oversteken', [1, 0], 336, [['k', 1, '#e8323f', '#2a3a66', '#ffd23a', '#8f5c3c', '#231c1a']], { stil: [[7.4, 1.8], [20.2, 1.8], [29, 1.6]] }),
];
// hoeveel groepjes er op het ijs staan: overdag, in de schemer en in het donker. Met de tien kunstschaatsers erbij zijn dat 12, 18 en 27 mensen
export const OPIJS = { dag: 2, schemer: 6, avond: 12 };
export const ruimte = vorm => vorm === 'alleen' ? [[0, .5]] : vorm === 'naast' ? [[0, .82]] : vorm === 'dans' ? [[0, .72]] : vorm === 'voor' ? [[0, .86]] : [[0, .5], [.78, .5], [1.56, .5]]; // [meter achter de eerste, straal]
// Wie er rond het ijs staat. rij W = de westkant (tussen de vijver en het spoor), rij Z = de smalle strook aan de zuidkant, rij R = rechts vooraan. Ze komen in deze volgorde toe en vertrekken in de omgekeerde: zo loopt er nooit iemand door een ander.
// az = plek in graden rond de vijver, r = afstand tot het midden, wie = m, v of k (kind), hond = er loopt een hond mee, bank = ze zitten. vorm = waar elk staat in het groepje: [opzij, naar achter, gedraaid]. doet = wat ze graag doen, elk iets anders
// kijk = de schaatsers volgen, klets = praten, wijs, zwaai = wuiven naar een schaatser (en die wuift terug), kus, klap = op de tel, dein = wiegen, armen = wiegen met de armen in de lucht, film, choco = drinken, koud = stampen en wrijven, om = zich omdraaien en naar ons wuiven, tenen (op de tenen staan), spring en huppel (een rondje) voor de kinderen
const P = (rij, az, r, wie, doet, o = {}) => ({ rij, az, r, wie, doet, ...o });
export const PUBLIEK = [
  P('W', 287, 9.45, 'vm', ['choco kijk klets', 'choco wijs klets'], { bank: 1, oud: 1 }),
  P('W', 277.5, 9.1, 'vk', ['wijs klets zwaai klap', 'spring zwaai tenen wijs'], {}),
  P('W', 269.5, 9.1, 'mv', ['film klap om dein', 'zwaai kus armen klets'], {}),
  P('W', 261.5, 9.1, 'mk', ['choco klets wijs', 'zwaai spring tenen om'], {}),
  P('Z', 341, 9, 'vkm', ['klets zwaai wijs klap', 'tenen spring zwaai', 'film klap klets'], { vorm: [[-.66, .02, -.35], [.06, -.12, .2], [.68, .08, .75]] }),
  P('Z', 353.5, 9.05, 'vv', ['klets choco dein', 'klets armen om klets'], { vorm: [[-.33, 0, -1], [.36, .14, .9]] }),
  P('W', 239, 10.4, 'vm', ['choco dein klets', 'koud klap klets armen'], {}),
  P('W', 276, 10.4, 'mvm', ['klets klap dein', 'film armen klets', 'choco klets wijs'], {}),
  P('Z', 4, 9.4, 'mv', ['koud klap wijs klets', 'armen kus klap zwaai'], { vorm: [[-.3, .3, -.5], [.27, -.18, .25]] }),
  P('W', 266.5, 10.35, 'kv', ['spring wijs tenen', 'dein wijs klets'], {}),
  P('W', 257, 10.4, 'vkm', ['armen klap wijs', 'wijs spring zwaai', 'choco klets dein'], {}),
  P('W', 248, 10.4, 'vm', ['klap dein zwaai armen', 'choco klets wijs'], {}),
  P('Z', 16, 9.9, 'm', ['wijs zwaai dein klap'], { hond: 1, vorm: [[0, 0, .35]] }),
  P('W', 272, 11.5, 'mv', ['film klap dein', 'armen klets zwaai'], {}),
  P('W', 262.5, 11.5, 'vmv', ['dein klap klets', 'armen choco klets', 'film klets klap'], {}),
  P('W', 252, 11.5, 'mkv', ['dein wijs klets', 'zwaai spring tenen', 'klap armen dein'], {}),
  P('W', 243, 11.6, 'mm', ['choco klets koud', 'klap klets armen'], {}),
  P('R', 50, 9.3, 'mv', ['choco klets wijs', 'zwaai klap om armen'], { vorm: [[-.36, .1, -.8], [.34, -.04, .55]] }),
  P('R', 26.5, 9.1, 'kvm', ['huppel tenen zwaai huppel', 'klets klap wijs dein', 'dein klets film'], { vorm: [[.76, .1, 0], [-.06, -.06, -.45], [-.68, .22, -1]], huppel: [.32, .8] }),
  P('R', 40, 9.15, 'vk', ['armen choco klap', 'spring om huppel'], { vorm: [[.34, 0, .3], [-.38, .05, -.3]], huppel: [.3, .8] }),
  // enkel in het donker, als het echt druk wordt: een tweede rij rechts vooraan en een koppel naast de voet van de boog
  P('R', 58, 9.25, 'vm', ['klets choco wijs', 'dein klap armen'], { vorm: [[-.32, .05, -.5], [.32, 0, .4]] }),
  P('R', 32.5, 10.35, 'mv', ['film dein klets', 'choco zwaai klap'], { vorm: [[-.34, 0, -.45], [.33, .08, .35]] }),
  P('R', 22, 10.3, 'vkm', ['klets wijs dein', 'tenen spring zwaai', 'klap armen klets'], { vorm: [[-.62, .04, -.35], [.02, -.1, .1], [.64, .02, .6]] }),
];
export const RONDOM = { dag: { W: 4, Z: 2, R: 1 }, schemer: { W: 7, Z: 3, R: 2 }, avond: { W: 13, Z: 4, R: 6 } }; // hoeveel groepjes per rij
// hoeveel plaats de tien kunstschaatsers rond het midden van hun groepje nodig hebben op tijd u: een koppel in de dodenspiraal of bij een worp maakt een veel grotere cirkel
const GROOT = [[1, 18.2, 24.2, 2.4], [1, 27.6, 31.4, 1.95], [4, 5.6, 9.4, 1.95], [6, 13.4, 17.2, 1.95]];
export const nodig = (i, u) => { let r = i === 1 || i === 4 || i === 6 ? .92 : .6; for (const [j, a, b, R] of GROOT) if (i === j && u > a && u < b) r = Math.max(r, r + (R - r) * Math.min(1, (u - a) / .6, (b - u) / .6)); return r; };
