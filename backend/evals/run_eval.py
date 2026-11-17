"""Writing-quality loop: runs the real text steps (chat -> plan -> facts -> script -> editor -> final check) and scores them.
No pictures, voice or video are made.

Each call moves every unfinished case forward by one step (in parallel) and saves to evals/results/<run>/<case>.json,
so it can be called again and again until all cases are done. Then it writes report.md.

  python3 evals/run_eval.py --run r1 [--only rag,ml_vs_dl] [--budget 150] [--report]
Needs OPENAI_API_KEY in the environment.
"""
import argparse
import asyncio
import dataclasses
import json
import os
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, os.getcwd())
from cases import CASES  # noqa: E402
import scorecard  # noqa: E402

from app.services import agent, ai_writer, image_styles, styles, whatsapp as wa  # noqa: E402

API_KEY = os.environ.get("OPENAI_API_KEY", "")
FAKE_MUSIC = [{"id": "m1", "name": "calm-piano.mp3", "line": {"id": "m1", "file_name": "calm-piano.mp3", "mood": "calm"}},
              {"id": "m2", "name": "upbeat-tech.mp3", "line": {"id": "m2", "file_name": "upbeat-tech.mp3", "mood": "upbeat"}}]
RESULTS = HERE / "results"


def load(run, case):
    p = RESULTS / run / f"{case['id']}.json"
    return json.loads(p.read_text()) if p.exists() else {"id": case["id"], "kind": case["kind"], "step": "start", "spend": 0.0}


def save(run, st):
    d = RESULTS / run
    d.mkdir(parents=True, exist_ok=True)
    (d / f"{st['id']}.json").write_text(json.dumps(st, indent=2, ensure_ascii=False))


def plan_from(st):
    p = st["plan_obj"]
    return ai_writer.ShortPlan(
        title=p["title"], parts=[ai_writer.ShortPart(**x) for x in p["parts"]], visual_style=p.get("visual_style", ""),
        unsure_claims=p.get("unsure_claims", []), review_notes=p.get("review_notes", []),
        facts=ai_writer.fact_sheet_from_dict(st["vplan"].get("facts")), palette=p.get("palette"), brief=p.get("brief", ""),
        audit_notes=p.get("audit_notes", []))


def plan_to(plan):
    d = dataclasses.asdict(plan)
    d.pop("facts", None)
    return d


async def step(case, st):
    """Run ONE step for this case."""
    spend = ai_writer.start_spend_tracking()
    s = st["step"]
    if s == "start":
        if case["kind"] == "chat":
            st.update(chat=[], decisions={}, msg=0, replies=[], step="chat")
        else:
            st["step"] = "plan"
    elif s == "chat":
        text = case["messages"][st["msg"]]
        if wa.is_final(text):
            st["step"] = "plan"
        else:
            st["chat"].append({"role": "owner", "text": text})
            res = await wa.discuss(API_KEY, st["chat"], st["decisions"])
            a = wa.Assistant.__new__(wa.Assistant)
            a.decisions = st["decisions"]
            notes = a.apply_ops(res["ops"])
            st["chat"].append({"role": "assistant", "text": res["reply"]})
            st["replies"].append({"owner": text, "reply": res["reply"], "ops": res["ops"], "notes": notes})
            st["msg"] += 1
    elif s == "plan":
        if case["kind"] == "chat":
            a = wa.Assistant.__new__(wa.Assistant)
            a.decisions, a.chat = st["decisions"], st["chat"]
            request, brief, owner_points, topic = a.build_request(), a.brief_text() or None, a.owner_points(), st["decisions"].get("topic")
        else:
            request, brief, owner_points, topic = case["text"], None, [], None
        plan = await agent.plan_video(API_KEY, request, [], FAKE_MUSIC)
        if topic:
            plan["topic"] = topic.strip()[:500]
        st.update(request=request, brief=brief, owner_points=owner_points, vplan=plan, step="facts")
    elif s == "facts":
        plan = st["vplan"]
        sheet = await ai_writer.write_fact_sheet(API_KEY, plan["topic"], plan["audience"], st["brief"] or st["request"], st["owner_points"])
        plan["brief"] = st["brief"]
        plan["facts"] = sheet.as_dict() if sheet else None
        if case["kind"] == "chat":
            st["locked"] = sorted(wa.apply_locks(plan, st["decisions"]))
        st["step"] = "draft"
    elif s == "draft":
        plan = st["vplan"]
        auto_palette = plan.get("palette", "auto") == "auto"
        real_scrub = ai_writer.scrub_meta_parts
        ai_writer.scrub_meta_parts = lambda parts, topic="": (parts, [])     # keep the raw draft, like the real review path
        try:
            sp = await ai_writer.write_short_plan(
                API_KEY, plan["topic"], plan["parts"], plan["seconds"], plan["audience"], "interesting, conversational, entertaining",
                plan["language"], style_prompt=styles.style_prompt(plan["style"]),
                image_note=image_styles.writer_note(None, False, pick_palette=auto_palette),
                style_visual=styles.style_visual(plan["style"]), review=False,
                facts=ai_writer.fact_sheet_from_dict(plan.get("facts")), auto_facts=False, brief=plan.get("brief"))
        finally:
            ai_writer.scrub_meta_parts = real_scrub
        st["draft"] = [p.voice_text for p in sp.parts]
        st["plan_obj"] = plan_to(sp)
        st["step"] = "review"
    elif s == "review":
        plan, sp = st["vplan"], plan_from(st)
        tw = int(plan["seconds"] * ai_writer.WORDS_PER_SECOND)
        sp = await ai_writer.review_plan(API_KEY, sp, plan["topic"], plan["language"], tw, styles.style_prompt(plan["style"]),
                                         styles.style_visual(plan["style"]), sp.facts, plan.get("brief"))
        st["after_review"] = [p.voice_text for p in sp.parts]
        st["plan_obj"] = plan_to(sp)
        st["step"] = "audit"
    elif s == "audit":
        plan, sp = st["vplan"], plan_from(st)
        tw = int(plan["seconds"] * ai_writer.WORDS_PER_SECOND)
        sp = await ai_writer.audit_plan(API_KEY, sp, plan["topic"], plan["language"], tw, sp.facts, plan.get("brief"))
        st["final"] = [p.voice_text for p in sp.parts]
        st["plan_obj"] = plan_to(sp)
        st["step"] = "judge"
    elif s == "judge":
        plan, sp = st["vplan"], plan_from(st)
        facts = ai_writer.fact_sheet_from_dict(plan.get("facts"))
        asked = case.get("text") or "\n".join(case.get("messages", []))
        st["code"] = scorecard.code_checks(sp.parts, plan["seconds"], plan["topic"])
        st["settings"] = scorecard.settings_checks(plan, case.get("expect"), case["kind"])
        st["judge"] = await scorecard.judge(API_KEY, asked, plan.get("brief"), facts.as_text() if facts else None,
                                            plan["seconds"], " ".join(st["final"]))
        st["step"] = "done"
    st["spend"] = round(st.get("spend", 0) + sum(spend), 4)


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run", required=True)
    ap.add_argument("--only", default="")
    ap.add_argument("--budget", type=float, default=150)
    ap.add_argument("--report", action="store_true")
    a = ap.parse_args()
    only = {x for x in a.only.split(",") if x}
    cases = [c for c in CASES if not only or c["id"] in only]
    if not a.report:
        t0 = time.time()
        sem = asyncio.Semaphore(30)

        async def one(c):
            st = load(a.run, c)
            async with sem:
                while st["step"] != "done" and time.time() - t0 < a.budget * 0.35:   # start a new step only early in the budget
                    try:
                        await asyncio.wait_for(step(c, st), timeout=a.budget - (time.time() - t0))
                    except Exception as exc:  # noqa: BLE001
                        st.setdefault("errors", []).append(f"{st['step']}: {type(exc).__name__}: {str(exc)[:200]}")
                        save(a.run, st)
                        return
                    save(a.run, st)
        await asyncio.gather(*(one(c) for c in cases))
        left = [load(a.run, c) for c in cases]
        print("steps:", {st["id"]: st["step"] for st in left})
        if any(st["step"] != "done" for st in left):
            return
    write_report(a.run, cases)


def write_report(run, cases):
    rows, all_scores = [], {}
    lines = [f"# Writing quality report: {run}", ""]
    for c in cases:
        st = load(run, c)
        if st.get("step") != "done":
            lines += [f"## {c['id']} (not finished: {st.get('step')}, errors: {st.get('errors')})", ""]
            continue
        j = st["judge"]
        sc = j.get("scores", {})
        for k, v in sc.items():
            all_scores.setdefault(k, []).append(v)
        avg = round(sum(sc.values()) / max(len(sc), 1), 2)
        rows.append((c["id"], avg, len(st["code"]["issues"]) + len(st["settings"])))
        lines += [f"## {c['id']}  (avg {avg}, {st['vplan']['seconds']}s, style {st['vplan']['style']}, spend ${st['spend']})",
                  f"Topic: {st['vplan']['topic']}", f"Scores: {sc}", "", "**Final script:**", "", " ".join(st["final"]), ""]
        for name in ("filler", "jargon", "tool_talk", "problems", "missing"):
            if j.get(name):
                lines += [f"- {name}: " + " | ".join(map(str, j[name]))]
        lines += [f"- code checks: {st['code']['issues'] or 'clean'}", f"- settings: {st['settings'] or 'ok'}",
                  f"- better hook: {j.get('better_hook')}", f"- verdict: {j.get('verdict')}", ""]
        if st.get("replies"):
            lines += ["Chat: " + " || ".join(f"{r['owner']} -> ops {r['ops']}" for r in st["replies"]), ""]
    summary = {k: round(sum(v) / len(v), 2) for k, v in all_scores.items()}
    total = round(sum(summary.values()) / max(len(summary), 1), 2)
    head = [f"Overall average: **{total}** / 5 over {len(rows)} cases", f"By score: {summary}",
            f"Code issues: {sum(r[2] for r in rows)}", "", "| case | avg | code+settings issues |", "|---|---|---|"]
    head += [f"| {r[0]} | {r[1]} | {r[2]} |" for r in sorted(rows, key=lambda r: r[1])]
    out = lines[:2] + head + [""] + lines[2:]
    (RESULTS / run / "report.md").write_text("\n".join(out))
    (RESULTS / run / "summary.json").write_text(json.dumps({"overall": total, "by_score": summary, "cases": rows}, indent=2))
    print("\n".join(head))


if __name__ == "__main__":
    asyncio.run(main())
