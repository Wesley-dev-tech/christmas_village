// De kunstschaatsers op de dorpsvijver schaatsen op de muziek die op dat moment speelt. Hun banen en hun kunsten blijven die van de ijsshow van veertig seconden; hier komt enkel de tijd vandaan.
// Elk heeft zijn eigen tel en zijn eigen tred: de ene zet af op elke tel, de andere op de eerste van de maat, nog een ander glijdt vier tellen door. Een sprong landt op een tel, een pirouette begint op een tel.
const { sin, PI, round, max, min } = Math, klem = (x, a, b) => min(b, max(a, x)), lot = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const VLUCHT = { axel: [.6, .44], dubbel: [.62, .47], spreid: [.6, .44], worp: [.64, .5] }; // [seconden los van het ijs, hoogte in meter]: volgens de zwaartekracht, en nooit langer dan een echte sprong
// per groepje (0, 2, 3 en 5 zijn solisten, 1, 4 en 6 koppels): [om de hoeveel tellen een slag, op welke tel] in twee of vier, in drie, en in heel vlugge maten (dan telt een hele maat als een tel)
const TRED = [[[2, 0], [3, 0], [1, 0]], [[2, 1], [3, 0], [1, 0]], [[1, 0], [1, 0], [1, 0]], [[4, 1], [3, 1], [2, 0]], [[4, 2], [3, 0], [2, 1]], [[2, 1], [3, 2], [1, 0]], [[2, 0], [3, 0], [2, 0]]];
export function maakDorpsijs({ maat, IJS, KUNSTEN, H }) {
  const KUNST = KUNSTEN.map(K => K.map(([soort, a, b, o]) => [soort, a, b, o, b - a, a, b])), S = { KUNST, Tu: .5, y: 0, T: .5, t: 0 }; let f = 1; // KUNST = de kunsten, met hun tijden verschoven naar de dichtste tel. Het vijfde getal is de duur van vroeger: daar hangt het aantal toeren aan vast
  S.stap = dt => { S.t += dt; // hoeveel de ijsshow opschuift: even snel als de muziek, en een tikje vlugger of trager tot de tellen op elkaar liggen
    const vlug = maat.T < .35; S.T = vlug ? maat.T * maat.maat : maat.T; S.y = vlug ? maat.n / maat.maat : maat.n; S.soort = vlug ? 2 : maat.maat === 3 ? 1 : 0; S.Tu = 40 / round(40 / S.T);
    const e = S.y - IJS.u / S.Tu, wil = S.Tu / S.T * (1 + klem((e - round(e)) * 1.6, -.15, .15)); f += (wil - f) * min(1, dt * 5);
    for (const K of KUNST) for (const k of K) { const l = VLUCHT[k[0]]?.[0] || 0, a = round((k[5] + l) / S.Tu) * S.Tu - l, b = l ? a + k[4] : a + max(1, round(k[4] / S.Tu)) * S.Tu, bezig = IJS.u > min(a, k[1]) - 2.1 && IJS.u < max(b, k[2]) + 3.1; for (const [i, d] of [[1, a - k[1]], [2, b - k[2]]]) k[i] += bezig ? klem(d, -.22 * dt, .22 * dt) : d; } // bij een ander liedje schuift wat bezig is heel zacht mee
    return dt * f;
  };
  S.fase = (m, tred) => { // waar deze schaatser in zijn slag zit: een hele slag links en rechts is een hele cirkel, op een kwart en drie kwart is de afzet op zijn verst
    const [b, o] = tred ? S.soort === 0 ? tred : S.soort === 1 ? [tred[0] === 1 ? 1 : 3, tred[1] % 3] : [tred[0] > 2 ? 2 : 1, 0] : TRED[m.plek][S.soort], snel = b === 1 && S.soort === 0 && S.T < .47 ? 2 : b, eigen = (lot(m.plek * 3 + (m.paar || 0)) - .5) * .05 / S.T, doel = PI * ((S.y - o - eigen) / snel) + PI / 2, v = PI / (snel * S.T); const dt = S.t - (m.ijsTijd ?? -9); m.ijsTijd = S.t; if (dt > .3) return m.ijsFase = doel; // wie net in beeld komt, staat meteen goed
    let e = doel - (m.ijsFase += v * dt); e -= PI * round(e / PI); m.ijsFase += klem(e, -.3 * v * dt, .3 * v * dt); return m.ijsFase; };
  // ieder zijn eigen manier van schaatsen, tussen de kunsten door
  S.stijl = (m, w, t) => {
    const p = m.plek, s = sin(m.ijsFase), arm = (k, a, b, c, g) => { const q = H.a[k]; q[0] += (a - q[0]) * g; q[1] += (b - q[1]) * g; q[2] += (c - q[2]) * g; };
    if (p === 0) { const vl = sin(m.ijsFase * .5 + 1); for (const k of [0, 1]) arm(k, -.15 - .1 * vl, 1.3 + .4 * vl, -.12, .8 * w); H.hx -= .1 * w; } // de zwaan: brede, trage armen
    else if (p === 2) { for (const k of [0, 1]) arm(k, .58, .12, .5, .85 * w); H.buk += .2 * w; H.hx -= .22 * w; } // de langebaanrijder: diep, met de handen op de rug
    else if (p === 3) { arm(0, -.9 + .3 * s, .75, -.3, .7 * w); arm(1, .35, 1.35 + .15 * s, -.15, .7 * w); H.lz += .05 * s * w; H.hy = .35 * sin(t * .7) * w; } // de danseres: een arm voor, een opzij
    else if (p === 5) { for (const k of [0, 1]) arm(k, .25 - .2 * (k ? s : -s), 1 + .25 * (k ? s : -s), -.3, .75 * w); H.lz += .08 * s * w; } // wiegt van been naar been
    else H.hy = (m.paar ? 1 : -1) * .45 * max(0, sin(t * .5 + p * 2)) * w; // de koppels kijken af en toe naar elkaar
  };
  return S;
}
