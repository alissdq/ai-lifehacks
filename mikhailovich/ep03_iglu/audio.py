# Procedural soundtrack for ep03 (igloo): wintery folk music + blizzard/snow SFX synced to scene.html timings.
# python3 audio.py narration.mp3 out.wav
import sys, json, subprocess, numpy as np
from scipy.signal import butter, sosfilt

SR = 44100; END = 123.6; N = int(SR * END)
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
BPM = 100; beat = 60 / BPM; bar = beat * 4
# night: Am F C G | Am F G E ; dawn: C G Am F (brighter)
progN = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62]), (57, [57, 60, 64]), (53, [53, 57, 60]), (55, [55, 59, 62]), (52, [52, 56, 59])]
progD = [(48, [48, 52, 55]), (55, [55, 59, 62]), (57, [57, 60, 64]), (53, [53, 57, 60])]
scaleN = [69, 71, 72, 74, 76, 79, 81]; scaleD = [72, 74, 76, 79, 81, 84]
music = np.zeros(N); pad = np.zeros(N)
def celesta(f, d):
    n = int(d * SR); tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * tt) + .35 * np.sin(2 * np.pi * 2 * f * tt) * np.exp(-tt / .15) + .12 * np.sin(2 * np.pi * 4.01 * f * tt) * np.exp(-tt / .06)) * np.exp(-tt / .5) * np.minimum(1, tt / .003)
DAWN = 116.24
nb = int(END / bar) + 1
for b in range(nb):
    t0 = b * bar
    if t0 >= END: break
    dawn = t0 >= DAWN - .01
    root, ch = (progD[b % 4] if dawn else progN[b % 8])
    scale = scaleD if dawn else scaleN
    add(music, t0, pl(note(root - 12), beat * 1.8, .2) * env(int(beat * 1.8 * SR), .003, .5), .55)
    add(music, t0 + 2 * beat, pl(note(root - 5), beat * 1.6, .2) * env(int(beat * 1.6 * SR), .003, .45), .4)
    for k, bt in enumerate([1, 2, 3, 3.5] if dawn else [1, 3]):
        for j, nn in enumerate(ch):
            add(music, t0 + bt * beat + j * .015, pl(note(nn + 12), beat * .9, .6) * env(int(beat * .9 * SR), .002, .2), .13)
    for k in range(8):
        r = (b * 37 + k * 11) % 10
        if r < (6 if dawn else 4):
            deg = (b * 3 + k * 2 + (r % 3)) % len(scale); nn = scale[deg]
            if k % 2 == 0: nn = min(scale, key=lambda s: min(abs((s - c) % 12) for c in ch) + abs(s - nn) * .05)
            add(music, t0 + k * beat / 2, celesta(note(nn + 12), 1.2), .09 if not dawn else .12)
    tt = np.arange(int(bar * SR)) / SR; sg = np.zeros_like(tt)
    for nn in ch:
        for dt in (-.12, .12): f = note(nn) * 2 ** (dt / 12); sg += np.sin(2 * np.pi * f * tt) + .3 * np.sin(4 * np.pi * f * tt)
    sg *= np.minimum(1, tt / .3) * np.minimum(1, (bar - tt) / .3)
    add(pad, t0, sg, .035)
music += lp(pad, 1500)
music *= np.clip(np.arange(N) / SR / .3, 0, 1)
tsec = np.arange(N) / SR
music *= 1 - .7 * np.clip((tsec - 119.6) / .3, 0, 1) * np.clip((122.6 - tsec) / .2, 0, 1)   # hush for the punchline
fade = np.clip((END - tsec) / 1.2, 0, 1); music *= fade

# ---------------- sfx ----------------
sfx = np.zeros(N)
def thud(t, g=.5, f=70, br=.6):
    n = int(.4 * SR); tt = np.arange(n) / SR; x = np.sin(2 * np.pi * f * tt * (1 - tt * .5)) * np.exp(-tt / .08) + lp(noise(.4), 900) * np.exp(-tt / .05) * br
    add(sfx, t, x, g)
def crunch(t, g=.3, d=.18):
    x = bp(noise(d), 600, 5000); tt = np.arange(len(x)) / SR; grit = (rng.uniform(0, 1, len(x)) > .85) * 1.0
    add(sfx, t, x * grit * np.exp(-tt / (d * .4)) * 2.2, g)
def whoosh(t, d=.45, g=.35, f0=400, f1=2500):
    x = noise(d); n = len(x); f = np.linspace(f0, f1, n); out = np.zeros(n)
    for s in range(0, n, 2048): out[s:s + 2048] = bp(x[s:s + 2048], f[s] * .7, f[s] * 1.3)
    e = np.sin(np.linspace(0, np.pi, n)) ** 2; add(sfx, t, out * e, g)
def pop(t, g=.18):
    n = int(.12 * SR); tt = np.arange(n) / SR; add(sfx, t, np.sin(2 * np.pi * (500 + 900 * tt / .12) * tt) * np.exp(-tt / .03), g)
def plink(t, g=.3, f=1600):
    n = int(.35 * SR); tt = np.arange(n) / SR; add(sfx, t, np.sin(2 * np.pi * f * tt * (1 + tt * 1.5)) * np.exp(-tt / .06), g)
def creak(t, d, g=.25):
    n = int(d * SR); tt = np.arange(n) / SR; pulses = (np.sin(2 * np.pi * 38 * tt) > .97) * 1.0
    x = bp(pulses + noise(d) * .05, 300, 1800) * np.minimum(1, tt / .1) * np.clip((d - tt) / .1, 0, 1); add(sfx, t, x * 3, g)
def hiss(t, d, g=.25, lo=2500, hi=9000, a=.08, r=.2):
    x = bp(noise(d), lo, hi); n = len(x); tt = np.arange(n) / SR; e = np.minimum(1, tt / a) * np.minimum(1, (d - tt) / r); add(sfx, t, x * e, g)
def bell(t, g=.25, f0=660):
    n = int(2.5 * SR); tt = np.arange(n) / SR; x = sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt / d) for f, a, d in [(f0, 1, 1.2), (f0 * 2.01, .5, .6), (f0 * 2.98, .3, .35), (f0 * .5, .4, 1.5)]); add(sfx, t, x, g)

# hook: walls, roof, collapse
for i in range(4): thud(.45 + i * .35, .45, 75); crunch(.45 + i * .35, .25)
whoosh(1.9, .35, .2); thud(2.3, .55, 60)
creak(4.45, .55, .3)
x = noise(1.4); tt = np.arange(len(x)) / SR; add(sfx, 4.98, lp(x, 1200) * np.exp(-tt / .3) * 1.4 + np.sin(2 * np.pi * 50 * tt) * np.exp(-tt / .12) * 1.6, .75)
# shoveling + loose snow crumbling
for k in range(3): t0 = 12.9 + k * 1.96; crunch(t0, .4, .3); whoosh(t0 + .25, .3, .12, 800, 3000)
x = lp(noise(1.6), 1500); tt = np.arange(len(x)) / SR; add(sfx, 15.1, x * np.minimum(1, tt / .1) * np.exp(-tt / .6), .35)
for k in range(12): crunch(15.1 + rng.uniform(0, 1.2), .15, .1)
# sawing the dense drift
for k in range(int(1.5 / .45)): t0 = 19.6 + k * .449; x = bp(noise(.38), 1200, 6000) * np.sin(np.linspace(0, np.pi, int(.38 * SR))) * (1 + .5 * np.sin(2 * np.pi * 60 * np.arange(int(.38 * SR)) / SR)); add(sfx, t0, x, .35)
thud(21.25, .4, 90); crunch(21.25, .3)
# blocks placed (low rows then the dome)
for k in range(12): thud(22.95 + k * .17, .22 + rng.uniform(0, .1), 85 + rng.uniform(-10, 10), .4)
whoosh(24.85, .4, .2); thud(25.3, .5, 60)
creak(25.6, .9, .3)
x = noise(1.2); tt = np.arange(len(x)) / SR; add(sfx, 26.6, lp(x, 1500) * np.exp(-tt / .25) * 1.3 + np.sin(2 * np.pi * 55 * tt) * np.exp(-tt / .1) * 1.4, .7)
for k in range(26): thud(28.1 + k * .175, .18 + rng.uniform(0, .08), 85 + rng.uniform(-10, 12), .4)
thud(32.95, .4, 70)
# wind whistling through the gaps
n = int(3.0 * SR); tt = np.arange(n) / SR; fw = 900 + 250 * np.sin(2 * np.pi * .9 * tt) + 120 * np.sin(2 * np.pi * 2.3 * tt)
x = np.sin(2 * np.pi * np.cumsum(fw) / SR) * .5 + bp(noise(3.0), 700, 2200) * .6; add(sfx, 36.9, x * np.minimum(1, tt / .3) * np.clip((3 - tt) / .5, 0, 1), .22)
# plastering the gaps
for k in range(14): t0 = 39.9 + k * .26; x = bp(noise(.2), 400, 3000) * np.sin(np.linspace(0, np.pi, int(.2 * SR))); add(sfx, t0, x, .12)
# cold draft through the door
whoosh(47.9, 1.6, .25, 300, 1200)
# platform, tunnel, bench, boughs
thud(50.95, .4, 55); crunch(51.0, .25)
for k in range(4): thud(52.65 + k * .16, .25, 80)
thud(60.65, .35, 60); crunch(60.7, .2)
for k in range(9): t0 = 63.0 + k * .11; x = bp(noise(.25), 2500, 9000) * np.exp(-np.arange(int(.25 * SR)) / SR / .07); add(sfx, t0 + .3, x, .18)
# match + candle
x = bp(noise(.35), 2000, 9000); tt = np.arange(len(x)) / SR; add(sfx, 68.3, x * np.exp(-tt / .1) * (1 + rng.uniform(0, 1, len(x))), .35)
hiss(68.45, .8, .06, 500, 2500, .05, .5)
# drips
for t0 in [74.35, 74.8, 75.7, 76.5, 77.3]: plink(t0, .28, 1500 + rng.uniform(-200, 300))
# trickle and freezing crackle
x = bp(noise(4.0), 1500, 6000) * (rng.uniform(0, 1, int(4.0 * SR)) > .97); add(sfx, 76.8, x * 1.5, .25)
for k in range(30): t0 = 80.9 + rng.uniform(0, 2.4); n = int(.03 * SR); add(sfx, t0, bp(noise(.03), 3000, 10000) * np.exp(-np.arange(n) / SR / .006), .3)
# vent: poke, cap pops, steam
crunch(91.0, .3); thud(91.5, .45, 90); whoosh(91.5, .5, .25, 600, 3000)
for k in range(10): crunch(91.6 + rng.uniform(0, .9), .12, .08)
thud(94.6, .4, 70)
# eating snow, teeth chattering
crunch(98.7, .4, .25); crunch(98.95, .3, .2)
for k in range(22): t0 = 99.6 + k * .1 + rng.uniform(0, .03); n = int(.025 * SR); add(sfx, t0, bp(noise(.025), 1500, 5000) * np.exp(-np.arange(n) / SR / .005), .25)
# burner + boiling + sip
whoosh(103.8, .3, .25, 500, 2500); hiss(103.9, 3.3, .1, 300, 2500, .1, .3)
for k in range(30): t0 = 104.3 + rng.uniform(0, 2.8); plink(t0, .05, 500 + rng.uniform(0, 600))
x = bp(noise(.4), 300, 1800); tt = np.arange(len(x)) / SR; add(sfx, 105.7, x * np.sin(np.pi * tt / .4) ** 2, .2)
# stick + scarf flapping
crunch(111.65, .35); whoosh(111.6, .4, .2)
for k in range(30): t0 = 112.0 + k * .14; add(sfx, t0, bp(noise(.05), 300, 2000) * env(int(.05 * SR), .002, .015), .08)
# morning: crawling out, village bells
for k in range(6): crunch(116.6 + k * .2, .35, .25)
thud(116.7, .3, 60)
bell(121.0, .08, 660); bell(122.0, .07, 660); bell(122.9, .06, 660)

# wind bed: calm -> blizzard -> calm; muffled when we are inside the igloo
tt = np.arange(N) / SR
storm = np.clip((tt - 9.2) / 1.4, 0, 1) * (1 - np.clip((tt - 114.5) / 2.1, 0, 1))
inside = np.zeros(N)
for a, b in [(36.82, 69.9), (73.56, 93.34), (95.6, 107.26)]: inside[(tt >= a) & (tt < b)] = 1
inside = lp(inside, 3)
wl = lp(noise(END), 500); wh = bp(noise(END), 600, 2400)
gust = 1 + .5 * np.sin(2 * np.pi * .13 * tt) + .3 * np.sin(2 * np.pi * .37 * tt + 1)
wind = (wl * 1.2 + wh * .5 * storm) * gust * (.15 + .85 * storm)
windIn = lp(wl, 250) * (.15 + .85 * storm)
sfx += (wind * (1 - inside) * .17 + windIn * inside * .14)
sfx += lp(noise(END), 300) * .05 * (tt < 6.78)  # hook: soft night ambience
# blizzard roar when the igloo gets buried
x = bp(noise(3.2), 300, 2500); t2 = np.arange(len(x)) / SR; add(sfx, 107.3, x * np.sin(np.pi * t2 / 3.2), .4)
for c in [18.9, 29.7, 41.4, 54.6, 63.4, 70.0, 80.6, 92.6, 100.0]: pop(c, .16)

# ---------------- mix with ducking ----------------
narr = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1], '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
narr = np.frombuffer(narr, np.float32).astype(np.float64); narr = np.pad(narr, (0, max(0, N - len(narr))))[:N]
envl = lp(np.abs(narr), 4) ; envl = envl / (envl.max() + 1e-9)
duck = 1 - .55 * np.clip(envl * 6, 0, 1)
mix = narr * 1.0 + music * .8 * duck + sfx * .9
import os
if os.environ.get('STATS'):
    for a in range(0, int(END), 6):
        sl = slice(a * SR, (a + 6) * SR); r = lambda x: 20 * np.log10(np.sqrt(np.mean(x[sl] ** 2)) + 1e-9)
        print(a, 'narr %.1f music %.1f sfx %.1f' % (r(narr), r(music * .8 * duck), r(sfx * .9)))
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
peak = np.abs(mix).max(); mix = mix / peak * .95
st = np.stack([mix, mix], 1)
import wave
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print('ok', len(mix) / SR)
