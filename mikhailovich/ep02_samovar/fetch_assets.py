# Downloads CC0 assets from Poly Haven (polyhaven.com) into ./assets
import json, os, sys, urllib.request
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
UA = {"User-Agent": "Mozilla/5.0 (asset-fetch script)"}
def get(u): return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA)))
def dl(u, p):
    p = os.path.join(OUT, p); os.makedirs(os.path.dirname(p), exist_ok=True)
    if not os.path.exists(p):
        with urllib.request.urlopen(urllib.request.Request(u, headers=UA)) as r, open(p, "wb") as o: o.write(r.read())
HDRI = ["snow_field"]
TEX = ["snow_02", "weathered_plank_siding", "blue_painted_planks", "green_rough_planks", "red_brick_03", "grey_roof_01", "roof_07",
       "rusty_metal_02", "metal_plate", "wood_planks", "weathered_planks", "brown_planks_05", "denim_fabric", "white_planks_clean", "bark_brown_02", "bark_willow"]
MODELS = ["wooden_bucket_01", "wooden_crate_01", "metal_jerrycan", "tea_set_01", "street_lamp_01",
          "covered_car", "painted_wooden_bench", "wooden_barrels_01", "old_tyre", "dead_tree_trunk", "tree_stump_01", "brass_pot_01"]
for h in HDRI:
    f = get(f"https://api.polyhaven.com/files/{h}"); dl(f["hdri"]["2k"]["hdr"]["url"], f"hdri/{h}.hdr")
for t in TEX:
    f = get(f"https://api.polyhaven.com/files/{t}")
    for k, name in [("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough")]:
        if k in f and "1k" in f[k]:
            v = f[k]["1k"]; v = v.get("jpg") or v.get("png"); dl(v["url"], f"tex/{t}_{name}.jpg")
for m in MODELS:
    f = get(f"https://api.polyhaven.com/files/{m}")
    g = f["gltf"]["1k"]["gltf"]; dl(g["url"], f"models/{m}/{m}.gltf")
    for rel, v in g["include"].items(): dl(v["url"], f"models/{m}/{rel}")
    print("ok", m)
