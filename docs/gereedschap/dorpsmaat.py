# Meet in de muziekbestanden van het dorp waar de tellen vallen en hoe vol elke tel klinkt, en toont de tabel voor src/dorpsmaat.js. Gebruik: python3 docs/gereedschap/dorpsmaat.py (vraagt ffmpeg, numpy en scipy)
import json, os, subprocess
import numpy as np
from scipy.signal import stft
MAP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); SR = 22050; HOP = 128
def laad(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(MAP, f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, dtype=np.float32)
def aanzet(x):  # hoe sterk er op elk moment iets nieuws klinkt
    f, _, Z = stft(x, SR, nperseg=1024, noverlap=1024 - HOP); S = np.log1p(200 * np.abs(Z[(f >= 30) & (f <= 9000)])); return np.maximum(0, np.diff(S, axis=1, prepend=S[:, :1])).sum(0)
op = lambda F, t: np.interp(t * SR / HOP, np.arange(len(F)), F)
# Jingle Bells van het koor loopt niet strak: [tijd van een gezongen noot, op welke tel ze hoort]
J = [(.19,0),(.5,.5),(.83,1),(1.45,2),(1.74,2.5),(2.03,3),(2.65,4),(3.25,5),(3.9,6),(5.05,8),(7.63,12),(8.18,13),(8.79,14),(9.92,16),(10.48,17),(11.05,18),(11.58,19),(12.11,20),(12.62,21),(13.14,22),(13.66,23),(14.16,24),(16.09,28),(16.51,29),(17.03,30),(17.63,31),(18.27,32),(18.83,33),(19.45,34),(20.65,36),(22.93,40),(23.39,41),(23.83,42),(24.74,44),(25.2,45),(25.66,46),(26.14,47),(26.65,48),(27.13,49),(27.6,50),(28.12,51),(28.6,52),(30.58,56),(31.7,58.2)]
jt = np.interp(np.arange(0, 59), [b for _, b in J], [a for a, _ in J]); jt[1] = .83
BOOM = [0.17, 0.83, 1.49, 2.13, 2.78, 3.41, 4.04, 4.68, 5.33, 6, 6.68, 7.39, 8.11, 8.84, 9.58, 10.31, 11.04, 11.75, 12.46, 13.15, 13.85, 14.55, 15.26, 15.98, 16.69, 17.39, 18.07, 18.73, 19.37, 19.99, 20.6, 21.21, 21.81, 22.4, 22.99, 23.59, 24.17, 24.77, 25.37, 25.98, 26.62, 27.28, 27.95, 28.65, 29.37, 30.09, 30.82, 31.55, 32.27, 33, 33.72]
# naam: bestand, tellen per maat, eerste tel, duur van een tel, of een lijst met tellen en het nummer van een eerste tel
LIED = { 'jingle': ('muziek/jingle.mp3', 4, .06, .5, None, 0), 'wish': ('muziek/wish.mp3', 4, .06, .46, None, 0), 'dennenboom': ('muziek/dennenboom.mp3', 4, .06, .5, None, 0), 'stille': ('muziek/stille.mp3', 4, .06, .52, None, 0),
  'koor-jingle': ('muziek/koor-jingle.mp3', 2, None, None, jt, 0), 'koor-wish': ('muziek/koor-wish.mp3', 3, .709, .4, None, 0), 'koor-deck': ('muziek/koor-deck.mp3', 4, .29, .4131, None, 0), 'koor-boom': ('muziek/koor-boom.mp3', 3, None, None, np.array(BOOM), 1), 'koor-stille': ('muziek/kerknacht.mp3', 3, .39, .581, None, 0), 'dans': ('stem/dans.mp3', 2, 0, 60 / 132, None, 0) }
for n, (f, m, een, T, L, d) in LIED.items():
    x = laad(f); duur = len(x) / SR; F = aanzet(x); t = np.arange(een, duur, T) if L is None else L; q = np.r_[t, 2 * t[-1] - t[-2]]
    r = np.array([np.sqrt((x[max(0, int(a * SR)):int(b * SR)] ** 2).mean() + 1e-12) for a, b in zip(q[:-1], q[1:])]); z = np.convolve(np.pad(r, (m, m), 'edge'), np.ones(2 * m - 1) / (2 * m - 1), 'same')[m:-m]; lo, hi = np.percentile(z, 3), np.percentile(z, 97)
    best = max((op(F, t[1:-1] + s).mean(), s) for s in np.arange(-.2, .2, .005)); print(f"// {n}: aanzet op de tel {op(F, t[1:-1]).mean() / F.mean():.1f} keer het gemiddelde, beste verschuiving {best[1] * 1000:+.0f} ms")
    print(f"'{n}': {{ maat: {m}, " + (f"een: {een}, tel: {T:.5g}" if L is None else f"tellen: {json.dumps([round(float(a), 2) for a in L], separators=(',', ':'))}, een: {d}") + f", vol: '{''.join(str(int(round(a * 9))) for a in np.clip((z - lo) / (hi - lo), 0, 1))}' }}")
