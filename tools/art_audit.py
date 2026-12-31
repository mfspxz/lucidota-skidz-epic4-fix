#!/usr/bin/env python3
"""Deterministic art audit: every image in repo + related Zack art dirs.
Wired = referenced from client/ code/data (exact path, basename, or dynamic
template dir + stem). External dirs inventoried by filename only (no file
content read, nothing copied). Outputs receipts/art-audit-2026-12-31.csv/.md
"""
import csv, hashlib, os, re, zipfile
from collections import Counter, defaultdict

HOME = os.path.expanduser("~")
REPO = os.path.join(HOME, "workspace/skidzontheblock")
EXTS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".bmp", ".ico", ".avif"}
SKIP = {".git", "dist", ".pack-stage", "node_modules"}

# ---- client corpus (in-game reference surface) ----
corpus = ""
for dp, dn, fn in os.walk(os.path.join(REPO, "client")):
    dn[:] = [d for d in dn if d not in SKIP]
    for f in fn:
        if os.path.splitext(f)[1].lower() in {".js", ".html", ".css", ".json", ".webmanifest", ".txt"}:
            try:
                corpus += open(os.path.join(dp, f), encoding="utf-8", errors="ignore").read() + "\n"
            except OSError:
                pass
# dynamic template dirs e.g. assets/buildings/${...} or `layers/${kind}...`
dyn_dirs = set(re.findall(r"(?:assets/)?([A-Za-z0-9_./-]+/)\$\{", corpus))
dyn_dirs |= set(re.findall(r"['\"]([A-Za-z0-9_./-]+/)['\"]\s*\+", corpus))

def wired_status(rel_client):
    """rel_client: path relative to client/ or None."""
    if rel_client:
        if rel_client in corpus or ("assets/" + rel_client.split("assets/", 1)[-1]) in corpus:
            return "WIRED_EXACT"
        base = os.path.basename(rel_client)
        if base in corpus:
            return "WIRED_BASENAME"
        stem = os.path.splitext(base)[0]
        d = os.path.dirname(rel_client.split("assets/", 1)[-1]) + "/"
        if d in dyn_dirs and stem in corpus:
            return "WIRED_DYNAMIC"
    return None

def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()

rows = []
# ---- repo images (content hashed; own project) ----
repo_files = []
for dp, dn, fn in os.walk(REPO):
    dn[:] = [d for d in dn if d not in SKIP]
    for f in sorted(fn):
        if os.path.splitext(f)[1].lower() in EXTS:
            repo_files.append(os.path.join(dp, f))
hashes = {}
for p in repo_files:
    try:
        hashes[p] = sha(p)
    except OSError:
        hashes[p] = ""
by_hash = defaultdict(list)
for p, h in hashes.items():
    if h:
        by_hash[h].append(p)

def reason_for(rel, status, dup_of):
    low = rel.lower()
    if status:
        return ""
    if dup_of:
        return f"duplicate bytes of wired {dup_of}"
    if "screenshot" in low or re.search(r"(^|/)(local|public-play|v1-dialogue|v1-spawn)[^/]*\.(png|jpg)$", low):
        return "screenshot/documentation, not game art"
    if low.startswith("incoming/"):
        return "incoming staging duplicate/source, canonical copy elsewhere or superseded"
    if low.startswith("godot-assets/") or low.startswith("godot/"):
        return "godot source/reference copy, client copy is canonical"
    if "benchmark" in low or "reference" in low:
        return "benchmark/reference only"
    if "lanczos" in low or "variant" in low or "-v1" in low:
        return "superseded variant"
    if not low.startswith("client/"):
        return "outside client/, not shipped in bundle"
    return "in client/ but no code/data reference found"

wired_basenames = set()
for p in sorted(repo_files):
    rel = os.path.relpath(p, REPO)
    rel_client = os.path.relpath(p, os.path.join(REPO, "client")) if rel.startswith("client/") else None
    status = wired_status(rel_client)
    dup_of = ""
    if not status:
        for q in by_hash.get(hashes[p], []):
            if q != p:
                qr = os.path.relpath(q, REPO)
                qc = os.path.relpath(q, os.path.join(REPO, "client")) if qr.startswith("client/") else None
                if wired_status(qc):
                    dup_of = qr
                    break
    if status:
        wired_basenames.add(os.path.basename(p))
    rows.append(dict(scope="repo", path=rel, wired="YES" if status else "NO",
                     how=status or "", reason=reason_for(rel, status, dup_of),
                     bytes=os.path.getsize(p), sha256=hashes[p][:16]))

# ---- related dirs: filename-only inventory, nothing copied ----
related = [
    ("skidz-art-gen", os.path.join(HOME, "workspace/skidz-art-gen")),
    ("legendary-art-pack", os.path.join(HOME, "workspace/legendary-art-pack/pack")),
    ("cutecity-design-canon-og", os.path.join(HOME, "workspace/cutecity/design-canon-og")),
]
for scope, root in related:
    if not os.path.isdir(root):
        continue
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if d not in SKIP]
        for f in sorted(fn):
            if os.path.splitext(f)[1].lower() not in EXTS:
                continue
            rel = os.path.relpath(os.path.join(dp, f), root)
            in_game = f in wired_basenames or f in corpus
            if scope == "cutecity-design-canon-og":
                why = "other project (Cute City canon), no blending"
            elif "screenshot" in rel.lower():
                why = "screenshot/documentation"
            elif in_game:
                why = "external copy; same filename wired in client/"
            else:
                why = "external art not copied into client/ (execution-risk flag on pack; needs Zack go-ahead to import)"
            rows.append(dict(scope=scope, path=rel, wired="YES" if in_game and scope != "cutecity-design-canon-og" else "NO",
                             how="WIRED_BASENAME_EXTERNAL_COPY" if in_game else "",
                             reason="" if in_game and scope != "cutecity-design-canon-og" else why,
                             bytes="", sha256=""))

# ---- zips: namelist only ----
for zname in ["SKIDZ-ALL-ORIGINAL-ART.zip", "SKIDZ-ALL-SCREENSHOTS.zip"]:
    zp = os.path.join(HOME, "workspace", zname)
    if not os.path.exists(zp):
        continue
    with zipfile.ZipFile(zp) as z:
        for n in sorted(z.namelist()):
            if os.path.splitext(n)[1].lower() not in EXTS:
                continue
            base = os.path.basename(n)
            in_game = base in wired_basenames
            rows.append(dict(scope=zname, path=n, wired="YES" if in_game else "NO",
                             how="WIRED_BASENAME_ARCHIVE_COPY" if in_game else "",
                             reason="" if in_game else ("screenshot archive" if "SCREENSHOT" in zname else "archive copy not in client/ by filename"),
                             bytes="", sha256=""))

out_csv = os.path.join(REPO, "receipts/art-audit-2026-12-31.csv")
with open(out_csv, "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=["scope", "path", "wired", "how", "reason", "bytes", "sha256"])
    w.writeheader()
    w.writerows(rows)

total = len(rows)
wired = sum(1 for r in rows if r["wired"] == "YES")
by_scope = Counter((r["scope"], r["wired"]) for r in rows)
reasons = Counter(("duplicate bytes of a wired file" if r["reason"].startswith("duplicate bytes") else r["reason"]) for r in rows if r["wired"] == "NO")
repo_rows = [r for r in rows if r["scope"] == "repo"]
client_rows = [r for r in repo_rows if r["path"].startswith("client/")]
md = []
md.append("# ART AUDIT 100% — 2026-12-31\n")
md.append(f"**Answer: NO, not 100% of every art file everywhere is in game.** "
          f"Denominator {total} image items across repo + related dirs + archives; "
          f"wired {wired} ({wired/total:.1%}), unwired {total-wired}. "
          f"Repo alone: {sum(1 for r in repo_rows if r['wired']=='YES')}/{len(repo_rows)} wired. "
          f"Client/ (shipped): {sum(1 for r in client_rows if r['wired']=='YES')}/{len(client_rows)} wired.\n")
uniq = {}
for r in repo_rows:
    uniq.setdefault(r["sha256"], []).append(r)
uniq_wired = sum(1 for v in uniq.values() if any(x["wired"]=="YES" for x in v))
md.append(f"Repo unique-bytes denominator: {uniq_wired}/{len(uniq)} unique images wired; "
          f"{len(repo_rows)-len(uniq)} repo files are byte-duplicates of another repo file.\n")
md.append("Method: deterministic `tools/art_audit.py`; wired = exact path / basename / dynamic-template+stem "
          "reference in client code+data. Repo files sha256-hashed for duplicate detection. "
          "External dirs filename-inventoried only, nothing copied (execution-risk flag; import needs Zack go-ahead). "
          "Every item row in `art-audit-2026-12-31.csv` with path + reason.\n")
md.append("## By scope\n\n| scope | wired | unwired | total |\n|---|---:|---:|---:|")
for scope in sorted({r['scope'] for r in rows}):
    y, n = by_scope[(scope, 'YES')], by_scope[(scope, 'NO')]
    md.append(f"| {scope} | {y} | {n} | {y+n} |")
md.append("\n## Unwired reasons breakdown\n\n| reason | count |\n|---|---:|")
for reason, c in reasons.most_common():
    md.append(f"| {reason} | {c} |")
md.append("\n## Unwired in client/ (each item)\n")
for r in client_rows:
    if r["wired"] == "NO":
        md.append(f"- `{r['path']}` — {r['reason']}")
md.append("\n## Unwired in repo outside client/ (each item)\n")
for r in repo_rows:
    if r["wired"] == "NO" and not r["path"].startswith("client/"):
        md.append(f"- `{r['path']}` — {r['reason']}")
md.append("\n## Repo unique images with NO wired copy (each)\n")
for v in uniq.values():
    if not any(x["wired"]=="YES" for x in v):
        md.append("- " + ", ".join(f"`{x['path']}`" for x in v) + f" — {v[0]['reason']}")
open(os.path.join(REPO, "receipts/art-audit-2026-12-31.md"), "w").write("\n".join(md) + "\n")
print(f"total={total} wired={wired} repo={len(repo_rows)} repo_wired={sum(1 for r in repo_rows if r['wired']=='YES')} "
      f"client={len(client_rows)} client_wired={sum(1 for r in client_rows if r['wired']=='YES')}")
for scope in sorted({r['scope'] for r in rows}):
    print(scope, by_scope[(scope, 'YES')], by_scope[(scope, 'NO')])
for reason, c in reasons.most_common():
    print(c, reason)
print("CLIENT UNWIRED:")
for r in client_rows:
    if r["wired"] == "NO":
        print(" ", r["path"], "|", r["reason"])
