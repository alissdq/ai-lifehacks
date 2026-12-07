# Builds timeline.json and subs.ass from words.json + lines.txt
import json, re
W = json.load(open("words.json")); lines = [l.split() for l in open("lines.txt", encoding="utf-8").read().strip().split("\n")]
tl = {"duration": 56.0, "lines": []}; i = 0
for ln in lines:
    ws = W[i:i + len(ln)]; i += len(ln)
    tl["lines"].append({"start": ws[0][1], "words": ws})
json.dump(tl, open("timeline.json", "w"), ensure_ascii=False)
key = {"Михайлович","самовар","тележку","пар","трубу","крышкой","давление","цилиндр","поршнем","поршень","шатун","колесо","поехала","забор","рельсы","бортиками","крышку","срывает","предохранительный","клапан","свисток","Поздравляем","паровоз","чай","нечем","куры"}
def t(s): m = int(s // 60); return f"0:{m:02d}:{s - 60 * m:05.2f}"
L = ["[Script Info]", "PlayResX: 720", "PlayResY: 1280", "WrapStyle: 2", "", "[V4+ Styles]",
"Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, Outline, Shadow, Alignment, MarginV",
"Style: S,DejaVu Sans,74,&H00FFFFFF,&H00000000,&H64000000,1,6,3,2,160",
"Style: T,DejaVu Sans,46,&H00FFFFFF,&H00000000,&H64000000,1,4,0,8,90", "",
"[Events]", "Format: Layer, Start, End, Style, Text",
"Dialogue: 0,0:00:00.00,0:00:03.00,T,{\\fad(0,400)}ИЗ САМОВАРА\\N{\\c&H1F8AFF&}В ПАРОВОЗ"]
for l in tl["lines"]:
    groups = []; buf = []
    for w in l["words"]:
        buf.append(w)
        if len(w[0]) > 3 or len(buf) == 2: groups.append(buf); buf = []
    if buf: groups.append(buf)
    for k, g in enumerate(groups):
        s = g[0][1]; e = groups[k + 1][0][1] if k + 1 < len(groups) else g[-1][2] + 0.25
        txt = " ".join(("{\\c&H1F8AFF&}" + w.upper() + "{\\c&HFFFFFF&}") if re.sub(r"[^\wё]", "", w, flags=re.I) in key else w.upper() for w, _, _ in g)
        fs = "\\fs58" if len(" ".join(w for w,_,_ in g)) > 15 else ""
        L.append(f"Dialogue: 0,{t(s)},{t(e)},S,{{{fs}\\fad(40,0)\\t(0,90,\\fscx112\\fscy112)\\t(90,180,\\fscx100\\fscy100)}}{txt}")
open("subs.ass", "w").write("\n".join(L))
print([round(l["start"],2) for l in tl["lines"]])
