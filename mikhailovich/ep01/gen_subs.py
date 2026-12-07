# Builds subs.ass (word-by-word captions) from timeline.json
import json
tl=json.load(open("timeline.json"))
key={"Михайлович","попариться","баня","лень","бочку","тачку","печка-буржуйка","дым","трубу","лицо","снег","лыжи","площади","мотор","бензопилы","Толику","руль","тормоз","крышку","пружины","Поздравляем","колёсах","Галина","хлебом","холодная","горячая","поехала","выплёскивается"}
def t(s): m=int(s//60); return f"0:{m:02d}:{s-60*m:05.2f}"
L=["[Script Info]","PlayResX: 720","PlayResY: 1280","WrapStyle: 2","","[V4+ Styles]",
"Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, Outline, Shadow, Alignment, MarginV",
"Style: S,DejaVu Sans,74,&H00FFFFFF,&H00000000,&H64000000,1,6,3,2,200",
"Style: T,DejaVu Sans,46,&H00FFFFFF,&H00000000,&H64000000,1,4,0,8,90","",
"[Events]","Format: Layer, Start, End, Style, Text",
"Dialogue: 0,0:00:00.00,0:00:03.50,T,{\\fad(0,400)}МИХАЙЛОВИЧ\\N{\\c&H1F8AFF&}БАНЯ НА КОЛЁСАХ"]
for l in tl["lines"]:
    W=l["words"]; groups=[]; buf=[]
    for w in W:
        buf.append(w)
        if len(w[0])>3 or len(buf)==2: groups.append(buf); buf=[]
    if buf: groups.append(buf)
    for i,g in enumerate(groups):
        s=g[0][1]; e=groups[i+1][0][1] if i+1<len(groups) else g[-1][1]+0.7
        txt=" ".join(("{\\c&H1F8AFF&}"+w.upper()+"{\\c&HFFFFFF&}") if w in key else w.upper() for w,_,_ in g)
        L.append(f"Dialogue: 0,{t(s)},{t(e)},S,{{\\fad(40,0)\\t(0,90,\\fscx112\\fscy112)\\t(90,180,\\fscx100\\fscy100)}}{txt}")
open("subs.ass","w").write("\n".join(L))
