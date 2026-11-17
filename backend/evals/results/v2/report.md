# Writing quality report: v2

Overall average: **4.34** / 5 over 27 cases
By score: {'hook': 3.63, 'clarity': 4.0, 'accuracy': 4.59, 'focus': 4.96, 'flow': 4.37, 'ending': 3.93, 'owner': 4.63, 'density': 4.59}
Code issues: 0

| case | avg | code+settings issues |
|---|---|---|
| vpn | 3.5 | 0 |
| urdu_ai_jobs | 3.75 | 0 |
| ml_vs_dl | 3.88 | 0 |
| ssd_hdd | 4.0 | 0 |
| rag | 4.12 | 0 |
| password_manager | 4.12 | 0 |
| two_factor | 4.12 | 0 |
| llm_tokens | 4.12 | 0 |
| quantum | 4.12 | 0 |
| gpu_vs_cpu | 4.25 | 0 |
| deepfakes | 4.25 | 0 |
| algorithms_feed | 4.25 | 0 |
| chat_fact_fix | 4.25 | 0 |
| 5g | 4.38 | 0 |
| chat_vague | 4.38 | 0 |
| api | 4.5 | 0 |
| open_source | 4.5 | 0 |
| chat_rag_captions | 4.5 | 0 |
| https_lock | 4.62 | 0 |
| cloud | 4.62 | 0 |
| blockchain | 4.62 | 0 |
| phishing | 4.62 | 0 |
| chat_music_speed | 4.62 | 0 |
| chat_urdu_no_music | 4.62 | 0 |
| qr_codes | 4.75 | 0 |
| wifi | 4.75 | 0 |
| cookies | 4.88 | 0 |

## rag  (avg 4.12, 30s, style simple, spend $0.0987)
Topic: What RAG (retrieval-augmented generation) is and why a plain LLM is not enough
Scores: {'hook': 3, 'clarity': 4, 'accuracy': 5, 'focus': 5, 'flow': 4, 'ending': 4, 'owner': 4, 'density': 4}

**Final script:**

Can a text-writing program sound certain yet get new facts wrong? A language model, a text-writing program, uses past training and your question. Retrieval-augmented generation, or RAG, finds relevant passages in outside documents. It adds those passages to your question before the language model answers. The program answers using passages and past learning, without changing its training. Check RAG's sources: bad passages or misreading them can still give wrong answers.

- problems: “new facts” -> Vague: viewers may not realize the problem is information missing from the model’s training or question. | “A language model, a text-writing program” -> Repeats the hook’s wording instead of stating that limitation directly.
- missing: An explicit reason a plain language model may not be enough: it may lack current, specialized, or private information.
- code checks: clean
- settings: ok
- better hook: An AI can sound certain about facts it has never seen.
- verdict: Accurate and well focused, but it leaves the reason a plain language model needs retrieved information too implicit.

## ml_vs_dl  (avg 3.88, 30s, style simple, spend $0.1017)
Topic: Machine learning vs deep learning: the difference and their use cases
Scores: {'hook': 3, 'clarity': 4, 'accuracy': 5, 'focus': 4, 'flow': 4, 'ending': 3, 'owner': 3, 'density': 5}

**Final script:**

Can computers learn which clues matter in a picture? Machine learning predicts from examples without writing every rule; deep learning is one kind. Its multilayer artificial neural networks—linked layers of simple calculations—learn useful clues. Other methods often use clues people chose in advance. Neither always wins; deep learning often needs more examples and computer power. Deep learning often suits pictures; other methods often suit customer records.

- problems: Can computers learn which clues matter in a picture? -> Opens on pictures rather than the difference viewers came to learn. | Deep learning often suits pictures; other methods often suit customer records. -> Names types of data, not what either method would do with them; the ending lacks a concrete payoff.
- missing: Concrete use cases, such as recognizing objects in pictures or predicting customer churn.
- code checks: clean
- settings: ok
- better hook: Deep learning is a type of machine learning—so why use anything else?
- verdict: The distinction is accurate and concise, but the script needs a stronger opening and a concrete use case.

## https_lock  (avg 4.62, 20s, style simple, spend $0.0732)
Topic: What does the lock icon (HTTPS) in your browser really mean?
Scores: {'hook': 4, 'clarity': 3, 'accuracy': 5, 'focus': 5, 'flow': 5, 'ending': 5, 'owner': 5, 'density': 5}

**Final script:**

Can a locked site be dishonest? Yes: the lock marks HTTPS. HTTPS means a secure web connection: it encrypts messages and detects changes. A certificate helps your browser verify the domain in its address bar. A fake shop can use HTTPS; the lock doesn't make it trustworthy.

- jargon: encrypts | certificate | domain
- problems: Can a locked site be dishonest? -> Calling the site 'locked' briefly blurs the key distinction: the lock describes the connection, not the site.
- code checks: clean
- settings: ok
- better hook: That browser lock secures the connection—not the website.
- verdict: Accurate, focused, and tightly paced; replace a few technical terms with everyday language.

## cookies  (avg 4.88, 30s, style simple, spend $0.0886)
Topic: What browser cookies are and why websites ask you to accept them
Scores: {'hook': 4, 'clarity': 5, 'accuracy': 5, 'focus': 5, 'flow': 5, 'ending': 5, 'owner': 5, 'density': 5}

**Final script:**

Why does a website ask before tracking your visits? A cookie is small data your browser stores for a website. Your browser sends it back to that website on later visits. Sites recognize your browser; other cookies measure visits or track browsing for ads. Privacy rules in many places require consent for some cookie uses. Cookies for ads may need consent; cookies keeping you signed in may not.

- code checks: clean
- settings: ok
- better hook: A cookie pop-up doesn’t mean you must accept every cookie.
- verdict: Clear, accurate, and well paced; a more immediate opening would make it stronger.

## 5g  (avg 4.38, 45s, style simple, spend $0.1131)
Topic: How is 5G different from 4G, really?
Scores: {'hook': 4, 'clarity': 4, 'accuracy': 4, 'focus': 5, 'flow': 4, 'ending': 4, 'owner': 5, 'density': 5}

**Final script:**

Why does five G sometimes feel like four G? Five G New Radio changes how phones connect to towers. Compared with four G LTE, the older system, it can use wider radio channels. Wider channels carry more information at once, especially when many people connect. Improved antenna methods can also help carry more in crowded places. Five G can use low, middle, or high radio frequencies. Higher ones can carry more information, but signals travel less far. Some five G needs four G's network; independent five G can reduce delay. The five G label alone promises neither faster downloads nor less delay.

- problems: “Higher ones can carry more information” -> Higher frequency alone does not mean more capacity; the available channel width and network setup matter too. | “The five G label alone promises neither faster downloads nor less delay” -> The takeaway is correct, but it does not explicitly connect the viewer’s experience to the frequency used and whether the network relies on 4G.
- code checks: clean
- settings: ok
- better hook: Your phone says 5G—so why does it feel like 4G?
- verdict: A tight, mostly clear explanation that needs one sharper link between how 5G is built and what viewers actually notice.

## password_manager  (avg 4.12, 45s, style howto, spend $0.085)
Topic: Why you should use a password manager and how to start
Scores: {'hook': 4, 'clarity': 4, 'accuracy': 4, 'focus': 5, 'flow': 4, 'ending': 3, 'owner': 5, 'density': 4}

**Final script:**

How can you use strong passwords without memorizing them all? A password manager makes, stores, and fills passwords from a protected vault. Use a different strong password for each account; a leaked one cannot unlock others. Choose a reputable manager, then make its master password long, unique, and memorable. Enable multifactor authentication, an extra sign-in check, when available. Set it up on devices and browsers; store recovery details safely. Add accounts as you use them, starting with important ones. Replace weak or reused passwords with generated ones as you add accounts. Start with email: replace its reused password with a generated one.

- jargon: vault | master password | recovery details
- problems: “store recovery details safely” -> Viewers are not told what details to save or where to keep them. | “Start with email: replace its reused password” -> Assumes the viewer’s email password is reused; it may already be unique. | “Add accounts as you use them, starting with important ones” / “Start with email” -> Repeats the starting instruction, so the ending loses impact.
- code checks: clean
- settings: ok
- better hook: One leaked password can unlock every account where you reused it.
- verdict: A practical, accurate guide that needs a clearer recovery tip and a sharper, less repetitive ending.

## two_factor  (avg 4.12, 30s, style simple, spend $0.0869)
Topic: Two-factor authentication explained simply for my parents
Scores: {'hook': 4, 'clarity': 3, 'accuracy': 4, 'focus': 5, 'flow': 4, 'ending': 5, 'owner': 4, 'density': 4}

**Final script:**

A stolen password might not open your account. Two-factor authentication requires two different kinds of proof, not just two steps. A password is something you know; a phone or security key is something you have. An authenticator app, a phone tool, can show a sign-in code. Your account checks your password and that code before letting you in. Never give a sign-in code to anyone who calls or messages asking for it.

- jargon: security key
- problems: “A password is something you know; a phone or security key is something you have.” -> Having a phone alone is not the second proof; a code from an app on it can be. | “An authenticator app, a phone tool” -> “Phone tool” is too vague to help a parent understand what the app does. | “Your account checks your password and that code” -> This makes a code sound necessary for every kind of two-factor authentication, although a security key works differently.
- code checks: clean
- settings: ok
- better hook: If someone steals your password, a second check can still keep them out.
- verdict: A focused, useful explanation with a strong safety ending, but the phone and security-key examples need clearer wording for parents.

## cloud  (avg 4.62, 30s, style simple, spend $0.064)
Topic: What is the cloud, and where do my photos go?
Scores: {'hook': 4, 'clarity': 5, 'accuracy': 4, 'focus': 5, 'flow': 5, 'ending': 4, 'owner': 5, 'density': 5}

**Final script:**

Your cloud photos aren't floating in the sky. The cloud is a company's computers and storage reached through the internet. Uploading sends your photo over the internet to that company's computers. Real drives in data centers, buildings full of computers, store photos linked to your account. Your phone may keep a separate copy; syncing means keeping copies matched. Check your sync settings: they decide what stays and whether deleting affects both copies.

- problems: “they decide what stays and whether deleting affects both copies” -> Deletion behavior also depends on the service, not just the sync settings.
- code checks: clean
- settings: ok
- better hook: Your cloud photos are stored on real drives in someone else’s building.
- verdict: Clear and tightly focused; qualify the final line so it doesn’t make sync settings sound like the only factor.

## blockchain  (avg 4.62, 30s, style simple, spend $0.0737)
Topic: Blockchain in 30 seconds, no hype
Scores: {'hook': 4, 'clarity': 4, 'accuracy': 4, 'focus': 5, 'flow': 5, 'ending': 5, 'owner': 5, 'density': 5}

**Final script:**

What happens if someone secretly changes an old blockchain entry? A blockchain is a shared ledger, a record of entries in ordered blocks. Each block points back through a cryptographic hash, a digital fingerprint. That fingerprint changes if the earlier block's contents change. Participants follow agreed rules to decide which new blocks join the ledger. Broken links expose tampering, but cannot prove the original entries were true.

- problems: "That fingerprint changes if the earlier block's contents change" -> A newly calculated fingerprint changes; the fingerprint already stored in the next block does not. That mismatch is what reveals the edit. | "Broken links expose tampering" -> True when the links remain broken, but an attacker may try to rewrite later blocks too. How difficult that is depends on the network.
- code checks: clean
- settings: ok
- better hook: Change an old blockchain record, and the next block can expose it.
- verdict: A tight, unhyped explanation that needs a more precise account of how changed records are detected.

## qr_codes  (avg 4.75, 30s, style simple, spend $0.0795)
Topic: How does a QR code store information?
Scores: {'hook': 4, 'clarity': 5, 'accuracy': 5, 'focus': 5, 'flow': 5, 'ending': 4, 'owner': 5, 'density': 5}

**Final script:**

How can a QR code hold words without drawing letters? Dark and light squares form a grid of bits: zeros and ones. A chosen rule turns text or numbers into those bits. Those bits can store a web address; no square directly stands for a letter. Corner patterns guide a scanner to find and read the grid. Error-correction bits act as backups, helping recover information from some damaged squares.

- code checks: clean
- settings: ok
- better hook: A QR code stores words as 0s and 1s, not tiny letters.
- verdict: Clear and accurate for 30 seconds; a sharper opening and a final line that ties back to how the squares store information would make it stronger.

## gpu_vs_cpu  (avg 4.25, 30s, style simple, spend $0.0756)
Topic: GPU vs CPU: why AI needs GPUs
Scores: {'hook': 4, 'clarity': 4, 'accuracy': 5, 'focus': 5, 'flow': 4, 'ending': 3, 'owner': 4, 'density': 5}

**Final script:**

AI runs without graphics processors, so why use them? Central processors handle varied jobs, including steps done in order. Graphics processors have many working parts calculating at the same time. Large neural networks, layered AI systems, repeatedly calculate across number grids. Graphics processors split those grid calculations across their working parts, speeding large networks. They also deliver numbers quickly; central processors still handle other jobs.

- problems: “Central processors” and “graphics processors” -> the script never names CPUs or GPUs, the terms viewers expect from the topic. | “They also deliver numbers quickly” -> vague about what moves the numbers or why that helps. | “They also deliver numbers quickly; central processors still handle other jobs” -> the final line joins two separate points instead of landing one clear takeaway.
- missing: Explicitly identify the CPU and GPU by name.
- code checks: clean
- settings: ok
- better hook: Why do large AI models often run faster on GPUs than CPUs?
- verdict: Accurate and efficient, but name the two processors and give the ending a sharper payoff.

## deepfakes  (avg 4.25, 20s, style myth, spend $0.0768)
Topic: Deepfakes: can you always spot them?
Scores: {'hook': 3, 'clarity': 4, 'accuracy': 5, 'focus': 5, 'flow': 4, 'ending': 4, 'owner': 5, 'density': 4}

**Final script:**

Would you always catch a fake voice in a recording? No. You cannot always spot deepfakes by looking or listening. Deepfakes use artificial intelligence, computer tools that convincingly imitate faces or voices. Missing flaws don't prove it's real; check the source and independent evidence.

- problems: “Would you always catch a fake voice in a recording?” -> The opening narrows the topic to audio, though deepfakes can also be images or video. | “Missing flaws don't prove it's real” -> “Flaws” has not been introduced, and “it's” has no clear referent.
- code checks: clean
- settings: ok
- better hook: A deepfake can fool both your eyes and ears.
- verdict: Accurate and on topic, but the narrow hook and awkward final phrasing keep it from being publish-ready.

## vpn  (avg 3.5, 20s, style funny, spend $0.0905)
Topic: Does a VPN make you anonymous?
Scores: {'hook': 3, 'clarity': 3, 'accuracy': 4, 'focus': 5, 'flow': 4, 'ending': 2, 'owner': 3, 'density': 4}

**Final script:**

Can websites recognize you through a VPN disguise? A VPN (virtual private network) scrambles messages to its server; sites see its address, not yours. Internet providers see VPNs; VPN companies see your address and may see sites. Logins, cookies, and browser fingerprinting—distinctive browser details—can identify you.

- jargon: cookies
- problems: “Can websites recognize you through a VPN disguise?” -> The phrasing is awkward and delays the answer to the owner’s question. | “sites see its address, not yours” -> “Address” is vague; the distinction is between the VPN server’s IP address and your home IP address. | “Internet providers see VPNs” -> This does not clearly say that your internet provider can see you connected to a VPN, while the VPN provider gains some visibility. | “Logins, cookies, and browser fingerprinting—distinctive browser details—can identify you.” -> The script ends with a list instead of a clear, funny payoff.
- missing: An explicit “no”: a VPN does not make you anonymous. | A distinctly funny style.
- code checks: clean
- settings: ok
- better hook: A VPN is a fake mustache online, not an invisibility cloak.
- verdict: The facts are mostly sound, but the script needs a direct answer, plainer wording, and an actual joke.

## algorithms_feed  (avg 4.25, 30s, style story, spend $0.0684)
Topic: How the social media feed algorithm decides what you see
Scores: {'hook': 4, 'clarity': 4, 'accuracy': 4, 'focus': 5, 'flow': 4, 'ending': 4, 'owner': 4, 'density': 5}

**Final script:**

You refresh your feed, and unfamiliar posts appear first. It gathers posts from accounts you follow and recommended sources. Platform rules may block posts that break them. It ranks what's left using your past actions, post content, and freshness to predict interest. Watch, like, skip, or hide one, and later recommendations can change. Switch platforms or feed settings, and you may see different posts.

- jargon: recommended sources
- problems: "unfamiliar posts appear first" -> Suggests this is the usual result of refreshing, though some feeds show only followed accounts or use a different order. | "recommended sources" -> Vague for a viewer hearing it once; say "other accounts the app suggests." | "Switch platforms or feed settings" -> The final shift is abrupt after the example of how your actions affect recommendations.
- missing: A sustained storytelling thread; the opening scene quickly becomes a list of steps.
- code checks: clean
- settings: ok
- better hook: Why is a stranger’s post above your friend’s?
- verdict: A tight, mostly accurate explanation that needs a more engaging story and a sharper final payoff.

## ssd_hdd  (avg 4.0, 30s, style kid, spend $0.0813)
Topic: SSD vs hard drive, explained like I'm 10
Scores: {'hook': 3, 'clarity': 3, 'accuracy': 5, 'focus': 5, 'flow': 4, 'ending': 4, 'owner': 4, 'density': 4}

**Final script:**

Why do some drives open files faster than others? Both keep files even when your computer is off. Hard drives spin magnetic disks. A moving arm reads and writes files. An SSD, or solid-state drive, uses flash memory chips that hold files without moving parts. Without a moving arm, SSDs usually open files faster and handle bumps better. Hard drives usually cost less for equal space. Pick an SSD for speed.

- jargon: magnetic disks | solid-state drive | flash memory chips
- problems: "Why do some drives open files faster than others?" -> The hook does not name the two drives, so the topic takes a moment to become clear. | "Both keep files even when your computer is off." -> A listener has not yet been told what “both” refers to. | "Hard drives usually cost less for equal space." -> “Equal space” could mean physical size rather than the same amount of file storage.
- code checks: clean
- settings: ok
- better hook: Your hard drive spins, but an SSD doesn’t—which opens files faster?
- verdict: Accurate and tightly focused, but it needs a clearer opening and simpler language for a 10-year-old.

## phishing  (avg 4.62, 30s, style howto, spend $0.0836)
Topic: How to spot a phishing email
Scores: {'hook': 4, 'clarity': 4, 'accuracy': 5, 'focus': 5, 'flow': 5, 'ending': 4, 'owner': 5, 'density': 5}

**Final script:**

An urgent email wants your password—could it be a scam? Phishing scams can disguise senders; check the full address, not just the name. Unexpected demands for passwords, codes, money, or urgent action are warning signs. Check where links lead before opening; beware unexpected attachments, too. Don't reply or click its links; find the organization's site yourself. Use that trusted site to check the request before sharing information or paying.

- problems: “Check where links lead before opening” -> Useful advice, but it does not tell viewers how to see a link’s destination without opening it.
- code checks: clean
- settings: ok
- better hook: An email demands your password right now? Check who sent it before you click.
- verdict: A focused, accurate 30-second how-to that would be stronger with one concrete way to inspect a link.

## llm_tokens  (avg 4.12, 30s, style simple, spend $0.0796)
Topic: What are tokens in ChatGPT-style models, and why do they matter?
Scores: {'hook': 3, 'clarity': 4, 'accuracy': 4, 'focus': 5, 'flow': 4, 'ending': 4, 'owner': 5, 'density': 4}

**Final script:**

One word can turn into several tokens, or text pieces. A tokenizer, a text splitter, makes those pieces. They include words, word parts, punctuation, and attached spaces. Each piece gets a numbered label, then ChatGPT turns it into usable numbers. ChatGPT uses earlier pieces to predict the next token, one at a time. Token counts limit what ChatGPT can consider at once and often affect usage costs.

- problems: “then ChatGPT turns it into usable numbers” -> Too vague to help a viewer understand what happens to the numbered label. | “Token counts limit what ChatGPT can consider at once” -> The model has a limit on the total tokens it can consider; the wording makes the source of that limit unclear.
- code checks: clean
- settings: ok
- better hook: A single word can count as several tokens to ChatGPT.
- verdict: Accurate and focused overall, but the opening could grab attention faster and the context-limit explanation needs more precision.

## quantum  (avg 4.12, 45s, style wow, spend $0.1042)
Topic: Mind-blowing facts about quantum computers
Scores: {'hook': 3, 'clarity': 3, 'accuracy': 5, 'focus': 5, 'flow': 4, 'ending': 4, 'owner': 4, 'density': 5}

**Final script:**

Quantum computers can make paths to unwanted answers cancel. You might expect them to speed up everything, yet they cannot. A qubit, a quantum computer's basic unit, combines zero and one possibilities. Measuring it gives one result, not every possibility at once. Each added qubit doubles the numbers needed to describe the group. Some qubits become linked, sharing a state no separate descriptions can capture. Interference strengthens paths toward useful results and weakens others before measurement. Stray disturbances can spoil those states, so controlling errors matters. When errors stay controlled, quantum computers can beat ordinary ones on certain problems.

- jargon: state
- problems: "paths to unwanted answers cancel" -> The opening is intriguing but too abstract to grasp immediately. | "Each added qubit doubles the numbers needed to describe the group" -> The doubling is striking, but viewers are not told why those numbers matter. | "sharing a state no separate descriptions can capture" -> This is hard to understand on a single listen.
- code checks: clean
- settings: ok
- better hook: A quantum computer can make wrong answers cancel each other out.
- verdict: Accurate and focused, but its most surprising facts need plainer language and a stronger payoff.

## wifi  (avg 4.75, 30s, style simple, spend $0.0895)
Topic: How does Wi-Fi send data through the air?
Scores: {'hook': 4, 'clarity': 4, 'accuracy': 5, 'focus': 5, 'flow': 5, 'ending': 5, 'owner': 5, 'density': 5}

**Final script:**

How does your photo cross a room without wires? Wi-Fi uses radio waves: electromagnetic waves, not sound. A phone splits your photo into packets: bundles of bits, or ones and zeros. It changes a radio signal's strength and timing to carry bits. One antenna sends the waves. Another turns them into an electrical signal. The receiver decodes bits, asking for damaged packets to be resent before rebuilding your photo.

- jargon: electromagnetic waves
- problems: “strength and timing” -> “Timing” is vague; it does not clearly tell a listener what changes about the wave.
- code checks: clean
- settings: ok
- better hook: Your phone can send a photo across a room by changing radio waves.
- verdict: A focused, accurate script with a strong payoff; one unexplained term and one vague phrase keep it from being publish-ready unchanged.

## api  (avg 4.5, 30s, style simple, spend $0.064)
Topic: What is an API? Use a simple everyday comparison.
Scores: {'hook': 3, 'clarity': 5, 'accuracy': 5, 'focus': 5, 'flow': 5, 'ending': 4, 'owner': 5, 'density': 4}

**Final script:**

How can programs cooperate without seeing how each other works? An application programming interface, or API, is an agreed way for software to interact. A restaurant menu shows what you can order, not how it's cooked. An API sets out requests, needed details, and possible results. One program asks. Another returns information or performs an action. An API is the menu for software, not the kitchen behind it.

- problems: “How can programs cooperate without seeing how each other works?” -> Accurate, but abstract for a fast-scrolling viewer; the everyday comparison would make a stronger opening. | “An API is the menu for software, not the kitchen behind it.” -> Clear takeaway, but it largely repeats the earlier menu comparison.
- code checks: clean
- settings: ok
- better hook: Ever ordered dinner without seeing the kitchen? Software can work the same way.
- verdict: A clear, accurate explanation that meets the brief, with a hook and ending that could work harder.

## open_source  (avg 4.5, 30s, style simple, spend $0.083)
Topic: What does open source mean, and why do big companies use it?
Scores: {'hook': 4, 'clarity': 4, 'accuracy': 4, 'focus': 5, 'flow': 5, 'ending': 4, 'owner': 5, 'density': 5}

**Final script:**

Why can companies change software they did not write? Source code is readable instructions for software; a license grants permission under rules. Open-source licenses let anyone use, read, change, and share software. Companies can use it in products, but may have to give credit. Some licenses require changed versions to keep the same license. Companies adapt shared software together, reducing repeated work and upkeep of separate versions.

- problems: “Some licenses require changed versions to keep the same license.” -> This can sound as though merely changing code triggers the rule; it generally matters when a changed version is shared. | “upkeep of separate versions” -> The payoff is useful but abstract for a viewer hearing it once.
- code checks: clean
- settings: ok
- better hook: Why do big companies use software anyone can change?
- verdict: A tight, focused explanation that needs a more precise license caveat and a simpler final payoff.

## urdu_ai_jobs  (avg 3.75, 30s, style calm, spend $0.1544)
Topic: Will AI take our jobs?
Scores: {'hook': 3, 'clarity': 3, 'accuracy': 3, 'focus': 5, 'flow': 4, 'ending': 3, 'owner': 5, 'density': 4}

**Final script:**

مشین آپ کی نوکری کے کتنے کام سنبھالے گی؟ نوکری میں کئی کام ہیں؛ مصنوعی ذہانت، کمپیوٹر کی مدد، کچھ سنبھالتی ہے۔ کافی کام بھروسے سے کرے، ادارہ اپنائے تو نوکری جا سکتی ہے۔ مدد کرے تو کام بدلتا ہے، نوکری لازماً ختم نہیں ہوتی۔ کچھ کارکن نوکری کھوئیں گے؛ کئی نوکریاں بدلیں گی۔ نئی نوکریاں الگ ہنر مانگ سکتی ہیں۔ روزگار بڑھے یا گھٹے، نامعلوم ہے؛ یہ ہمارے فیصلوں پر ہے۔

- problems: «مصنوعی ذہانت، کمپیوٹر کی مدد، کچھ سنبھالتی ہے» -> جملہ سننے میں الجھا ہوا ہے، اور «کمپیوٹر کی مدد» مصنوعی ذہانت کی واضح وضاحت نہیں۔ | «کچھ کارکن نوکری کھوئیں گے» -> یہ نتیجہ یقینی انداز میں کہتا ہے؛ «کچھ کارکن نوکری کھو سکتے ہیں» زیادہ محتاط اور درست ہے۔ | «یہ ہمارے فیصلوں پر ہے» -> واضح نہیں کہ کن کے فیصلے مراد ہیں؛ اداروں، کارکنوں اور حکومتوں کا کردار بتائیں۔
- code checks: clean
- settings: ok
- better hook: کیا اے آئی آپ کی پوری نوکری لے گی، یا صرف کچھ کام؟
- verdict: اسکرپٹ موضوع پر قائم اور پرسکون ہے، مگر دو مبہم جملے اور ایک حد سے زیادہ یقینی دعویٰ اشاعت سے پہلے درست کریں۔

## chat_rag_captions  (avg 4.5, 30s, style simple, spend $0.1047)
Topic: Why we need RAG and why a simple LLM is not enough
Scores: {'hook': 4, 'clarity': 4, 'accuracy': 5, 'focus': 5, 'flow': 4, 'ending': 4, 'owner': 5, 'density': 5}

**Final script:**

Why can a chatbot miss facts it once read? A large language model, or LLM, writes from what it learned, not a searchable book. Your question may not include today's school notice, so the answer could be outdated. Retrieval-augmented generation, or RAG, fetches relevant documents when you ask. It gives the LLM useful sections to read before answering. RAG can supply missing information, but its answer still needs checking.

- problems: “facts it once read” -> the hook suggests information the model previously encountered, but the example switches to a notice it may never have seen. | “Your question may not include today's school notice” -> the script has not established what the viewer is asking about, so the example takes a moment to connect.
- code checks: clean
- settings: ok
- better hook: Why might a chatbot get today's school notice wrong?
- verdict: A concise, accurate explanation that fits 30 seconds, with a small disconnect between its hook and example.

Chat: I want a video on RAG -> ops [{'op': 'set', 'key': 'topic', 'value': 'RAG'}] || focus on why we need RAG and why a simple LLM is not enough -> ops [{'op': 'set', 'key': 'topic', 'value': 'Why we need RAG and why a simple LLM is not enough'}] || captions on -> ops [{'op': 'set', 'key': 'captions', 'value': 'on'}] || keep it 30 seconds -> ops [{'op': 'set', 'key': 'length', 'value': '30 seconds'}]

## chat_music_speed  (avg 4.62, 30s, style simple, spend $0.0923)
Topic: How ChatGPT remembers a conversation (context window)
Scores: {'hook': 4, 'clarity': 5, 'accuracy': 5, 'focus': 5, 'flow': 4, 'ending': 4, 'owner': 5, 'density': 5}

**Final script:**

Why can ChatGPT miss something you said earlier? It does not truly remember. It rereads the chat supplied for each reply. Its context window limits how many tokens, or text pieces, fit at once. Past that limit, older chat gets cut or shortened. It might miss your dog's name from earlier. Saved memory can carry details across chats when enabled, but cannot widen the window.

- problems: “Saved memory can carry details across chats when enabled, but cannot widen the window.” -> Accurate, but it introduces a separate feature in the final line instead of paying off the example of a missed detail.
- code checks: clean
- settings: ok
- better hook: ChatGPT can lose track of your dog’s name—even in the same chat.
- verdict: Clear and accurate, with a strong explanation that needs a more memorable final payoff.

Chat: video about how ChatGPT remembers a conversation (context window) -> ops [{'op': 'set', 'key': 'topic', 'value': 'How ChatGPT remembers a conversation (context window)'}] || music at 5 percent and voice speed 1.2x -> ops [{'op': 'set', 'key': 'music_volume', 'value': '5%'}, {'op': 'set', 'key': 'speed', 'value': '1.2x'}] || main point: it does not really remember, it re-reads the chat each time -> ops [{'op': 'set', 'key': 'points', 'value': 'It does not really remember; it re-reads the chat it is given each time'}]

## chat_urdu_no_music  (avg 4.62, 30s, style howto, spend $0.0821)
Topic: How to create a strong password: 3 tips
Scores: {'hook': 4, 'clarity': 5, 'accuracy': 5, 'focus': 5, 'flow': 4, 'ending': 4, 'owner': 5, 'density': 5}

**Final script:**

Could one stolen password unlock all your accounts? First, use at least fifteen characters to make guessing harder. Choose random words, or have a password-making app generate random characters. Give each account its own password, so one stolen password cannot unlock others. Avoid familiar quotes and names because they make passwords easier to guess. For your next account, choose a long, random password you haven't used before.

- problems: "Could one stolen password unlock all your accounts? First, use at least fifteen characters" -> The hook raises password reuse, but the first tip switches to length before addressing it. | "First" -> The other two tips are not signposted, making the three-tip structure less clear when heard once.
- code checks: clean
- settings: ok
- better hook: Is your password long, unpredictable, and yours alone?
- verdict: Accurate, concise, and ready to use, with a small flow issue between the hook and first tip.

Chat: mujhe cybersecurity pe video chahiye, password ke baare mein -> ops [{'op': 'set', 'key': 'topic', 'value': 'Passwords in cybersecurity'}] || strong password kaise banaye, 3 tips -> ops [{'op': 'set', 'key': 'topic', 'value': 'How to create a strong password: 3 tips'}] || music nahi chahiye, aur captions bhi off -> ops [{'op': 'set', 'key': 'music', 'value': 'none'}, {'op': 'set', 'key': 'captions', 'value': 'off'}]

## chat_fact_fix  (avg 4.25, 45s, style teacher, spend $0.0985)
Topic: what an operating system does
Scores: {'hook': 4, 'clarity': 4, 'accuracy': 5, 'focus': 5, 'flow': 4, 'ending': 3, 'owner': 5, 'density': 4}

**Final script:**

Your phone is running a manager you never see. That manager is the operating system: software helping apps use phone parts. It sits between apps and phone parts, passing requests along. It gives running apps turns on the main chip. It manages memory, the working space apps use while running. It manages saved files, so apps needn't control storage directly. It handles taps and screen images, and limits access to features and private files. Android is based on the Linux kernel, which helps manage phone parts. Android's kernel is one part of its operating system, not all of it.

- problems: “It sits between apps and phone parts, passing requests along.” -> Repeats the previous sentence, and “passing requests along” makes the operating system sound more passive than it is. | “Android's kernel is one part of its operating system, not all of it.” -> Correct, but the final line lands on a distinction rather than the main takeaway: what the operating system does.
- code checks: clean
- settings: ok
- better hook: Your phone is running a manager you never see—and every app depends on it.
- verdict: Accurate and easy to follow, but it needs a stronger final payoff about the operating system’s job.

Chat: make a video on what an operating system does -> ops [{'op': 'set', 'key': 'topic', 'value': 'what an operating system does'}] || hook: your phone is running a manager you never see -> ops [{'op': 'set', 'key': 'hook', 'value': 'your phone is running a manager you never see'}] || also mention that Android is based on the Linux kernel -> ops [{'op': 'set', 'key': 'facts', 'value': 'Android is based on the Linux kernel'}] || 45 seconds, friendly teacher style, captions on -> ops [{'op': 'set', 'key': 'length', 'value': '45 seconds'}, {'op': 'set', 'key': 'style', 'value': 'Friendly teacher'}, {'op': 'set', 'key': 'captions', 'value': 'on'}]

## chat_vague  (avg 4.38, 30s, style friendly, spend $0.0752)
Topic: What AI agents can do for you
Scores: {'hook': 3, 'clarity': 4, 'accuracy': 5, 'focus': 5, 'flow': 5, 'ending': 4, 'owner': 5, 'density': 4}

**Final script:**

Could an AI agent take on that task you keep postponing? An AI agent—an artificial intelligence helper—tackles goals in steps. It uses what it finds to choose its next step. With your permission and suitable tools, it can gather information or act in connected apps. But it can't go beyond its access, and it can make mistakes. Check important results and actions before you rely on its work.

- jargon: suitable tools
- problems: “that task you keep postponing” -> The hook is relatable but too vague to show what an agent could do for the viewer. | “an artificial intelligence helper” -> Adds little to the clearer explanation that follows. | “it can't go beyond its access” -> Accurate, but abstract for a viewer hearing it once.
- code checks: clean
- settings: ok
- better hook: An AI agent can work through a task, not just answer a question.
- verdict: Accurate, focused, and ready for a 30-second read, but a more concrete hook and plainer wording would make it stronger.

Chat: something about AI agents -> ops [{'op': 'set', 'key': 'topic', 'value': 'AI agents'}] || what do you suggest? -> ops [] || ok go with the first one -> ops [{'op': 'set', 'key': 'topic', 'value': 'What AI agents can do for you'}]
