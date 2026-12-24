// De klokken van de show. A = de tijd in het geluid. T = de tijd in het draaiboek: die loopt heel traag als de ster aangaat, traag tijdens de tocht langs de kermis en het elfendorp, en trager in de kerk en bij het koor. Zo krijgt elke plek genoeg tijd
export const REK = [[0, 0], [11.5, 11.5], [14.3, 11.9], [24.9, 22.5], [57.9, 31.5], [76.4, 50], [83.4, 52.5], [88.9, 54.5], [98.4, 64]];
const stuk = (x, j) => { let i = 0; while (i < REK.length - 2 && x > REK[i + 1][j]) i++; return i; };
export const rekT = A => { if (A <= 0) return A; const i = stuk(A, 0), [a, t] = REK[i], [b, u] = REK[i + 1]; return t + (A - a) * (u - t) / (b - a); }, rekA = T => { if (T <= 0) return T; const i = stuk(T, 1), [a, t] = REK[i], [b, u] = REK[i + 1]; return a + (T - t) * (b - a) / (u - t); };
// de tocht: winterkermis, sleeheuvel, sneeuwballen, over de weg naar de werkplaats, de dans rond de elfenboom, de slee laden, de rendierwei, de huisjes, de glijbaan, de koekjes en de treinhalte. Elke wissel valt op een tel (14,4 + 0,5n)
export const TOCHT = { kermis: 24.9, heuvel: 27.9, sneeuw: 30.9, elf: 33.9, boom: 36.4, laad: 40.4, wei: 43.4, huisjes: 46.4, glij: 49.4, koek: 52.4, halte: 54.9, eind: 57.9 }, NAMEN = Object.keys(TOCHT), tochtT = n => rekT(TOCHT[n]);
export const tochtNu = A => { if (A < TOCHT.kermis - 1e-4) return ''; let n = ''; for (const k of NAMEN) if (A >= TOCHT[k] - 1e-4) n = k; return n === 'eind' ? '' : n; };
// de maat voor wie danst: het dansplan is 48 seconden lang en het lied 80, dus het midden wordt nog eens gedanst. De tel loopt altijd gelijk door
export const maat = A => A < 11.9 ? A : A < 14.3 ? 11.9 : A < 46.4 ? A - 2.4 : A < 62.4 ? A - 18.4 : A - 34.4;
// Het vuurwerk en het publiek in het geluid: elke knal van het draaiboek is op deze plekken in de muziek te horen (de band is langer dan het draaiboek, dus sommige stukken klinken twee keer). Zo valt elke knal in beeld gelijk met de knal die je hoort
const KNAL = [[14.3, 30.3, 11.9], [46.4, 54.4, 32.4], [54.4, 78.4, 28], [78.4, 86.4, 44], [86.4, 98.4, 52]];
export const knalA = t => { const uit = KNAL.filter(([a, b, s]) => t >= s && t < s + b - a).map(([a, , s]) => a + t - s); return uit.length ? uit : [rekA(t)]; };
