#!/usr/bin/env python3
"""DOGFOOD NIM batch: barks/quests/complaints/satire/radio-ads for SkidZ.
Counts every call. HTTP 429 = hard stop, no retries, pending cancelled."""
import json, subprocess, pathlib, concurrent.futures, threading
ROOT = pathlib.Path(__file__).parent.parent
CLI = str(pathlib.Path.home() / "workspace/custom-connectors/custom.legacy-nvidia-nim/bin/nvidia-nim")
OUT = ROOT / "receipts" / "dogfood-nim-raw.json"
KINDS = {
 "bark": "Write 6 short NPC street barks (max 12 words each) for a satirical top-down game set in a fictionalized downtown-eastside block: residents, buskers, night cleaners, grandmothers, binners. Funny, dignified, no real people, no ethnic targets, no slurs. Reply ONLY JSON {\"items\":[6 strings]}",
 "quest": "Invent 3 tiny side quests for a satirical street game (deliver, escort, tag, de-escalate, find). Each: title, giver (fictional type), objective, reward, twist. No real people. Reply ONLY JSON {\"items\":[{\"title\":str,\"giver\":str,\"objective\":str,\"reward\":str,\"twist\":str}]}",
 "complaint": "A fictional Complaints Department run by Miss Information Boots stamps complaints. Write 4 complaint+outcome pairs: complaint text, stamp (RECEIVED/UPHELD/ESCALATED), her one-line reply, absurd resolution. Reply ONLY JSON {\"items\":[{\"complaint\":str,\"stamp\":str,\"reply\":str,\"resolution\":str}]}",
 "movement": "Invent ONE entirely fictional satirical social movement that could appear as posters/NPCs in a street game. Punch at bureaucracy/weather/rent-in-general. No real people/orgs. Reply ONLY JSON {\"items\":[{\"name\":str,\"tagline\":str,\"demand\":str,\"chant\":str}]}",
 "radioad": "Write 4 fake radio commercials (2 lines each) for fictional DTES-ish businesses: pawn, soup, bike repair, umbrella rental. Funny, harmless, no real businesses. Reply ONLY JSON {\"items\":[{\"business\":str,\"lines\":[str,str]}]}",
}
THEMES = ["rain", "cheque day", "bus late", "pigeons", "new year", "rent", "soup line", "glitter"]
calls = 0; lock = threading.Lock(); stopped = threading.Event()
def one(job):
    global calls
    kind, i = job
    if stopped.is_set(): return {"kind": kind, "i": i, "_skipped_429_stop": True}
    prompt = KINDS[kind] + f" Theme seed: {THEMES[i % len(THEMES)]} #{i}."
    with lock: calls += 1
    try:
        r = subprocess.run([CLI, "chat", "--model", "nvidia/nemotron-3.5-lightning-30b-a3b",
            "--max-tokens", "2500", "--temperature", "1.0", "--timeout", "240",
            "--purpose", "skidz dogfood nim content batch", "--task-class", "SYNTHESIS", prompt],
            capture_output=True, text=True, timeout=270)
        blob = r.stdout + r.stderr
        if "429" in blob or "Too Many Requests" in blob:
            stopped.set(); return {"kind": kind, "i": i, "_error": "HTTP429 hard stop"}
        env = json.loads(r.stdout.strip()); content = env.get("content") or ""
        s, e = content.find("{"), content.rfind("}")
        data = json.loads(content[s:e+1]); data.update(kind=kind, i=i, _finish=env.get("finish_reason"))
        return data
    except Exception as ex:
        return {"kind": kind, "i": i, "_error": f"{type(ex).__name__}: {ex}"[:200]}
def main():
    jobs = [(k, i) for k in KINDS for i in range(8)]  # 40 prompts
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        results = list(ex.map(one, jobs))
    OUT.write_text(json.dumps(results, indent=1))
    ok = [r for r in results if "_error" not in r and "_skipped_429_stop" not in r]
    items = sum(len(r.get("items", [])) for r in ok)
    print(f"NIM_CALLS={calls} PROMPTS={len(jobs)} OK={len(ok)} ITEMS={items} "
          f"ERRORS={sum(1 for r in results if '_error' in r)} SKIPPED429={sum(1 for r in results if '_skipped_429_stop' in r)}")
    for r in results:
        if "_error" in r: print(r["kind"], r["i"], r["_error"][:140])
if __name__ == "__main__": main()
