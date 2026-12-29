// De maat van de muziek in het gewone dorp: welk liedje er ook speelt, hier staat waar de tellen vallen. De lichten op de boog boven het ijs en de slagen van de schaatsers lopen erop.
// Gemeten in de geluidsbestanden zelf (docs/gereedschap/dorpsmaat.py). maat = tellen per maat, een = tijd van een eerste tel, tel = duur van een tel in seconden. Loopt een koor niet strak, dan staan de tellen er een voor een, en is een het nummer van een eerste tel.
// zin = hoeveel tellen een zin duurt, vaart = hoe vlug de lampen bewegen (deel van een zwaai per tel), vol = hoe vol de muziek klinkt op elke tel, van 0 tot 9
export const MAAT = {
  'jingle': { maat: 4, een: 0.06, tel: 0.5, zin: 8, vaart: 1 / 2, vol: '333334455556666555555556655665555545677778876655555666666665555556668889999888888888888787788888888788999999999999998888988999988899999864200000' },
  'wish': { maat: 4, een: 0.06, tel: 0.46, zin: 8, vaart: 1 / 2, vol: '554444567778877778888888887788778887887776766555666667676666776666667888998888788878888888888888888788899899999999999999988888888888888763100000' },
  'dennenboom': { maat: 4, een: 0.06, tel: 0.5, zin: 16, vaart: 1 / 4, vol: '444433444455555555555566666666655556778888877666666667777788877777778888888777788777777777888888887788888887777777777778889999999999998753100000' },
  'stille': { maat: 4, een: 0.06, tel: 0.52, zin: 16, vaart: 1 / 4, vol: '33322234556777767777666666676677777888888776655555666666665666666677889999999889888877777778877776656667789888899999877777777778777764200000' },
  'koor-jingle': { maat: 2, tellen: [0.19,0.83,1.45,2.03,2.65,3.25,3.9,4.47,5.05,5.7,6.34,6.98,7.63,8.18,8.79,9.36,9.92,10.48,11.05,11.58,12.11,12.62,13.14,13.66,14.16,14.64,15.12,15.61,16.09,16.51,17.03,17.63,18.27,18.83,19.45,20.05,20.65,21.22,21.79,22.36,22.93,23.39,23.83,24.28,24.74,25.2,25.66,26.14,26.65,27.13,27.6,28.12,28.6,29.09,29.59,30.09,30.58,31.09,31.6], een: 0, zin: 8, vaart: 1 / 2, vol: '66767777766789876778999875321356666656688775556789876553100' },
  'koor-wish': { maat: 3, een: 0.709, tel: 0.4, zin: 12, vaart: 1 / 3, vol: '3334567888778878778877777778776655555556788998999988878888888888776555556667789988889999888888889999763210000' },
  'koor-deck': { maat: 4, een: 0.29, tel: 0.4131, zin: 16, vaart: 1 / 2, vol: '555545556666554443354555666645565668887888897776555666889999777655575556666755555557666778887777666766677889876410000' },
  'koor-boom': { maat: 3, tellen: [0.17,0.83,1.49,2.13,2.78,3.41,4.04,4.68,5.33,6.0,6.68,7.39,8.11,8.84,9.58,10.31,11.04,11.75,12.46,13.15,13.85,14.55,15.26,15.98,16.69,17.39,18.07,18.73,19.37,19.99,20.6,21.21,21.81,22.4,22.99,23.59,24.17,24.77,25.37,25.98,26.62,27.28,27.95,28.65,29.37,30.09,30.82,31.55,32.27,33.0,33.72], een: 1, zin: 12, vaart: 1 / 3, vol: '566788888765667889998755568988777766667778889863100' },
  'koor-stille': { maat: 3, een: 0.39, tel: 0.581, zin: 12, vaart: 1 / 3, vol: '55555666655677866677765567888765434456776655545678999988767777765544333210000134444555555678977776755668988765434456888776545567999988866655655433333210000' },
  'dans': { maat: 2, een: 0, tel: 60 / 132, zin: 8, vaart: 1 / 2, vol: '989971011222222222322222233333334443443333333334544333344554444554000' },
  'draai': { maat: 3, een: 0, tel: 0.28, zin: 24, vaart: 1 / 6, vol: '456689999988888888899888888888788899898788899888888889999988888888899888642000' }
};
MAAT.koor = MAAT['koor-jingle'];
const { floor, round, min, max } = Math, klem = (x, a, b) => min(b, max(a, x));
export function leesMaat(L, t) { // [de hoeveelste tel (0 en elke veelvoud van de maat = een eerste tel), duur van een tel op dit moment]
  if (!L.tellen) return [(t - L.een) / L.tel, L.tel]; const B = L.tellen; let a = 0, e = B.length - 2; while (a < e) { const m = (a + e + 1) >> 1; B[m] <= t ? a = m : e = m - 1; } const T = B[a + 1] - B[a]; return [a + (t - B[a]) / T - L.een, T];
}
// De klok: volgt de echte speeltijd van het geluid. Zonder muziek loopt ze rustig op zichzelf verder. n = tel, T = duur van een tel, maat, zin, vol (0 tot 1), speelt = hoeveel muziek er is (0 tot 1, vloeiend), lied = het nummer van het liedje
export function maakMaat() {
  const S = { id: null, t: 0, n: 0, T: .6, maat: 4, zin: 16, vaart: 1 / 4, vol: .4, speelt: 0, sinds: 9, lied: 0 };
  S.stap = (dt, b) => {
    const L = b?.loopt ? MAAT[b.id] : null; S.sinds += dt; S.speelt += ((L ? 1 : 0) - S.speelt) * min(1, dt * 1.4);
    if (!L) { S.id = null; S.T += (.6 - S.T) * min(1, dt); S.n += dt / S.T; S.vol += (.4 - S.vol) * min(1, dt); if (S.maat !== 4) S.maat = 4; S.zin = 16; S.vaart = 1 / 6; return S; }
    if (S.id !== b.id) { S.id = b.id; S.t = b.t; S.sinds = 0; S.lied++; } else if (Math.abs(b.t - S.t) > .3) { S.t = b.t; S.sinds = 0; } else S.t += max(.3 * dt, dt + (b.t - S.t) * min(1, dt * 6)); // de tijd van een audio-element loopt in kleine sprongetjes: hier wordt ze glad
    [S.n, S.T] = leesMaat(L, S.t); S.maat = L.maat; S.zin = L.zin; S.vaart = L.vaart; const i = klem(floor(S.n + (L.tellen ? L.een : 0)), 0, L.vol.length - 1); S.vol += (+L.vol[i] / 9 - S.vol) * min(1, dt * 2.5); return S;
  };
  return S;
}
