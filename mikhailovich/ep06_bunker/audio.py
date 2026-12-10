# Procedural soundtrack for ep06 (bunker): no music, real sounds only synced to scene.html timings.
# python3 audio.py narration.mp3 out.wav
import sys, json, subprocess, numpy as np
from scipy.signal import butter, sosfilt

SR = 44100; END = 82.4; N = int(SR * END)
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


tt = np.arange(N) / SR
def sm(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def clank(t, g=.35, f=520, d=.6):   # metal: inharmonic partials
    n = int(d * SR); t2 = np.arange(n) / SR; x = sum(a * np.sin(2 * np.pi * f * r * t2) * np.exp(-t2 / (d * dd)) for r, a, dd in [(1, 1, .5), (2.76, .6, .3), (5.4, .4, .15), (8.9, .25, .08)])
    add(sfx, t, x + bp(noise(d), 1500, 7000) * np.exp(-t2 / .01) * .8, g)
def scrape(t, d, g=.2, lo=900, hi=4000):
    x = bp(noise(d), lo, hi) * (1 + .7 * np.sin(2 * np.pi * 23 * np.arange(int(d * SR)) / SR)); t2 = np.arange(len(x)) / SR; add(sfx, t, x * np.minimum(1, t2 / .05) * np.clip((d - t2) / .1, 0, 1), g)
def bark(t, g=.12):
    for k2, dt in enumerate([0, .32]):
        n = int(.22 * SR); t2 = np.arange(n) / SR; f = 420 * (1 - t2 * 1.2); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t2 / .07) * np.minimum(1, t2 / .01)
        add(sfx, t + dt, lp(bp(x, 300, 2500), 1800), g * (1 - .2 * k2))
def breath(t, d, g=.12): x = bp(noise(d), 500, 3000); t2 = np.arange(len(x)) / SR; add(sfx, t, x * np.sin(np.pi * t2 / d) ** 2, g)
def drip(t, g=.08): plink(t, g, 1900)
def suck(t, g=.45):   # fridge gasket «чмок»
    n = int(.25 * SR); t2 = np.arange(n) / SR; x = np.sin(2 * np.pi * (180 - 300 * t2) * t2) * np.exp(-t2 / .05) + lp(noise(.25), 700) * np.exp(-t2 / .03); add(sfx, t, x, g); thud(t + .02, g * .6, 75, .3)

# beds: outside wind + room tone inside; outside = shots where the camera is out in the yard
out_ = np.zeros(N)
for a, b in [(0, 3.2), (8.2, 9.3), (15.8, 18.4), (25.9, 31.9), (53.3, 55.4), (59.6, 62.8), (77.0, 82.4)]: out_ += ((tt >= a) & (tt < b))
out_ = lp(out_, 3); inside = 1 - out_
wl = lp(noise(END), 500); wh = bp(noise(END), 600, 2400)
gust = 1 + .5 * np.sin(2 * np.pi * .13 * tt) + .3 * np.sin(2 * np.pi * .37 * tt + 1)
dust = sm(25.9, 26.5, tt) * (1 - sm(28.8, 29.6, tt))
sfx += (wl + wh * .35) * gust * (.35 + .65 * out_ + 1.2 * dust) * .12
sfx += lp(noise(END), 180) * inside * .05                     # cellar room tone
lamp_on = np.where(tt < 4.4, 1, 0) + np.where((tt >= 9.3) & (tt < 35.1), 1, 0)
sfx += bp(noise(END), 200, 900) * (1 + .6 * np.sin(2 * np.pi * 7 * tt)) * lamp_on * inside * .015   # lantern flame

# S0: night yard
bark(1.1, .1); bark(2.4, .07)
# S1: air runs out, lantern sputters, gasping
for k2 in range(5): breath(4.5 + k2 * .42, .38, .1)
hiss(5.0, .7, .05, 400, 2000, .05, .3); pop(5.55, .08)
for k2 in range(3): breath(6.4 + k2 * .55, .45, .07)
# S2: iron lid up, ladder down
creak(8.35, .8, .3); clank(8.3, .25, 260, .5); thud(9.15, .45, 70, .5); clank(9.17, .3, 240, .7)
for k2 in range(7): knock(9.45 + k2 * .3, .28, 300 + 20 * (k2 % 2)); creak(9.5 + k2 * .3, .12, .1)
drip(12.4); drip(13.6)
# S3b: wipes his forehead, sigh
breath(14.4, .9, .14)
# S4a: dig
for t0 in [16.15, 17.0, 17.85]: crunch(t0, .4, .22); thud(t0 + .05, .3, 90, .6)
for t0 in [16.6, 17.45, 18.25]: rustle(t0, .25, .2)
# S4b: pipes slide in
scrape(18.4, .55, .18); clank(18.95, .4, 420, .7); scrape(19.9, .55, .16); clank(20.45, .35, 460, .7)
# S5: air flows
whoosh(21.7, 2.0, .08, 200, 900); whoosh(23.6, 2.0, .08, 300, 1200)
# S6: dust gust outside, bucket filter goes on
whoosh(26.0, 2.6, .25, 200, 1400); clank(29.95, .35, 380, .5); thud(29.97, .2, 110, .3)
# S7: clean air goes down
whoosh(32.1, 2.4, .1, 250, 1000)
# S8: lantern out, darkness; bike lowered in
hiss(35.05, .5, .08, 500, 2500, .02, .3); pop(35.4, .06)
thud(38.1, .55, 65, .7); clank(38.12, .2, 620, .5)
for t0 in [39.0, 39.35, 39.9, 40.4]: knock(t0, .15, 900)
# S9b + S13: pedalling — chain ticks and dynamo hum
for a, b in [(41.1, 46.2), (67.0, 71.8)]:
    for t0 in np.arange(a + .3, b - .1, .11): add(sfx, t0, bp(noise(.01), 2500, 8000) * np.exp(-np.arange(int(.01 * SR)) / SR / .002), .12)
    sel = (tt >= a) & (tt < b); ramp = sm(a + .2, a + 1.4, tt) * (1 - sm(b - .4, b, tt))
    sfx += (np.sin(2 * np.pi * 110 * tt) + .4 * np.sin(2 * np.pi * 220 * tt) + .2 * np.sign(np.sin(2 * np.pi * 55 * tt))) * ramp * sel * .025
plink(42.5, .2, 2100); hiss(42.55, 1.0, .015, 3000, 8000, .05, .5)
# S10: periscope goes up through the roof
scrape(48.5, .7, .14, 600, 2500); clank(49.2, .22, 700, .4); plink(50.2, .07, 2600)
# S11: the lid leaks cold — whistle through the gaps
x = noise(4.2); t2 = np.arange(len(x)) / SR; add(sfx, 55.4, bp(x, 1300, 1700) * np.clip(t2 / .6, 0, 1) * np.clip((4.2 - t2) / .4, 0, 1) * (1 + .4 * np.sin(2 * np.pi * .9 * t2)), .12)
# S12a: carries the fridge door across the snow
for k2 in range(6): crunch(59.75 + k2 * .55, .3, .2)
# S12b: pulls the door shut — gasket «чмок»
creak(62.95, 1.2, .2); suck(64.35, .5)
# S13: stamp
thud(67.15, .8, 60, .5); knock(67.15, .35, 180)
# S14: pushes the door: it won't open
for t0 in np.arange(72.6, 74.2, .13): knock(t0, .25, 240 + rng.uniform(0, 40)); clank(t0, .06, 300, .2)
breath(73.2, .5, .1)
# S15: grandma crunches across the snow with the bucket
for k2 in range(10): crunch(74.6 + k2 * .628, .22, .18)
for t0 in [75.5, 77.4, 79.6]: creak(t0, .25, .06)
bark(79.0, .06)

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
