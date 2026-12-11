# Procedural soundtrack for ep07 (snowmobile): no music, real sounds only, synced to scene.html timings.
# python3 audio.py narration.mp3 out.wav
import sys, json, subprocess, wave, numpy as np
from scipy.signal import butter, sosfilt

SR = 44100; END = 74.4; N = int(SR * END)
rng = np.random.default_rng(7)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
tt = np.arange(N) / SR
def sm(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def win(a, b, f=.03): return sm(a - f, a + f, tt) * (1 - sm(b - f, b + f, tt))   # 0/1 window with short fades (hard cuts)
words = json.load(open('words.json'))
def wt(w, k=0):
    import re
    nrm = lambda s: re.sub(r'[^а-я0-9]', '', s.lower().replace('ё', 'е'))
    hits = [x for x in words if nrm(x[0]).startswith(nrm(w))]; return hits[k][1] if len(hits) > k else 0

sfx = np.zeros(N); eng = np.zeros(N)
def add(buf, t, x, g=1.0):
    i = int(t * SR); j = min(N, i + len(x))
    if i < N and j > i: buf[i:j] += x[: j - i] * g
def thud(t, g=.5, f=70, br=.6, buf=None):
    n = int(.4 * SR); t2 = np.arange(n) / SR; x = np.sin(2 * np.pi * f * t2 * (1 - t2 * .5)) * np.exp(-t2 / .08) + lp(noise(.4), 900) * np.exp(-t2 / .05) * br
    add(sfx if buf is None else buf, t, x, g)
def crunch(t, g=.3, d=.18):
    x = bp(noise(d), 600, 5000); t2 = np.arange(len(x)) / SR; grit = (rng.uniform(0, 1, len(x)) > .85) * 1.0
    add(sfx, t, x * grit * np.exp(-t2 / (d * .4)) * 2.2, g)
def whoosh(t, d=.45, g=.35, f0=400, f1=2500):
    x = noise(d); n = len(x); f = np.linspace(f0, f1, n); out = np.zeros(n)
    for s in range(0, n, 2048): out[s:s + 2048] = bp(x[s:s + 2048], f[s] * .7, f[s] * 1.3)
    add(sfx, t, out * np.sin(np.linspace(0, np.pi, n)) ** 2, g)
def clank(t, g=.35, f=520, d=.6):
    n = int(d * SR); t2 = np.arange(n) / SR; x = sum(a * np.sin(2 * np.pi * f * r * t2) * np.exp(-t2 / (d * dd)) for r, a, dd in [(1, 1, .5), (2.76, .6, .3), (5.4, .4, .15), (8.9, .25, .08)])
    add(sfx, t, x + bp(noise(d), 1500, 7000) * np.exp(-t2 / .01) * .8, g)
def knock(t, g=.35, f=420):
    n = int(.15 * SR); t2 = np.arange(n) / SR; x = (np.sin(2 * np.pi * f * t2) + .5 * np.sin(2 * np.pi * f * 2.7 * t2)) * np.exp(-t2 / .025) + bp(noise(.15), 800, 4000) * np.exp(-t2 / .01) * .6
    add(sfx, t, x, g)
def scrape(t, d, g=.2, lo=900, hi=4000):
    x = bp(noise(d), lo, hi) * (1 + .7 * np.sin(2 * np.pi * 23 * np.arange(int(d * SR)) / SR)); t2 = np.arange(len(x)) / SR; add(sfx, t, x * np.minimum(1, t2 / .05) * np.clip((d - t2) / .1, 0, 1), g)
def hiss(t, d, g=.25, lo=2500, hi=9000, a=.08, r=.2):
    x = bp(noise(d), lo, hi); t2 = np.arange(len(x)) / SR; add(sfx, t, x * np.minimum(1, t2 / a) * np.clip((d - t2) / r, 0, 1), g)
def click(t, g=.2, f=3000):
    n = int(.03 * SR); t2 = np.arange(n) / SR; add(sfx, t, (np.sin(2 * np.pi * f * t2) + bp(noise(.03), 2000, 8000)) * np.exp(-t2 / .004), g)
def ratchet(t, d, g=.12, rate=14):
    for t0 in np.arange(t, t + d, 1 / rate): click(t0, g, 2600 + rng.uniform(-200, 200))
def rubber(t, g=.3):   # belt slap
    n = int(.25 * SR); t2 = np.arange(n) / SR; add(sfx, t, lp(noise(.25), 1200) * np.exp(-t2 / .04) + np.sin(2 * np.pi * 95 * t2) * np.exp(-t2 / .06), g)
def crash(t, g=.8):   # door smashed in: low boom, wood crack, splinters
    thud(t, g, 55, 1.0); thud(t + .03, g * .6, 85, .8)
    n = int(1.2 * SR); t2 = np.arange(n) / SR; add(sfx, t, bp(noise(1.2), 400, 5000) * np.exp(-t2 / .12) * (1 + (rng.uniform(0, 1, n) > .9) * 2), g * .6)
    for k in range(9): knock(t + .08 + rng.uniform(0, .7), g * .25 * rng.uniform(.4, 1), rng.uniform(250, 700))
def weld(a, b, g=.18):   # arc crackle + 100 Hz buzz
    d = b - a; n = int(d * SR); t2 = np.arange(n) / SR
    crack = bp(noise(d), 1500, 9000) * (rng.uniform(0, 1, n) > .7) * (1 + .8 * np.sin(2 * np.pi * 9 * t2) * np.sin(2 * np.pi * 2.3 * t2))
    buzz = np.sign(np.sin(2 * np.pi * 100 * t2)) * .15
    add(sfx, a, (crack + lp(buzz, 1500)) * np.minimum(1, t2 / .04) * np.clip((d - t2) / .05, 0, 1), g)

# ---- the two-stroke «Дружба» engine: firing pulses at f(t) Hz, buzzy and raspy
def engine(a, b, f, g, rough=.3, rattle=0., spray=0.):
    """f, g: arrays (length of segment) or scalars. rattle: track cleat rattle Hz, spray: snow hiss level."""
    d = b - a; n = int(d * SR); t2 = np.arange(n) / SR
    f = np.broadcast_to(f, n) * (1 + .015 * np.sin(2 * np.pi * 3.1 * t2) + rough * .02 * lp(rng.standard_normal(n), 8) * 10)
    ph = np.cumsum(f) / SR; fr = ph % 1
    pulse = np.exp(-fr * 9) * (1 + rough * rng.standard_normal(n) * .5)
    x = bp(pulse, 70, 3500) + hp(rng.standard_normal(n) * np.exp(-fr * 5), 2500) * .25 + lp(np.sign(np.sin(2 * np.pi * ph * 2)), 2500) * .12
    if np.any(rattle): rph = np.cumsum(np.broadcast_to(rattle, n)) / SR % 1; x += bp(rng.standard_normal(n) * np.exp(-rph * 30), 300, 2500) * .9
    if np.any(spray): x += bp(rng.standard_normal(n), 1500, 7000) * spray
    e = np.minimum(1, t2 / .03) * np.clip((d - t2) / .03, 0, 1) * np.broadcast_to(g, n)
    add(eng, a, x * e, 1.0)
def seg(a, b): return np.arange(int((b - a) * SR)) / SR

# ---- beds: outdoor wind / shed room tone with bulb hum
outd = np.zeros(N)
for a, b in [(0, 4.2), (4.2, 7.3), (36.0, 38.5), (48.7, 51.4), (54.9, 74.4)]: outd += win(a, b)
shed = 1 - outd
gust = 1 + .5 * np.sin(2 * np.pi * .13 * tt) + .3 * np.sin(2 * np.pi * .37 * tt + 1)
sfx += (lp(noise(END), 500) + bp(noise(END), 600, 2400) * .35) * gust * outd * .07
sfx += lp(noise(END), 180) * shed * .05 + np.sin(2 * np.pi * 100 * tt) * shed * .006

# S0 hook ride (0–4.2): engine passing by, cleat rattle, snow spray
s = seg(0, 4.2); engine(0, 4.2, 118, .22 + .2 * (s / 4.2) ** 2, .3, 17, .5)
# S1 no track (4.2–7.3): screams in place, rough, revving
s = seg(4.2, 7.3); engine(4.2, 7.3, 160 + 18 * np.sin(2 * np.pi * .9 * s), .42, .5)
# S2 bench (7.3–10.3): the bar slides off and lands
scrape(8.3, 1.0, .12, 700, 3500); clank(9.35, .3, 480, .6); knock(9.4, .2, 300)
# S3 engine onto the frame + welding (10.3–12.9)
thud(10.95, .45, 80, .5); clank(10.97, .3, 360, .5); weld(11.0, 12.9, .1)
# S4 tank + seat (12.9–17.3)
thud(13.7, .35, 120, .4); clank(13.72, .12, 700, .3); thud(15.5, .35, 90, .7)
# S5 engine too fast → sprockets (17.3–27.7)
engine(17.3, 19.9, 172, .3, .4); clank(20.5, .3, 640, .5); clank(20.6, .18, 820, .4)
s = seg(19.9, 27.7); engine(19.9, 27.7, 92, .14 + .04 * sm(5, 5.5, s), .2)
for t0 in np.arange(20.6, 27.6, .085): click(t0, .035, 2200)        # chain ticks
# S6 belt off the roll, cut (27.7–31.6)
rubber(28.1, .25); scrape(28.9, .8, .1, 300, 1500); scrape(30.3, .9, .14, 1200, 5000)
# S7 cleats screwed on (31.6–36.0): a wooden «ток» + a short screw ratchet per cleat
for k in range(20):
    t0 = 31.7 + k * 3.9 / 20; knock(t0, .18, 520 + 30 * (k % 3)); ratchet(t0 + .03, .1, .05, 30)
# S8 first turn (36–38.5): riding, belt slaps off, unloaded scream, he flies into the drift
s = seg(36, 38.5); engine(36, 38.5, 120 + 50 * sm(1.0, 1.4, s), .3, .35, 17 * (1 - sm(1.0, 1.3, s)), .4 * (1 - sm(1.0, 1.4, s)))
rubber(37.0, .5); rubber(37.15, .3); whoosh(37.2, .5, .25, 300, 1500); thud(37.72, .55, 65, .9); crunch(37.72, .5, .4); hiss(37.72, .8, .15, 1500, 6000, .02, .5)
# S9 wheelbarrow rollers + tension bolt (38.5–42.6)
clank(39.2, .25, 300, .5); thud(39.2, .3, 100, .4); clank(39.45, .2, 330, .5); ratchet(41.0, 1.4, .1, 9)
# S10 skis, handlebar, throttle cable (42.6–48.7)
knock(43.3, .3, 260); knock(43.4, .25, 280); clank(45.1, .28, 560, .6); click(46.4, .2, 1800); click(46.6, .15, 2200)
# S11 deep snow, narrow belt sinks (48.7–51.4): engine strains, snow churns
s = seg(48.7, 51.4); engine(48.7, 51.4, 125 - 30 * sm(.4, 1.9, s), .3, .45, 12 * (1 - sm(.4, 1.9, s)), .7)
crunch(49.4, .35, .5); crunch(50.0, .3, .5)
# S12 wide belt, 40 cm (51.4–54.9): tape measure zip
hiss(wt('сорок') - .3, .5, .07, 2000, 7000, .02, .1); click(wt('сорок') + .25, .15, 1500)
# S13 wide belt on top (54.9–57.9)
engine(54.9, 57.9, 112, .24, .3, 9, .45)
# S14 idle; headlight switch (57.9–61.4)
engine(57.9, 61.4, 82, .14, .25)
click(wt('фара') + .15, .35, 1400); click(wt('фара') + .2, .2, 2400)
# S15–17 ride, stamp, no brakes, crash (61.4–74.4)
s = seg(61.4, 69.0); engine(61.4, 69.0, 120 + 8 * sm(4.9, 5.5, s), .26 + .08 * sm(4.9, 7.6, s), .3, 17, .5)
thud(61.5, .55, 60, .5); knock(61.5, .3, 180)                         # stamp
s = seg(69.0, 69.8); engine(69.0, 69.8, 120 * (1 - sm(0, .7, s)) + 20, .3 * (1 - sm(0, .75, s)), .6)   # stalls
crash(69.0, .85); whoosh(69.05, 2.4, .3, 200, 1200); hiss(69.1, 3.5, .1, 1500, 6000, .1, 1.5)   # steam
for k in range(5): crunch(69.4 + k * np.pi / 8 * 1.0, .28, .16)          # neighbour's footsteps on the snow
hiss(70.8, 3.6, .04, 1500, 6000, .3, 1.5)

# ---------------- mix: voice + sounds, engine ducked under the voice ----------------
narr = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1], '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
narr = np.frombuffer(narr, np.float32).astype(np.float64); narr = np.pad(narr, (0, max(0, N - len(narr))))[:N]
envl = lp(np.abs(narr), 4); envl = envl / (envl.max() + 1e-9); duck = 1 - .55 * np.clip(envl * 6, 0, 1)
mix = narr + sfx * .9 + eng * .6 * duck
mix = np.tanh(mix * 1.1) / np.tanh(1.1); mix = mix / np.abs(mix).max() * .95
st = np.stack([mix, mix], 1)
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print('ok', len(mix) / SR)
