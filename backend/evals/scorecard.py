"""Scorecard: checks a program can do (no AI), plus an AI judge with a fixed rubric."""
import re

from app.services import ai_writer

FILLER_RE = re.compile(
    r"^(so,?\s+|now,?\s+|okay,?\s+|ok,?\s+|alright,?\s+|first,?\s+|next,?\s+)?("
    r"let'?s|let us)\s+(start|begin|dive|break|take|look|talk|get|go|see|explore|unpack|find out)\b"
    r"|^here('?s| is)\s+(the|a)\s+(simple|short|quick|easy|basic|real)\s+(version|answer|way|idea|explanation|truth)"
    r"|^here('?s| is)\s+the\s+(thing|deal|catch|kicker|twist)\b"
    r"|^(so,?\s+)?let me\s+(explain|tell|show|break)"
    r"|^(buckle up|stay tuned|keep watching|stick around)"
    r"|^in (this|today'?s) (video|short)"
    r"|^(think about it|picture this|imagine this)[.!]?$",
    re.I,
)


def sentences(parts) -> list[tuple[int, str]]:
    return [(i, s) for i, p in enumerate(parts) for s in ai_writer._split_sentences(p.voice_text)]


def code_checks(parts, seconds: int, topic: str) -> dict:
    sents = sentences(parts)
    words = sum(len(p.voice_text.split()) for p in parts)
    target = int(seconds * ai_writer.WORDS_PER_SECOND)
    part_words = [len(p.voice_text.split()) for p in parts]
    issues = []
    filler = [s for _, s in sents if FILLER_RE.search(s.strip())]
    issues += [f"Filler: \"{s}\"" for s in filler]
    issues += [p for p in ai_writer.script_problems(parts, topic)]          # repeats, tool-talk, broken 'that is why' ending
    if abs(words - target) > 0.15 * target:
        issues.append(f"Length: {words} words, target about {target} ({seconds}s)")
    if part_words and min(part_words) > 0 and max(part_words) / min(part_words) > 2.5:
        issues.append(f"Uneven parts: words per part {part_words}")
    if sents and sents[0][1].strip().endswith("?"):
        issues.append(f"Opening is a question: \"{sents[0][1]}\"")
    long = [s for _, s in sents if len(s.split()) > 25]
    issues += [f"Long sentence ({len(s.split())} words): \"{s}\"" for s in long]
    return {"words": words, "target_words": target, "part_words": part_words, "filler": filler, "issues": issues}


def settings_checks(plan: dict, expect: dict, kind: str) -> list[str]:
    out = []
    for k, v in (expect or {}).items():
        if plan.get(k) != v:
            out.append(f"Setting {k}: expected {v!r}, got {plan.get(k)!r}")
    if kind == "request":
        if plan.get("music_id") and plan.get("music_volume") != 0.02 and "music_volume" not in (expect or {}):
            out.append(f"Setting music_volume: default should be 0.02, got {plan.get('music_volume')}")
        if plan.get("voice_speed") != 1.0 and "voice_speed" not in (expect or {}):
            out.append(f"Setting voice_speed: default should be 1.0, got {plan.get('voice_speed')}")
        if plan.get("captions") and "captions" not in (expect or {}):
            out.append("Setting captions: default should be off")
    return out


JUDGE_SYSTEM = """You are a strict senior editor of short educational videos (YouTube Shorts, 20 to 60 seconds) about technology.
You judge ONE narration script that a voice will read aloud over pictures. Viewers scroll fast, hear it once, and are not experts.
You get: what the owner asked for, the owner's content decisions (if any), the expert fact sheet (if any), the length, and the script.

Score each from 1 (bad) to 5 (excellent). Be strict: 5 means a top creator would publish it unchanged.
- hook: the OPENING. The first sentence says directly and plainly what the topic is (or answers its question). A question,
  teaser, scene or warm-up as the first sentence scores 2 at most.
- clarity: a 14-year-old understands every sentence on first hearing; every technical word is explained or avoided.
- accuracy: every claim is correct and not misleading; no overclaiming, no wrong simplification.
- focus: the topic the owner asked for is the subject from start to end; no side topic takes over.
- flow: one clear thread. Each sentence builds on the one before; no jumps to side ideas, no word used before it is
  explained, no "it/those" pointing to something unclear, no repeats. Anything that could confuse a learner lowers this.
- ending: the last line lands a clear takeaway or payoff that follows from what was said (not a generic line).
- owner: everything the owner asked for or decided is covered, in their meaning (5 if nothing was asked beyond the topic and it is covered).
- density: no wasted words; every sentence teaches or moves the story (filler, throat-clearing, announcements lower this).

Also list:
- filler: sentences that add nothing (announcements like "let us start", "here is the simple version", restating the question).
- jargon: technical words used without a plain explanation.
- tool_talk: sentences about the video, captions, music, the channel or the tool instead of the topic.
- problems: every other concrete problem, as "quote -> what is wrong".
- missing: things the owner asked for that are missing.
- better_hook: one better first sentence (short).
Reply with JSON only:
{"scores": {"hook": n, "clarity": n, "accuracy": n, "focus": n, "flow": n, "ending": n, "owner": n, "density": n},
 "filler": [], "jargon": [], "tool_talk": [], "problems": [], "missing": [], "better_hook": "...", "verdict": "one sentence"}"""


async def judge(api_key: str, asked: str, brief: str | None, facts_text: str | None, seconds: int, script: str) -> dict:
    user = (f"Owner asked for:\n{asked}\n\nOwner's content decisions:\n{brief or '(none)'}\n\n"
            f"Fact sheet:\n{facts_text or '(none)'}\n\nLength: {seconds} seconds\n\nSCRIPT:\n{script}")
    token = ai_writer._EFFORT.set("medium")
    try:
        return await ai_writer._chat_json(api_key, JUDGE_SYSTEM, user)
    finally:
        ai_writer._EFFORT.reset(token)
