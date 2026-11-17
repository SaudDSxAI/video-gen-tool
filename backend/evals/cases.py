"""Test set for the writing quality loop. Text only: no pictures, voice or video are made.

Two kinds of case:
- "request": one message, like the web agent box.
- "chat":    a WhatsApp talk (owner messages only). The real discussion AI runs on each message, then FINAL.
"expect" holds settings the plan MUST end up with (checked by code).
"""

CASES = [
    # ---- plain requests, many kinds of digital tech
    {"id": "rag", "kind": "request", "text": "Make a short on what RAG (retrieval-augmented generation) is and why a plain LLM is not enough."},
    {"id": "ml_vs_dl", "kind": "request", "text": "ML vs DL: the difference between machine learning and deep learning, with use cases."},
    {"id": "https_lock", "kind": "request", "text": "What does the lock icon (HTTPS) in the browser really mean?"},
    {"id": "cookies", "kind": "request", "text": "Explain browser cookies: what they are and why websites ask you to accept them."},
    {"id": "5g", "kind": "request", "text": "45 second video: how is 5G different from 4G, really?"},
    {"id": "password_manager", "kind": "request", "text": "Quick how-to: why you should use a password manager and how to start."},
    {"id": "two_factor", "kind": "request", "text": "Two-factor authentication explained simply, for my parents."},
    {"id": "cloud", "kind": "request", "text": "What is 'the cloud' actually? Where do my photos go?"},
    {"id": "blockchain", "kind": "request", "text": "Blockchain in 30 seconds, no hype."},
    {"id": "qr_codes", "kind": "request", "text": "How does a QR code store information?"},
    {"id": "gpu_vs_cpu", "kind": "request", "text": "GPU vs CPU: why AI needs GPUs."},
    {"id": "deepfakes", "kind": "request", "text": "Myth buster video on deepfakes: can you always spot them?"},
    {"id": "vpn", "kind": "request", "text": "Does a VPN make you anonymous? Funny style please."},
    {"id": "algorithms_feed", "kind": "request", "text": "Storytelling style: how the social media feed algorithm decides what you see."},
    {"id": "ssd_hdd", "kind": "request", "text": "SSD vs hard drive, explain like I'm 10."},
    {"id": "phishing", "kind": "request", "text": "How to spot a phishing email, 30 seconds, how-to style."},
    {"id": "llm_tokens", "kind": "request", "text": "What are tokens in ChatGPT-style models and why do they matter?"},
    {"id": "quantum", "kind": "request", "text": "Mind-blowing facts about quantum computers, 45 seconds."},
    {"id": "wifi", "kind": "request", "text": "How does Wi-Fi send data through the air?"},
    {"id": "api", "kind": "request", "text": "What is an API? Use a simple everyday comparison."},
    {"id": "open_source", "kind": "request", "text": "What does open source mean and why do big companies use it?"},
    {"id": "urdu_ai_jobs", "kind": "request", "text": "Video in Urdu: kya AI hamari jobs le lega? Calm style."},

    # ---- WhatsApp talks with settings mixed in (the old leak)
    {"id": "chat_rag_captions", "kind": "chat", "messages": [
        "I want a video on RAG", "focus on why we need RAG and why a simple LLM is not enough",
        "captions on", "keep it 30 seconds", "FINAL"],
     "expect": {"captions": True, "seconds": 30}},
    {"id": "chat_music_speed", "kind": "chat", "messages": [
        "video about how ChatGPT remembers a conversation (context window)",
        "music at 5 percent and voice speed 1.2x", "main point: it does not really remember, it re-reads the chat each time",
        "FINAL"],
     "expect": {"music_volume": 0.05, "voice_speed": 1.2}},
    {"id": "chat_urdu_no_music", "kind": "chat", "messages": [
        "mujhe cybersecurity pe video chahiye, password ke baare mein", "strong password kaise banaye, 3 tips",
        "music nahi chahiye, aur captions bhi off", "FINAL"],
     "expect": {"music_id": None, "captions": False}},
    {"id": "chat_fact_fix", "kind": "chat", "messages": [
        "make a video on what an operating system does",
        "hook: your phone is running a manager you never see", "also mention that Android is based on the Linux kernel",
        "45 seconds, friendly teacher style, captions on", "FINAL"],
     "expect": {"captions": True, "seconds": 45, "style": "teacher"}},
    {"id": "chat_vague", "kind": "chat", "messages": [
        "something about AI agents", "what do you suggest?", "ok go with the first one", "FINAL"], "expect": {}},
]
