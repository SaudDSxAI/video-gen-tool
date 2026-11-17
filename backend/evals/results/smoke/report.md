# Writing quality report: smoke

Overall average: **4.06** / 5 over 2 cases
By score: {'hook': 2.5, 'clarity': 3.5, 'accuracy': 5.0, 'focus': 5.0, 'flow': 4.5, 'ending': 4.0, 'owner': 4.5, 'density': 3.5}
Code issues: 3

| case | avg | code+settings issues |
|---|---|---|
| chat_rag_captions | 3.88 | 1 |
| rag | 4.25 | 2 |

## rag  (avg 4.25, 30s, style teacher, spend $0.0922)
Topic: What RAG (retrieval-augmented generation) is and why a plain LLM is not enough
Scores: {'hook': 3, 'clarity': 3, 'accuracy': 5, 'focus': 5, 'flow': 5, 'ending': 4, 'owner': 5, 'density': 4}

**Final script:**

Why might a plain model miss facts you need? Its prompt and learned patterns may lack specific, current, or private information. Retrieval-augmented generation, or RAG, gives a language model relevant outside information to use when answering. Retrieval finds relevant material in an external collection. Augmented means adding it to the model's prompt as context, not retraining it. Generation means the model writes an answer using the question and that context. For example, RAG could retrieve company policy before answering an employee's question about it. RAG can ground an answer in relevant information, but it cannot guarantee that answer is correct.

- jargon: prompt | context | ground an answer
- problems: "Why might a plain model miss facts you need?" -> The question is abstract, and 'model' is unclear before the viewer knows this is about AI. | "Its prompt and learned patterns may lack specific, current, or private information." -> 'Learned patterns' is hard to grasp on first hearing. | "RAG can ground an answer in relevant information" -> 'Ground' obscures the takeaway. | "Why might a plain model miss facts you need?" through "correct." -> At about 100 words, the script will likely exceed 30 seconds at a comfortable speaking pace.
- code checks: ['Length: 100 words, target about 75 (30s)', 'Uneven parts: words per part [21, 15, 8, 26, 14, 16]']
- settings: ok
- better hook: An AI can sound certain even when it lacks the facts.
- verdict: Accurate and well structured, but it needs plainer language and a tighter cut for 30 seconds.

## chat_rag_captions  (avg 3.88, 30s, style simple, spend $0.093)
Topic: RAG
Scores: {'hook': 2, 'clarity': 4, 'accuracy': 5, 'focus': 5, 'flow': 4, 'ending': 4, 'owner': 4, 'density': 3}

**Final script:**

RAG means retrieval-augmented generation. It helps a language model answer using information from outside its training. Imagine asking about a new school rule. The model may not know it. A language model uses patterns learned during training and information in your question. A new rule may not be in either. RAG searches documents for information related to your question. It gives what it finds to the model as context, or useful background. The model uses that context to compose an answer, like checking a reference book before responding. That can help when the model lacks needed information. Accuracy still depends on the sources, what the search finds, and how the model uses it.

- filler: That can help when the model lacks needed information.
- problems: "RAG means retrieval-augmented generation." -> A definition-first opening gives viewers little reason to keep watching. | "That can help when the model lacks needed information." -> Repeats the point already made by the school-rule example. | "Accuracy still depends on the sources, what the search finds, and how the model uses it." -> An important caveat, but a dense final line to absorb on one hearing. | The 113-word script likely needs an unusually fast read to fit 30 seconds clearly.
- missing: A comfortably speakable 30-second runtime.
- code checks: ['Length: 113 words, target about 75 (30s)']
- settings: ok
- better hook: What if you ask AI about a school rule it’s never seen?
- verdict: The explanation is accurate and on-topic, but it needs a stronger opening and a tighter read for 30 seconds.

Chat: I want a video on RAG -> ops [{'op': 'set', 'key': 'topic', 'value': 'RAG'}] || focus on why we need RAG and why a simple LLM is not enough -> ops [{'op': 'set', 'key': 'points', 'value': 'Why we need RAG and why a simple LLM is not enough'}] || captions on -> ops [{'op': 'set', 'key': 'captions', 'value': 'on'}] || keep it 30 seconds -> ops [{'op': 'set', 'key': 'length', 'value': '30 seconds'}]
