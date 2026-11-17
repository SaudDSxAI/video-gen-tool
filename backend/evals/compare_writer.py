"""Compare the script writer on 3 real inputs (text only, a few cents). Usage: python3 evals/compare_writer.py <label>"""
import asyncio, json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app.config import get_settings
from app.services import ai_writer, styles, image_styles

WATER_SCRIPT = ("Google says one AI question uses about five drops of water. But the data centers answering millions of them can use up to "
    "five million gallons a day. That is roughly what a town of ten thousand to fifty thousand people uses. AI chips get extremely hot, "
    "and many data centers cool them with water. Much of that water evaporates into the air, so it does not go back to the local supply. "
    "And Google's five drops counts only cooling water, not the water used to make the electricity. Newer designs use closed loops that "
    "cool chips without evaporating water. So for one person, AI's water use is tiny. For the town next to the data center, it can be huge.")
NOTES = ("My research on AI and water. Data centers run thousands of servers and GPUs that turn electricity into heat. To keep chips safe, "
    "many centers use evaporative cooling towers: warm water is sprayed so part of it evaporates and carries the heat away. That evaporated "
    "water is lost to the local area. A large data center can use 1 to 5 million gallons of water per day, similar to a town of 10,000 to 50,000 "
    "people (Environmental and Energy Study Institute). Google reported in 2025 that a median Gemini text prompt uses about 0.26 millilitres "
    "of water, about five drops, but this counts only on-site cooling, not water used by power plants to make the electricity. Researchers at "
    "UC Riverside estimated that 10 to 50 medium-length GPT-3 responses could use about half a litre once power plant water is included. Some "
    "data centers are built in dry places like Arizona because land and power are cheap, which puts pressure on local water. Microsoft has "
    "designed new data centers with closed-loop chip cooling that recycles the same water and does not evaporate it. Takeaway I want: one "
    "prompt is tiny, but location and scale decide whether AI's water use is a real problem.")
CASES = [
    {"id": "pasted_script", "topic": "How AI uses water", "material": "make a viral video on this:\n" + WATER_SCRIPT},
    {"id": "research_notes", "topic": "AI and water use", "material": NOTES},
    {"id": "topic_only", "topic": "How does GPS know where you are?", "material": None},
]

async def run(case, key):
    t = time.time()
    spend = ai_writer.start_spend_tracking()
    brief = f"- Topic: {case['topic']}"
    if case["material"]:
        brief += "\n\n" + ai_writer.MATERIAL_MARK + " (the owner's own research: the only source of facts):\n" + case["material"]
    sheet = await ai_writer.write_fact_sheet(key, case["topic"], "general audience", brief, None, seconds=30, material=case["material"])
    if LABEL.startswith("v2"):
        plan = await ai_writer.write_plan_v2(key, case["topic"], 30, style_prompt=styles.style_prompt("simple"),
            image_note=image_styles.writer_note(None, False, pick_palette=True), style_visual=styles.style_visual("simple"),
            facts=sheet, brief=brief, length_locked=False)
    else:
      plan = await ai_writer.write_short_plan(key, case["topic"], 6, 30, style_prompt=styles.style_prompt("simple"),
        image_note=image_styles.writer_note(None, False, pick_palette=True), style_visual=styles.style_visual("simple"),
        facts=sheet, brief=brief)
    print(case["id"], "notes:", plan.audit_notes or plan.review_notes, flush=True)
    text = [p.voice_text for p in plan.parts]
    return {"id": case["id"], "secs": round(time.time() - t), "cost": round(sum(spend), 4), "words": len(" ".join(text).split()),
            "title": plan.title, "parts": text, "images": [p.image_prompt[:140] for p in plan.parts]}

async def main(label):
    key = get_settings().OPENAI_API_KEY
    res = await asyncio.gather(*[run(c, key) for c in CASES], return_exceptions=True)
    out = [r if isinstance(r, dict) else {"error": repr(r)} for r in res]
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "results", f"compare_{label}.json")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    json.dump(out, open(path, "w"), indent=1, ensure_ascii=False)
    for r in out:
        print("=" * 20, r.get("id"), r.get("words"), "words", r.get("secs"), "s", "$", r.get("cost"), r.get("error", ""))
        for i, p in enumerate(r.get("parts", []), 1):
            print(f"{i}. {p}")

LABEL = sys.argv[1] if len(sys.argv) > 1 else "run"
asyncio.run(main(LABEL))
