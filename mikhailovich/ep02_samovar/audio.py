# Procedural soundtrack for ep02 v2: light folk music (plucked strings, bass, accordion pad) + SFX synced to scene.html timings.
# python3 audio.py narration.mp3 out.wav
import sys, json, subprocess, numpy as np
from scipy.signal import butter, sosfilt

SR = 44100; END = 106.5; N = int(SR * END)
rng = np.random.default_rng(7)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def add(buf, t, x, g=1.0):
    i = int(t * SR); j = min(N, i + len(x))
    if i < N and j > i: buf[i:j] += x[: j - i] * g
def env(n, a=.005, r=.2):
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r); return e
def noise(d): return rng.standard_normal(int(d * SR))

# ---------------- music ----------------
def pluck(f, d, bright=.5):
    n = int(d * SR); p = max(2, int(SR / f)); buf = rng.uniform(-1, 1, p) * 1.0
    buf = lp(np.concatenate([buf, buf]), 2000 + bright * 6000)[:p]; out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]; buf[i % p] = .5 * (buf[i % p] + buf[(i + 1) % p]) * .996
    return out
_pcache = {}
def pl(f, d, bright=.5):
    k = (round(f, 2), d, bright)
    if k not in _pcache: _pcache[k] = pluck(f, d, bright)
    return _pcache[k]
def note(n): return 440 * 2 ** ((n - 69) / 12)
BPM = 116; beat = 60 / BPM; bar = beat * 4
# G D Em C | G C D G
prog = [(55, [55, 59, 62]), (50, [50, 54, 57]), (52, [52, 55, 59]), (48, [48, 52, 55]), (55, [55, 59, 62]), (48, [48, 52, 55]), (50, [50, 54, 57]), (55, [55, 59, 62])]
scale = [67, 69, 71, 74, 76, 79, 81]  # G major pentatonic-ish
music = np.zeros(N); pad = np.zeros(N)
nb = int(END / bar) + 1
for b in range(nb):
    t0 = b * bar; root, ch = prog[b % 8]
    # bass: root on 1, fifth on 3
    add(music, t0, pl(note(root - 12), beat * 1.6, .2) * env(int(beat * 1.6 * SR), .003, .45), .55)
    add(music, t0 + 2 * beat, pl(note(root - 5 - 12 + 12 if root < 52 else root - 5 - 12), beat * 1.6, .2) * env(int(beat * 1.6 * SR), .003, .45), .45)
    # balalaika strum: off-beat chords with tremolo on beats 2,4
    for k, bt in enumerate([1, 2.5, 3, 3.5]):
        for j, nn in enumerate(ch):
            add(music, t0 + bt * beat + j * .012, pl(note(nn + 12), beat * .9, .7) * env(int(beat * .9 * SR), .002, .18), .16)
    # melody: deterministic pentatonic phrase, 8th notes with rests
    for k in range(8):
        r = (b * 37 + k * 11) % 10
        if r < 6 and not (b % 8 == 7 and k > 4):
            deg = (b * 3 + k * 2 + (r % 3)) % len(scale); nn = scale[deg]
            if nn % 12 not in [x % 12 for x in ch] and k % 2 == 0: nn = min(scale, key=lambda s: min(abs((s - c) % 12) for c in ch) + abs(s - nn) * .05)
            add(music, t0 + k * beat / 2, pl(note(nn + 12), beat * .8, .9) * env(int(beat * .8 * SR), .002, .22), .2)
    # accordion-ish pad: detuned saws, lowpassed
    tt = np.arange(int(bar * SR)) / SR; sg = np.zeros_like(tt)
    for nn in ch:
        for dt in (-.15, .15): f = note(nn) * 2 ** (dt / 12); sg += 2 * ((tt * f) % 1) - 1
    sg *= np.minimum(1, tt / .08) * np.minimum(1, (bar - tt) / .08) * (1 + .15 * np.sin(2 * np.pi * 5.5 * tt))
    add(pad, t0, sg, .03)
music += lp(pad, 1800)
# intro sting + ending soft
music *= np.clip(np.arange(N) / SR / .3, 0, 1)
fade = np.clip((END - np.arange(N) / SR) / 1.5, 0, 1); music *= fade

# ---------------- sfx ----------------
sfx = np.zeros(N)
def whoosh(t, d=.45, g=.35):
    x = noise(d); n = len(x); f = np.linspace(400, 2500, n); out = np.zeros(n)
    for s in range(0, n, 2048): out[s:s + 2048] = bp(x[s:s + 2048], f[s] * .7, f[s] * 1.3)
    e = np.sin(np.linspace(0, np.pi, n)) ** 2; add(sfx, t, out * e, g)
def clunk(t, g=.5, f=110):
    n = int(.35 * SR); tt = np.arange(n) / SR; x = np.sin(2 * np.pi * f * tt * (1 - tt * .6)) * np.exp(-tt / .07) + bp(noise(.35), 1500, 5000) * np.exp(-tt / .01) * .6
    add(sfx, t, x, g)
def pop(t, g=.25):
    n = int(.12 * SR); tt = np.arange(n) / SR; add(sfx, t, np.sin(2 * np.pi * (500 + 900 * tt / .12) * tt) * np.exp(-tt / .03), g)
def hiss(t, d, g=.25, lo=2500, hi=9000, a=.08, r=.2):
    x = bp(noise(d), lo, hi); n = len(x); tt = np.arange(n) / SR; e = np.minimum(1, tt / a) * np.minimum(1, (d - tt) / r); add(sfx, t, x * e, g)
def chug(t, g=.3):
    x = bp(noise(.22), 300, 2500) * env(int(.22 * SR), .004, .05); add(sfx, t, x, g)
def clack(t, g=.35):
    n = int(.15 * SR); tt = np.arange(n) / SR; x = (np.sin(2 * np.pi * 380 * tt) * .6 + bp(noise(.15), 800, 3000)) * np.exp(-tt / .02); add(sfx, t, x, g)
def knock(t, g=.6):
    n = int(.2 * SR); tt = np.arange(n) / SR; x = (np.sin(2 * np.pi * 180 * tt) + .5 * np.sin(2 * np.pi * 420 * tt)) * np.exp(-tt / .03) + bp(noise(.2), 600, 2500) * np.exp(-tt / .008); add(sfx, t, x, g)
def whistle(t, d, g=.35):
    n = int(d * SR); tt = np.arange(n) / SR; vib = 1 + .004 * np.sin(2 * np.pi * 6 * tt)
    x = sum(a * np.sin(2 * np.pi * f * vib * tt) for f, a in [(880, 1), (1047, .8), (1760, .3), (2094, .2)]) + bp(noise(d), 800, 3000) * .5
    e = np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .15); add(sfx, t, x * e, g)
def cluck(t, g=.25):
    n = int(.09 * SR); tt = np.arange(n) / SR; f0 = 700 + rng.uniform(-80, 120); x = np.sin(2 * np.pi * f0 * tt * (1 + tt * 3)) * np.sin(np.pi * tt / .09) ** 2
    x = bp(x + .3 * noise(.09) * np.sin(np.pi * tt / .09), 500, 3000); add(sfx, t, x, g)
def bell(t, g=.25):
    n = int(1.6 * SR); tt = np.arange(n) / SR; x = sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt / d) for f, a, d in [(1320, 1, .6), (2640 * 1.01, .5, .3), (3960 * .99, .25, .2)]); add(sfx, t, x, g)

T = dict(lid=19.5, cylinder=24.3, rod=28.3, chest=36.4, flanges=48.6, brake=58.7, valve=68.6, exhaust=78.0, whistle=88.6, springs=93.1, cab=96.4)
for k, v in T.items(): whoosh(v - .1); clunk(v + .55, .45, 95 if k in ('cab', 'springs') else 130)
whoosh(12.0); clunk(12.75, .6, 80)                      # cart lands
whoosh(13.15, .5, .25); clunk(13.85, .4, 150)           # samovar onto the deck
whoosh(66.85, .4, .25); clunk(67.5, .35, 160)           # lid back
for c in [20.9, 25.1, 28.9, 33.3, 37.1, 48.95, 59.4, 69.3, 79.6]: pop(c, .18)
pop(5.2, .2); pop(53.5, .2)
# hill roll rumble
x = lp(noise(4.6), 220) * 1.5; tt = np.arange(len(x)) / SR; add(sfx, 0, x * np.minimum(1, tt / .3) * np.clip((4.6 - tt) / .6, 0, 1), .6)
# steam escaping freely (L4), boiling, pressure creak
hiss(15.1, 3.3, .18, 1500, 7000); x = lp(noise(3.3), 400); add(sfx, 15.1, x * .8, .25)
hiss(21.9, 1.9, .06, 3000, 9000, a=1.5)
hiss(24.6, 3.0, .12, 2000, 8000)  # steam through the pipe
# crash
x = noise(1.0); tt = np.arange(len(x)) / SR; add(sfx, 44.55, bp(x, 200, 4000) * np.exp(-tt / .18) * 1.2 + np.sin(2 * np.pi * 60 * tt) * np.exp(-tt / .15) * 1.5, .7)
for k in range(9): clack(44.6 + k * .05 + rng.uniform(0, .04), .3)
# rails cascade
for k in range(28): clack(45.9 + k * .062 + rng.uniform(0, .02), .22)
for k in range(10): clack(48.0 + k * .05, .15)
# brake squeal + scrape, shop bell
n = int(1.5 * SR); tt = np.arange(n) / SR; add(sfx, 59.9, (np.sin(2 * np.pi * 1900 * tt * (1 + .003 * np.sin(2 * np.pi * 9 * tt))) * .25 + bp(noise(1.5), 1000, 4000) * .6) * np.minimum(1, tt / .05) * np.clip((1.5 - tt) / .3, 0, 1), .22)
bell(61.6, .18)
# lid blown off
x = noise(1.2); tt = np.arange(len(x)) / SR; add(sfx, 65.85, (bp(x, 1500, 9000) * np.exp(-tt / .35) + np.sin(2 * np.pi * 75 * tt) * np.exp(-tt / .08)) * 1.0, .6)
# safety valve puffs
for k in range(3): hiss(69.9 + k * 1.3, .7, .25, 2500, 9000, .02, .25)
# wind
x = lp(noise(4.0), 700); tt = np.arange(len(x)) / SR; add(sfx, 72.6, x * (1 + .6 * np.sin(2 * np.pi * .7 * tt)) * np.minimum(1, tt / .6) * np.clip((4 - tt) / .8, 0, 1), .55)
# fire crackle when draft starts
for k in range(40): t0 = 81.4 + rng.uniform(0, 4.5); n = int(.02 * SR); add(sfx, t0, bp(noise(.02), 2000, 8000) * np.exp(-np.arange(n) / SR / .004), .3)
# chickens + whistle + flapping
for k in range(14): cluck(86.2 + rng.uniform(0, 2.4), .18)
whistle(88.6, 1.0, .3)
for k in range(10): cluck(88.8 + rng.uniform(0, .9), .25)
for k in range(16): t0 = 88.8 + rng.uniform(0, 1); add(sfx, t0, bp(noise(.06), 300, 1500) * env(int(.06 * SR), .002, .02), .3)
# knocks at Mikh's door (Tolik): peaks of sin(13 t)
import math
k0 = math.ceil((102.34 * 13 - math.pi / 2) / (2 * math.pi))
while True:
    tk = (math.pi / 2 + 2 * math.pi * k0) / 13
    if tk > 104.4: break
    knock(tk - .03, .5); k0 += 1

# chugs + rail clacks from the cart motion (same integration as scene.html)
VK = [[0, 0], [29.3, 0], [30.8, .32], [33.0, .22], [33.4, 0], [40.3, 0], [44.54, 1.7], [44.56, 0], [49.8, 0], [51.4, 3.6], [52.27, 4.4], [52.29, 4], [57.75, 4], [57.77, 3.2], [59.9, 3.2], [61.4, 0], [62.9, 0], [65.8, 4.6], [72.8, 4.6], [75.0, 1.6], [76.2, 1.6], [84, 6], [86.05, 6], [86.07, 6.2], [88.4, 6.2], [89.64, 4.4], [94.88, 4], [98.06, 3], [99.6, 2.6], [101.2, 0], [200, 0]]
dt = 1 / 240; d = 0; k = 0; nextChug = .44; nextClack = 1.2; t = 0
while t < 101.5:
    while k < len(VK) - 2 and t >= VK[k + 1][0]: k += 1
    (t0, v0), (t1, v1) = VK[k], VK[k + 1]; v = v0 + (v1 - v0) * min(1, max(0, (t - t0) / (t1 - t0)))
    d += v * dt; t += dt
    if d >= nextChug:
        nextChug += .44
        if t >= 28.3 and t < 100.88 and not (44.6 < t < 49.6): chug(t, .22 if t < 78 else .3)
    if d >= nextClack:
        nextClack += 1.2
        if t > 49.6 and t < 100.88: clack(t, .3 if 89.64 <= t < 93.6 else .1)
# continuous steam/fire bed while running with exhaust (soft)
hiss(78.5, 22, .04, 3000, 9000, 1, 1)

# ---------------- mix with ducking ----------------
narr = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1], '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
narr = np.frombuffer(narr, np.float32).astype(np.float64); narr = np.pad(narr, (0, max(0, N - len(narr))))[:N]
envl = lp(np.abs(narr), 4) ; envl = envl / (envl.max() + 1e-9)
duck = 1 - .55 * np.clip(envl * 6, 0, 1)
mix = narr * 1.0 + music * .5 * duck + sfx * .9
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
peak = np.abs(mix).max(); mix = mix / peak * .95
st = np.stack([mix, mix], 1)
import wave
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print('ok', len(mix) / SR)
