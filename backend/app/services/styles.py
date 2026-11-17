"""
Content style buttons. Each button hides a detailed writing brief that is given to the
script writer, so one click shapes HOW the video talks (punchy, formal, funny, ...).

- `prompt`  : the brief for the script writer (words, rhythm, structure, what to avoid).
- `voice`   : how the AI voice should deliver it (used unless you typed your own voice style).
- Facts never change with style: the accuracy rules in ai_writer.PLAN_SYSTEM always come first.
"""
from dataclasses import dataclass, replace


@dataclass(frozen=True)
class ContentStyle:
    id: str
    label: str
    blurb: str      # one short line shown under the button
    prompt: str
    voice: str
    visual: str = ""   # how the PICTURES should look for this style (complexity, composition)


STYLES: list[ContentStyle] = [
    ContentStyle(
        "simple", "Simple & clear", "Beginner-friendly, no jargon, clean pictures",
        "Explain the topic to someone with NO technical background at all. Use only everyday words that a "
        "twelve-year-old knows. One idea per sentence, most sentences 6 to 14 words. When the correct answer needs "
        "real concepts, say their real names (for example calculus or linear algebra) and explain each one right "
        "away in plain words, like 'calculus, the math of how things change'. Never replace a correct concept with "
        "a simpler but wrong one, and never leave out something the correct answer needs. Apart from those, no "
        "jargon, no abbreviations, and no numbers unless they are essential. Structure: say what it is in one plain sentence, give "
        "one familiar everyday example, explain how it works in two or three simple steps, then say why it matters "
        "to the viewer. Use one everyday comparison and make sure it stays true. Calm and clear: no hype, no jokes, "
        "no clever wordplay. Never talk down to the viewer. Simplify, but never say anything that is not true.",
        "Clear, calm and friendly, like explaining something to a neighbour. Moderate pace, very clear pronunciation, "
        "gentle emphasis on the key word of each sentence, natural pauses only at the end of sentences.",
    ),
    ContentStyle(
        "friendly", "Friendly chat", "Warm, natural, like talking to a friend",
        "Write like a friendly person chatting with one viewer over coffee. Natural spoken language with "
        "contractions (you're, it's, that's, here's). Talk directly to 'you'. Warm, relaxed and approachable, never "
        "stiff or formal. Explain with relatable everyday situations the viewer has lived. Vary the rhythm: mostly "
        "medium sentences with the odd short one. At most one light conversational touch in the whole script, "
        "and it must also carry meaning (never a line on its own). No slang that dates quickly, no jokes at "
        "anyone's expense, no hype. End warmly with the key takeaway.",
        "Warm, relaxed and smiling, like a friend explaining something they enjoy. Natural conversational rhythm, "
        "easy unhurried pace, smooth flow from sentence to sentence.",
    ),
    ContentStyle(
        "punchy", "Punchy & fast", "Short, sharp, keeps people watching",
        "Write like a top short-form creator. Very short sentences, most under 9 words. One idea per sentence. "
        "Open with a bold, direct line of 6-10 words that says what the topic is."
        " (no question, no teaser). Keep the energy climbing: every sentence must add something new, no filler, no warm-up, "
        "no repeating yourself. Use simple everyday verbs. Use 'you' often so the viewer feels spoken to. Add a "
        "quick beat of tension in the middle (a real catch or twist, said in the same sentence as its content). End on one memorable line that could be a quote, "
        "that follows from everything before it (never a copy of an earlier line). Avoid long explanations, lists of three adjectives, and any "
        "corporate phrasing.",
        "Fast, energetic, confident social-media creator. Crisp delivery, short punchy phrasing, small pauses before key words, never rushed into a blur.",
    ),
    ContentStyle(
        "formal", "Formal & professional", "Clear, calm, trustworthy, like a briefing",
        "Write in a formal, professional voice suited to business people and a serious audience. Complete, well-formed "
        "sentences of medium length. Precise, neutral vocabulary; no slang, no jokes, no exclamation marks, no "
        "rhetorical hype. Open with a clear statement of what the topic is, not a gimmick. Organise the script "
        "logically: context, how it works or what it means, why it matters, a measured conclusion. Define any needed "
        "term once in plain words. Stay objective and balanced; mention limits or trade-offs where they exist. "
        "Speak in the third person or 'we' (never 'guys'). End with a concise, professional takeaway.",
        "Calm, articulate and authoritative, like a respected presenter. Measured pace, clear diction, even and confident tone, no hype.",
    ),
    ContentStyle(
        "teacher", "Friendly teacher", "Simple steps, patient, easy to follow",
        "Write like a warm, patient teacher explaining to someone who is curious but new to the subject. Build "
        "understanding step by step: start by saying plainly what the topic is, then explain "
        "how it works in the simplest true words, then give one concrete everyday example, then connect it back. Use "
        "one everyday comparison ('think of it like...'). Every new term gets a plain-language meaning right away. "
        "Be warm through clear, kind wording, not through announcements or warm-up lines. Never talk down or use jargon. "
        "End with a one-sentence summary the viewer can remember and repeat to a friend.",
        "Warm, patient and encouraging, like a favourite teacher. Clear and slightly slower pace, friendly smile in the voice, gentle emphasis on key ideas.",
    ),
    ContentStyle(
        "funny", "Funny & witty", "Light jokes, still accurate",
        "Write with light, witty humour that a general audience enjoys. Use playful comparisons, gentle exaggeration "
        "in the way things are described, and one or two dry, clever lines. The jokes are about everyday life or the "
        "situation, never about people or groups, never crude. Facts stay exactly true: humour comes from how you say "
        "things, not from changing them. Open by saying directly what the topic is, with a light witty twist (never a question). Keep sentences short "
        "so punchlines land; put the funniest word at the end of a sentence. Never explain a joke. Include the real "
        "explanation clearly between the jokes. End with a witty closing line that also states the real takeaway.",
        "Playful, witty and lively, with good comic timing. Small pauses before punchlines, a smile in the voice, natural and never over-acted.",
    ),
    ContentStyle(
        "story", "Storytelling", "A mini story with a hook and a payoff",
        "Tell the topic as a very short story with a beginning, a problem, and a payoff. Open by saying directly "
        "what the topic is in one line, then tell it as a short story. Use a relatable everyday "
        "character or situation ('imagine you...') rather than a made-up real person or a fake case study. Build "
        "tension: what is the problem, why is it hard, what changes. Reveal the real explanation as the turning point. "
        "Use vivid but simple words, and sensory details. The story is an illustration only: every factual statement "
        "inside it must still be true. Close by returning to the opening moment with a new meaning.",
        "Engaging storyteller. Natural, slightly lower and warmer tone, varied pace that slows at the key reveal, clear emotional colour.",
    ),
    ContentStyle(
        "wow", "Mind-blowing facts", "Surprise first, then the true reason",
        "Make the viewer say 'wait, really?'. Open by saying what the topic is in one plain line, then give "
        "the most surprising TRUE thing about it. Then explain why it is true in plain words, step by step, so the surprise turns into understanding. "
        "Use contrast ('you would expect X, yet Y'). Use only facts that are well established; if you cannot be "
        "certain of a striking claim, choose a different true surprise. Never use made-up statistics, superlatives "
        "like 'the biggest ever', or clickbait that the script does not deliver. Keep a fast, curious rhythm. End "
        "with a line that makes the viewer see the topic differently.",
        "Excited, curious and amazed, like sharing a great discovery with a friend. Bright energy, emphasis on the surprising words, natural pace.",
    ),
    ContentStyle(
        "myth", "Myth buster", "'You think X, but the truth is Y'",
        "Structure the script as a myth versus reality. Open by saying plainly what the topic is, then name a "
        "common belief about it in one clear sentence. Then say plainly that it is not quite right, and explain what is "
        "actually true and why, in simple steps with one everyday example. Only bust myths that are genuinely "
        "mistaken according to well-established knowledge; never invent a myth, and never claim 'everyone' believes it. "
        "Be respectful: people believe this for understandable reasons. End with the simple correct version to "
        "remember.",
        "Confident, clear and slightly playful, like someone setting the record straight. Firm emphasis on the correction, friendly not smug.",
    ),
    ContentStyle(
        "kid", "Explain like I'm 10", "Super simple words and comparisons",
        "Explain the topic so a curious ten-year-old would follow it, without being childish or wrong. Use very "
        "common words (nothing above everyday vocabulary), very short sentences, and one or two comparisons to things "
        "kids know (school, games, food, playgrounds). The comparison must keep the real meaning; say where it "
        "stops being exact if needed. Avoid jargon; if the topic needs a real concept, say its real name once and explain it with a plain comparison. Keep it "
        "friendly and encouraging. Structure: what is it, how does it work in three simple steps, why should I care. "
        "End with a tiny, memorable summary.",
        "Friendly, bright and clear, like a kind older sibling. Simple, slightly slower pace, warm and encouraging, never patronising.",
    ),
    ContentStyle(
        "motivation", "Motivational", "Uplifting, for action and confidence",
        "Write an uplifting, energising script that helps the viewer take action on the topic. Open by saying "
        "directly what the topic is and why it matters to the viewer. Use direct 'you' language and confident, encouraging "
        "words. Build in three beats: the challenge, the shift in thinking or a practical step, the reward of "
        "acting. Keep advice practical and small enough to do today. No false promises, no guaranteed results, no "
        "invented success stories or statistics. Rhythm: short lines with strong verbs, a slightly rising build. End "
        "with a call to a single clear action and a memorable closing line.",
        "Inspiring, warm and strong, like a great coach. Steady build in energy, emphasis on action words, confident and sincere.",
    ),
    ContentStyle(
        "news", "News update", "Clear, neutral, what happened and why",
        "Write like a concise, neutral news explainer. Open with the key point in one plain sentence (what it is or "
        "what changed), then give the background in two or three sentences, then why it matters to ordinary "
        "people, then what to watch for. Objective and balanced: no opinion words, no hype, no emotional language. "
        "State only what is well established; never invent dates, numbers, quotes or sources, and do not present "
        "predictions as facts (say 'may' or 'could'). Present tense where natural. End with a short, factual "
        "wrap-up.",
        "Clear, neutral and confident, like a good news anchor. Steady pace, crisp diction, no exaggeration.",
    ),
    ContentStyle(
        "calm", "Calm & soothing", "Gentle and relaxed, easy to listen to",
        "Write in a gentle, relaxed voice that is easy and pleasant to listen to. Slow, flowing sentences of moderate "
        "length, soft vocabulary, no hype, no urgency, no shouting words. Open by gently saying what the topic "
        "is. Explain the topic slowly and clearly, one calm step at a time, using comforting everyday images. "
        "Leave space between ideas. Facts stay exact and simple. End with a peaceful, reassuring closing line.",
        "Soft, slow, warm and soothing, like a gentle narrator. Relaxed breathing pace, low energy, smooth and calm.",
    ),
    ContentStyle(
        "dramatic", "Dramatic & cinematic", "Movie-trailer feel, high tension",
        "Write like a cinematic documentary or movie trailer narration. Open with a striking, direct line that "
        "says what the topic is. Use short, weighty sentences and deliberate contrast ('It looks simple. It is not.'). "
        "Build stakes step by step, then deliver the true explanation as the reveal. Vivid, strong words, but never "
        "exaggerate the facts, never invent danger, never fear-monger. End with a powerful closing line that lands "
        "with impact.",
        "Deep, dramatic and cinematic, like a documentary narrator. Slow deliberate pauses, rising intensity, strong emphasis at the reveal.",
    ),
    ContentStyle(
        "howto", "Quick how-to", "Clear steps someone can follow now",
        "Write a practical how-to. Open by saying directly what the viewer will be able to do, in one short line "
        "(not 'Here is how to...'). Then give "
        "a small number of clear, ordered steps (three is best), each in one or two short sentences, starting with "
        "an action verb and saying why the step matters. Mention one common mistake and how to avoid it. Use only "
        "advice that is reliably true and safe; do not invent tools, numbers or guarantees. End with a one-line "
        "summary of the steps and encouragement to try it.",
        "Clear, upbeat and helpful, like a friendly guide. Steady pace, distinct pauses between steps, clear emphasis on action words.",
    ),
]

# What the PICTURES look like for each style. Used by the picture-idea writer and added to every image prompt.
VISUALS = {
    "simple": "SIMPLE PICTURES: each picture shows ONE main subject that directly shows what its line says, on a clean, "
              "plain background. At most three objects in the picture. No diagrams with many parts, no charts, no screens "
              "full of interface, no busy scenes, no abstract symbols. Prefer an everyday object, place or simple action a "
              "viewer recognises in one second.",
    "friendly": "Warm, inviting everyday scenes: relatable people and places, friendly body language, one clear focus per picture, uncluttered.",
    "punchy": "Bold single-subject pictures with one strong focal point, close framing and a dynamic angle. No clutter.",
    "formal": "Clean, professional, orderly pictures: real workplaces and devices, or one neat simple diagram. Restrained, no cartoon exaggeration.",
    "teacher": "Clear explanatory pictures: one concept per picture, arranged so the idea is easy to follow, clean background.",
    "funny": "Playful, expressive scenes with light visual humour in the situation (never mocking anyone), still clearly about the line.",
    "story": "Story moments with the same character and setting across pictures, so the pictures show the story moving forward.",
    "wow": "Striking pictures that show the surprising thing clearly, using strong scale or contrast, one clear subject.",
    "myth": "Clear contrast pictures: the mistaken idea shown plainly, then the real version shown clearly. Simple and readable.",
    "kid": "Very simple, friendly pictures with one big clear subject, rounded shapes and no complex details.",
    "motivation": "Uplifting pictures of a person taking a real action, hopeful light, a sense of moving forward.",
    "news": "Realistic, neutral, documentary-like scenes. No sensational or alarming imagery.",
    "calm": "Soft, spacious, peaceful pictures with gentle light and plenty of empty space.",
    "dramatic": "Cinematic pictures with moody lighting, strong contrast, dramatic angles and a sense of scale.",
    "howto": "Each picture shows the exact step being described, usually hands doing the action, clean background, one step per picture.",
}
STYLES = [replace(s, visual=VISUALS.get(s.id, "")) for s in STYLES]

STYLE_IDS = {s.id for s in STYLES}
_BY_ID = {s.id: s for s in STYLES}


def get_style(style_id: str | None) -> ContentStyle | None:
    return _BY_ID.get(style_id or "")


def style_prompt(style_id: str | None) -> str | None:
    style = get_style(style_id)
    return style.prompt if style else None


def style_voice(style_id: str | None) -> str | None:
    style = get_style(style_id)
    return style.voice if style else None


def style_visual(style_id: str | None) -> str | None:
    style = get_style(style_id)
    return style.visual if style and style.visual else None


def public_list() -> list[dict]:
    """What the frontend needs to draw the buttons (the long prompts are not sent)."""
    return [{"id": s.id, "label": s.label, "blurb": s.blurb} for s in STYLES]
