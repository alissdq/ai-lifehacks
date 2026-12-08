# Fit a new narration take onto the old line slots so all scene timing stays valid.
# usage: retime.py new.mp3 words_new.json words_old.json out.wav
import sys, json, subprocess, numpy as np
src, wn, wo, out = sys.argv[1:]
lines = open('lines.txt', encoding='utf-8').read().split('\n'); lines = [l for l in lines if l.strip()]
N, O = json.load(open(wn)), json.load(open(wo))
def spans(W):
    r, i = [], 0
    for l in lines:
        n = len(l.split()); r.append((W[i][1], W[i + n - 1][2])); i += n
    return r
sn, so = spans(N), spans(O)
SR = 44100
a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(np.float32)
total = max(so[-1][1] + 1.5, 106.5); y = np.zeros(int(total * SR), np.float32)
for k, ((ns, ne), (os_, oe)) in enumerate(zip(sn, so)):
    pad = .06; seg = a[int(max(0, ns - pad) * SR):int((ne + .12) * SR)]
    want = (oe - os_) + pad + .12; f = (len(seg) / SR) / want; f = min(max(f, .8), 1.25)
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={f:.4f}', '-f', 's16le', '-'], input=seg.astype(np.int16).tobytes(), capture_output=True).stdout
    s = np.frombuffer(p, np.int16).astype(np.float32); st = int(max(0, os_ - pad) * SR)
    n = min(len(s), len(y) - st); y[st:st + n] += s[:n]
    print(k, f'tempo {f:.3f}', f'{ns:.2f}-{ne:.2f} -> {os_:.2f}-{oe:.2f}')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', out], input=np.clip(y, -32768, 32767).astype(np.int16).tobytes())
