# Word timestamps for narration: faster-whisper word timings aligned to lines.txt -> words.json
import sys, wave, json, re, difflib, numpy as np
from faster_whisper import WhisperModel
w = wave.open(sys.argv[1]); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
segs, _ = WhisperModel("small", device="cpu", compute_type="int8").transcribe(a, language="ru", word_timestamps=True)
hw = [(x.word.strip(), x.start, x.end) for s in segs for x in s.words]
norm = lambda s: re.sub(r"[^а-яё0-9]", "", s.lower().replace("ё", "е"))
ref = open("lines.txt", encoding="utf-8").read().split()
sm = difflib.SequenceMatcher(None, [norm(x) for x in ref], [norm(x[0]) for x in hw], autojunk=False)
T = [None] * len(ref)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal":
        for k in range(i2 - i1): T[i1 + k] = (hw[j1 + k][1], hw[j1 + k][2])
    elif j2 > j1:  # spread replaced span over hypothesis time
        s0, e0 = hw[j1][1], hw[j2 - 1][2]
        for k in range(i2 - i1): T[i1 + k] = (s0 + (e0 - s0) * k / (i2 - i1), s0 + (e0 - s0) * (k + 1) / (i2 - i1))
for i in range(len(T)):  # fill gaps by interpolation
    if T[i] is None:
        p = T[i - 1][1] if i else 0; n = next((T[j][0] for j in range(i + 1, len(T)) if T[j]), p + .3)
        T[i] = (p, min(n, p + .3))
json.dump([[r, round(t[0], 3), round(t[1], 3)] for r, t in zip(ref, T)], open("words.json", "w"), ensure_ascii=False)
print("matched", sum(b.size for b in sm.get_matching_blocks()), "of", len(ref))
