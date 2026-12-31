#!/usr/bin/env python3
"""SkidZ game workflows runner.

  python3 workflows/run.py list
  python3 workflows/run.py run <id> [--organelles] [--input TEXT]
  python3 workflows/run.py verify

Each workflow: DO -> NEXT organelle numbers (resolved against the real
capability registry via orderup.py list; RESOLVED_NOT_INVOKED unless
--organelles invokes orderup run, which really executes/caches organelle
tests and receipts them) -> real game commands -> refuse steps fail closed
with named prerequisite. Every run appends a hash-chained receipt to
workflows/receipts.jsonl. Nothing here deploys, sends, or spends.
"""
import hashlib, json, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WF = json.loads((ROOT / "workflows/game-workflows.json").read_text())
ORDERUP = Path.home() / "workspace/orderup-workflow/orderup.py"
RECEIPTS = ROOT / "workflows/receipts.jsonl"

def registry():
    out = subprocess.run([sys.executable, str(ORDERUP), "list"],
                         capture_output=True, text=True, timeout=120)
    reg = {}
    for line in out.stdout.splitlines():
        p = line.split("\t")
        if len(p) >= 4 and p[0].isdigit():
            reg[int(p[0])] = {"ladder": p[1], "owner": p[2], "name": p[3]}
    return reg

def receipt(entry):
    prev = "GENESIS"
    if RECEIPTS.exists() and RECEIPTS.read_text().strip():
        prev = json.loads(RECEIPTS.read_text().strip().splitlines()[-1])["hash"]
    entry["prev"] = prev
    entry["hash"] = hashlib.sha256(
        json.dumps(entry, sort_keys=True).encode()).hexdigest()
    with open(RECEIPTS, "a") as f:
        f.write(json.dumps(entry, sort_keys=True) + "\n"); f.flush()
        import os; os.fsync(f.fileno())
    return entry["hash"]

def run(wid, invoke_organelles=False, inp="skidz"):
    wf = next((w for w in WF["workflows"] if w["id"] == wid), None)
    if not wf:
        print(f"DENY_UNKNOWN workflow {wid!r}; known: "
              + ", ".join(w["id"] for w in WF["workflows"])); return 2
    reg = registry()
    steps, ok = [], True
    print(f"WORKFLOW {wid}: {wf['do']}")
    seq = []
    for o in wf["organelles"]:
        r = reg.get(o["n"])
        if not r:
            steps.append({"organelle": o["n"], "verdict": "DENY_UNKNOWN",
                          "why": "number not in registry"}); ok = False
            print(f"  #{o['n']} DENY_UNKNOWN not in registry"); continue
        seq.append(o["n"])
        steps.append({"organelle": o["n"], "name": r["name"],
                      "ladder": r["ladder"], "why": o["why"],
                      "verdict": "RESOLVED_NOT_INVOKED"})
        print(f"  #{o['n']} [{r['ladder']}] {r['name']}\n      why: {o['why']}")
    if invoke_organelles and seq:
        s = "-".join(map(str, seq))
        print(f"  invoking orderup run {s} (real organelle tests, may compile)...")
        p = subprocess.run([sys.executable, str(ORDERUP), "run", s,
                            "--input", inp], capture_output=True, text=True)
        print(p.stdout[-2000:]); 
        steps.append({"orderup_seq": s, "exit": p.returncode,
                      "verdict": "PASS" if p.returncode == 0 else "FAIL"})
        ok = ok and p.returncode == 0
    for g in wf["game_steps"]:
        if g.get("optional_if_missing") and not (ROOT / g["cmd"][1]).exists():
            steps.append({"cmd": g["cmd"], "verdict": "DENY_UNKNOWN",
                          "why": "tool missing: " + g["cmd"][1]})
            print(f"  GAME {' '.join(g['cmd'])} DENY_UNKNOWN tool missing")
            continue
        t = time.time()
        try:
            p = subprocess.run(g["cmd"], cwd=ROOT, capture_output=True,
                               text=True, timeout=g.get("timeout_s", 180))
            verdict = "PASS" if p.returncode == 0 else "FAIL"
            tail = (p.stdout + p.stderr).strip().splitlines()[-3:]
        except subprocess.TimeoutExpired:
            verdict, tail = "FAIL_TIMEOUT", []
        steps.append({"cmd": g["cmd"], "why": g["why"], "verdict": verdict,
                      "wall_s": round(time.time() - t, 2), "tail": tail})
        print(f"  GAME {' '.join(g['cmd'])} -> {verdict} "
              f"({steps[-1]['wall_s']}s) {tail[-1] if tail else ''}")
        ok = ok and verdict == "PASS"
    for r in wf["refuse"]:
        steps.append({"refuse": r["step"], "verdict": "DENY_GATED",
                      "prerequisite": r["prerequisite"]})
        print(f"  REFUSE {r['step']}\n      needs: {r['prerequisite']}")
    h = receipt({"ts": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                 "workflow": wid, "ok": ok, "steps": steps})
    print(f"RECEIPT {h} ok={ok}")
    return 0 if ok else 1

def verify():
    if not RECEIPTS.exists():
        print("no receipts"); return 1
    prev = "GENESIS"
    for i, line in enumerate(RECEIPTS.read_text().strip().splitlines()):
        e = json.loads(line); h = e.pop("hash")
        if e["prev"] != prev or hashlib.sha256(
                json.dumps(e, sort_keys=True).encode()).hexdigest() != h:
            print(f"CHAIN BROKEN at {i}"); return 1
        prev = h
    print(f"CHAIN OK head={prev}"); return 0

if __name__ == "__main__":
    a = sys.argv[1:]
    if a == ["list"]:
        for w in WF["workflows"]:
            print(w["id"], "->", "-".join(str(o["n"]) for o in w["organelles"]),
                  "|", w["do"])
    elif a and a[0] == "run" and len(a) >= 2:
        sys.exit(run(a[1], "--organelles" in a))
    elif a == ["verify"]:
        sys.exit(verify())
    else:
        print(__doc__); sys.exit(2)
