#!/usr/bin/env python3
"""Import ALL SkidZ art into godot-skidz/art/all/, organized, PNG/JPG only (SVG purged per Zack).
Sources: SKIDZ-ALL-ORIGINAL-ART.zip (1349 PNG + 19 JPG; 286 SVG excluded),
current client/ PNGs, godot-assets/ PNGs. Dedupe by sha256 (manifest records dupes).
Game-ready copies: max dimension 512 (sprites/tiles native if smaller); originals untouched.
"""
import zipfile, hashlib, io, json, csv, os, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]          # skidzontheblock/
PROJ = Path(__file__).resolve().parents[1]          # godot-skidz/
DEST = PROJ / "art" / "all"
ZIP = ROOT.parent / "SKIDZ-ALL-ORIGINAL-ART.zip"
MAXDIM = 448

def category(rel: str) -> str:
    p = rel.lower()
    for key, cat in [("buildings","buildings"),("parks","parks"),("tiles","tiles"),
        ("furniture","furniture"),("landmarks","landmarks"),("layers","clothing-layers"),
        ("enemies","enemies"),("icons","icons"),("benchmark","benchmark"),
        ("characters","characters"),("sprites","sprites"),("machine-001","machine-001")]:
        if key in p: return cat
    return "misc"

def save_game_ready(data: bytes, dest: Path) -> tuple:
    im = Image.open(io.BytesIO(data)); im.load()
    orig = im.size
    if max(im.size) > MAXDIM:
        im.thumbnail((MAXDIM, MAXDIM), Image.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    opaque = im.mode in ("RGB", "L") or (im.mode == "RGBA" and im.getchannel("A").getextrema()[0] == 255)
    if opaque and max(orig) > 256:  # facades/photos: JPG, fast + small
        dest = dest.with_suffix(".jpg")
        im.convert("RGB").save(dest, quality=82)
    elif dest.suffix.lower() in (".jpg", ".jpeg"):
        im.convert("RGB").save(dest, quality=88)
    else:
        im.save(dest, compress_level=1)
    return orig, im.size, dest

rows, seen = [], {}
def ingest(source_label: str, rel: str, data: bytes):
    sha = hashlib.sha256(data).hexdigest()
    if sha in seen:
        rows.append(dict(source=source_label, rel=rel, sha256=sha, status="duplicate",
                         dest=seen[sha], orig="", game=""))
        return
    cat = category(rel)
    name = Path(rel).name
    dest = DEST / cat / name
    n = 2
    while dest.exists() and dest.name.lower() != name.lower():
        dest = DEST / cat / f"{Path(name).stem}-{n}{Path(name).suffix}"; n += 1
    if dest.exists() or dest.with_suffix(".jpg").exists():  # same name, diff bytes
        dest = DEST / cat / f"{Path(name).stem}-{sha[:8]}{Path(name).suffix}"
    try:
        orig, game, dest = save_game_ready(data, dest)
    except Exception as e:
        rows.append(dict(source=source_label, rel=rel, sha256=sha, status=f"FAILED {e}",
                         dest="", orig="", game="")); return
    rel_dest = str(dest.relative_to(PROJ))
    seen[sha] = rel_dest
    rows.append(dict(source=source_label, rel=rel, sha256=sha, status="imported",
                     dest=rel_dest, orig=f"{orig[0]}x{orig[1]}", game=f"{game[0]}x{game[1]}"))

def main():
    if DEST.exists():
        import shutil; shutil.rmtree(DEST)
    svg = 0
    with zipfile.ZipFile(ZIP) as z:
        for info in z.infolist():
            ext = Path(info.filename).suffix.lower()
            if ext == ".svg": svg += 1; continue
            if ext not in (".png", ".jpg", ".jpeg"): continue
            ingest("SKIDZ-ALL-ORIGINAL-ART.zip", info.filename, z.read(info.filename))
    for base, label in [(ROOT/"client", "client-current"), (ROOT/"godot-assets", "godot-assets")]:
        for p in sorted(base.rglob("*")):
            if p.suffix.lower() in (".png", ".jpg", ".jpeg") and p.is_file():
                ingest(label, str(p.relative_to(ROOT)), p.read_bytes())
    man = PROJ / "tools" / "ALL-ART-MANIFEST.csv"
    with open(man, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
    imp = [r for r in rows if r["status"] == "imported"]
    dup = [r for r in rows if r["status"] == "duplicate"]
    fail = [r for r in rows if r["status"].startswith("FAILED")]
    cats = {}
    for r in imp: cats[r["dest"].split("/")[2]] = cats.get(r["dest"].split("/")[2], 0) + 1
    summary = dict(imported_unique=len(imp), duplicates=len(dup), failed=len(fail),
                   svg_excluded=svg, total_source_items=len(rows)+svg, categories=cats,
                   dest_bytes=sum((PROJ/r["dest"]).stat().st_size for r in imp))
    (PROJ/"ALL-ART-SUMMARY.json").write_text(json.dumps(summary, indent=1))
    print(json.dumps(summary, indent=1))
    if fail: print("FAILURES", fail[:10]); sys.exit(1)

if __name__ == "__main__":
    main()
