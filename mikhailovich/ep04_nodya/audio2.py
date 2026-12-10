# Procedural soundtrack for ep04 (nodya): night folk music + campfire/forest SFX synced to scene.html timings.
# python3 audio.py narration.mp3 out.wav
import sys, json, subprocess, numpy as np
from scipy.signal import butter, sosfilt

SR = 44100; END = 100.4; N = int(SR * END)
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
DAWN = 87.32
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
music *= 1 - .7 * np.clip((tsec - 91.6) / .3, 0, 1) * np.clip((94.6 - tsec) / .2, 0, 1)   # hush for the punchline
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

def knock(t, g=.35, f=420):
    n = int(.15 * SR); tt = np.arange(n) / SR; x = (np.sin(2 * np.pi * f * tt) + .5 * np.sin(2 * np.pi * f * 2.7 * tt)) * np.exp(-tt / .025) + bp(noise(.15), 800, 4000) * np.exp(-tt / .01) * .6
    add(sfx, t, x, g)
def rustle(t, d, g=.18):
    x = bp(noise(d), 2000, 9000) * (rng.uniform(0, 1, int(d * SR)) > .6); tt = np.arange(len(x)) / SR; add(sfx, t, x * np.sin(np.pi * tt / d) ** .5 * 1.5, g)
def strike(t, g=.35):
    x = bp(noise(.3), 2000, 9000); tt = np.arange(len(x)) / SR; add(sfx, t, x * np.exp(-tt / .08) * (1 + rng.uniform(0, 1, len(x))), g); hiss(t + .1, .5, g * .2, 500, 2500, .03, .3)
def ignite(t, g=.35, d=1.0):
    x = lp(noise(d), 900) + bp(noise(d), 300, 3000) * .5; tt = np.arange(len(x)) / SR; add(sfx, t, x * np.minimum(1, tt / .15) * np.exp(-tt / (d * .5)), g)
def cough(t, g=.3):
    for k, dt in enumerate([0, .28, .5]):
        n = int(.22 * SR); tt = np.arange(n) / SR; x = bp(noise(.22), 250, 1800) * np.exp(-tt / .06) * (1 + .6 * np.sin(2 * np.pi * 140 * tt)); add(sfx, t + dt, x, g * (1 - k * .2))
def chirp(t, g=.06, f0=3200):
    n = int(.12 * SR); tt = np.arange(n) / SR; f = f0 * (1 + .35 * np.sin(np.pi * tt / .12)); add(sfx, t, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / .12), g)

# ---- campfire crackle bed: level follows the fire in scene.html ----
tt = np.arange(N) / SR
def sm(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
small = np.where(tt < 8.1, np.where(tt < 4.3, 1, 1 + (.12 - 1) * sm(4.3, 5.6, tt)) * (1 - sm(5.8, 6.5, tt)), 0)
k = sm(12.3, 12.9, tt); k = k + (.15 - k) * sm(13.9, 14.8, tt); k = k + (1 - k) * sm(15.5, 15.9, tt); k = k + (.15 - k) * sm(16.2, 16.9, tt); k = k + (.8 - k) * sm(17.0, 17.3, tt)
small = small + np.where((tt >= 12.3) & (tt < 19), k * (1 - sm(17.8, 18.8, tt)), 0)
nod = np.zeros(N)
nod += np.where((tt >= 30.7) & (tt < 33.06), sm(30.7, 32.3, tt), 0)
nod += np.where((tt >= 33.06) & (tt < 37), (1 + (.12 - 1) * sm(33.4, 36.0, tt)) * (1 - sm(36.4, 36.9, tt)), 0)
nod += np.where((tt >= 42.0) & (tt < 43.84), sm(42.0, 43.4, tt), 0)
late = np.where(tt >= 47.9, np.where(tt < 52.6, 1.15, 1), 1)
late = np.where(tt >= 83.32, 1 + (.55 - 1) * sm(83.4, 87.0, tt), late); late = np.where(tt >= 87.32, .55 + (.28 - .55) * sm(87.4, 91.0, tt), late)
nod += np.where(tt >= 43.84, late, 0)
fire = np.maximum(nod, small * .8)
rumble = lp(noise(END), 350) * 1.6 + bp(noise(END), 400, 1500) * .25
sfx += rumble * lp(fire, 2) * .13
for i in range(int(END * 22)):  # crackles: short bright clicks, density by fire level
    t0 = rng.uniform(0, END - .1); lv = fire[int(t0 * SR)]
    if rng.uniform() < lv * .85:
        n = int(rng.uniform(.004, .02) * SR); x = bp(rng.standard_normal(n), 1500, 9000) * np.exp(-np.arange(n) / SR / .003); add(sfx, t0, x, .2 * rng.uniform(.3, 1) * lv)
        if rng.uniform() < .08: add(sfx, t0, bp(noise(.05), 300, 1500) * np.exp(-np.arange(int(.05 * SR)) / SR / .012), .25 * lv)
# hook: fire dies, shivering teeth
for k2 in range(18): t0 = 6.5 + k2 * .085 + rng.uniform(0, .02); n = int(.02 * SR); add(sfx, t0, bp(noise(.02), 1500, 5000) * np.exp(-np.arange(n) / SR / .004), .2)
for k2 in range(14): t0 = 7.2 + k2 * .07; n = int(.02 * SR); add(sfx, t0, bp(noise(.02), 1500, 5000) * np.exp(-np.arange(n) / SR / .004), .15)
# lost in the forest: footsteps in snow, an owl
for k2 in range(5): crunch(8.2 + k2 * .43, .3, .2)
for t0 in [10.9, 11.35]:
    n = int(.45 * SR); t2 = np.arange(n) / SR; add(sfx, t0, np.sin(2 * np.pi * 390 * t2 * (1 - t2 * .15)) * np.sin(np.pi * t2 / .45) ** 2, .07)
# ordinary campfire: match, sticks thrown in
strike(12.35, .3); ignite(12.5, .25, .9)
for t0 in [15.65, 17.2]: thud(t0, .25, 120, .5); ignite(t0 + .05, .2, .6)
# two logs dropped
thud(19.32, .7, 55, .8); crunch(19.32, .3); thud(21.12, .6, 65, .7); knock(21.14, .25, 260)
# match fails on the thick log
strike(23.2, .32); hiss(24.35, .4, .08, 1500, 6000, .02, .2)
# tinder pushed in, then the fire runs along the gap
rustle(26.4, 3.2, .16); strike(30.4, .25); ignite(30.7, .4, 1.8)
# no air: the fire chokes and hisses out
hiss(36.2, .8, .1, 800, 4000, .2, .4)
# wedges knocked in, log lifted, fire relights
knock(38.75, .4, 380); knock(38.95, .3, 380); knock(39.25, .4, 360); knock(39.45, .3, 360)
creak(40.4, .7, .25); ignite(42.0, .4, 1.6)
whoosh(42.0, 1.5, .12, 300, 1200)
# top log rolls off, flare
x = lp(noise(.9), 400); t2 = np.arange(len(x)) / SR; add(sfx, 47.9, x * np.sin(np.pi * t2 / .9) * (1 + .5 * np.sin(2 * np.pi * 9 * t2)), .4); thud(48.65, .6, 60, .7); ignite(48.7, .2, .8)
# stakes hammered, log back on top
for i2 in range(4): knock(50.3 + i2 * .22 + .33, .45, 300 + i2 * 20)
creak(52.0, .5, .2); thud(52.6, .45, 70, .6)
# wind turns: gust, coughing in the smoke
whoosh(54.0, 1.6, .3, 200, 1400); whoosh(55.3, 1.4, .2, 250, 1100); cough(56.5, .35); cough(57.3, .25)
# camp turned along the wind
whoosh(58.5, 1.4, .2, 300, 2000)
# reflector wall: posts, poles, boughs
for i2 in range(2): knock(66.1 + i2 * .25 + .3, .4, 320)
for i2 in range(6): thud(66.7 + i2 * .17 + .3, .22, 140, .4); knock(66.7 + i2 * .17 + .3, .15, 280)
rustle(67.6, 1.4, .18)
rustle(72.3, 1.2, .2)
# sparks hit the jacket, swatting
for i2 in range(10): add(sfx, 76.4 + rng.uniform(0, .5), bp(noise(.02), 2000, 9000) * np.exp(-np.arange(int(.02 * SR)) / SR / .004), .3)
for i2 in range(5): t0 = 77.0 + i2 * .25; add(sfx, t0, lp(noise(.06), 1500) * np.exp(-np.arange(int(.06 * SR)) / SR / .015), .3)
rustle(81.1, .8, .15)
# night time-lapse swell
whoosh(83.4, 3.8, .12, 200, 800)
# morning birds
for i2 in range(9): chirp(88.2 + i2 * .35 + rng.uniform(0, .1), .05, 2800 + rng.uniform(0, 900))
for i2 in range(6): chirp(95.5 + i2 * .5 + rng.uniform(0, .1), .04, 3000 + rng.uniform(0, 800))
# punchline: smoking boot hiss + comic descending plinks
hiss(92.4, 2.4, .05, 600, 3000, .3, .5)
for i2, f in enumerate([880, 740, 587, 440]): plink(93.35 + i2 * .14, .16, f)
# forest wind bed (gust when the wind turns)
wl = lp(noise(END), 500); wh = bp(noise(END), 600, 2400)
gust = 1 + .5 * np.sin(2 * np.pi * .13 * tt) + .3 * np.sin(2 * np.pi * .37 * tt + 1)
windy = .25 + .5 * ((tt >= 8.1) & (tt < 12.06)) + .9 * sm(53.9, 54.6, tt) * (1 - sm(57.6, 58.6, tt)) + .35 * ((tt >= 63.26) & (tt < 66.2))
sfx += (wl * 1.0 + wh * .35) * gust * lp(windy.astype(float), 3) * .12
for c in [19.6, 27.4, 34.4, 40.4, 44.4, 50.9, 59.8, 69.0, 72.4, 83.8, 20.2, 41.2, 80.3]: pop(c, .16)
thud(87.74, .8, 60, .5); knock(87.74, .35, 180)  # stamp slam

# ---------------- mix with ducking ----------------
narr = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1], '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
narr = np.frombuffer(narr, np.float32).astype(np.float64); narr = np.pad(narr, (0, max(0, N - len(narr))))[:N]
envl = lp(np.abs(narr), 4) ; envl = envl / (envl.max() + 1e-9)
duck = 1 - .55 * np.clip(envl * 6, 0, 1)
mix = narr * 1.0 + sfx * .9   # no music: voice + real sounds only (like the references)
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
