# AI Engineering - Master Topic List (names only)
Draft v1, 13 Oct 2026. For Saud to add / remove. Level: B = beginner, I = intermediate, A = advanced.
Built from: roadmap pages (letsdatascience, atryx, Medium agentic roadmap), 2026 trend articles, voice-agent / image-generation / VLM explainers, plus standard ML/DL curriculum. Tool and vendor names change fast: verify before scripting any video.

---
## PART 1 - FOUNDATIONS (B)

### M0. Orientation
- What is AI, ML, deep learning, generative AI (differences)
- AI engineer vs ML engineer vs data scientist vs data analyst
- Brief history of AI and AI winters
- Types of AI tasks (classification, regression, generation, ranking, detection...)
- How this course is organised, tools you need, setting up your computer

### M1. Programming and tools
- Python basics: variables, types, operators, strings
- Control flow: if, loops, comprehensions
- Functions, arguments, lambda
- Data structures: list, tuple, set, dictionary
- Files, JSON, CSV, error handling
- Modules, packages, pip, virtual environments, conda, uv
- Object-oriented programming: classes, inheritance
- Type hints, pydantic, dataclasses
- Async Python (asyncio), generators, decorators
- Jupyter / Colab / VS Code
- Terminal / Linux basics, shell commands
- Git and GitHub
- APIs and HTTP: REST, requests, status codes, authentication, rate limits
- Basic SQL, relational databases, joins
- NoSQL basics (MongoDB, Redis)
- Basic data structures and algorithms (arrays, hash maps, trees, graphs, sorting, complexity)
- Clean code, testing with pytest, logging, debugging

### M2. Maths for AI (explained simply)
- Vectors and matrices, dot product
- Linear algebra: matrix multiplication, eigenvalues (idea only)
- Calculus: derivatives, gradient, chain rule
- Probability: distributions, Bayes' theorem, expectation
- Statistics: mean, variance, correlation, hypothesis testing, confidence
- Optimisation: gradient descent idea
- Information theory: entropy, cross-entropy, KL divergence

### M3. Data skills
- NumPy
- pandas
- Data cleaning, missing values, outliers, duplicates
- Data visualisation: Matplotlib, Seaborn, Plotly
- Exploratory data analysis (EDA)
- Feature types: numeric, categorical, text, time
- Encoding, scaling, normalisation
- Feature engineering and feature selection
- Handling imbalanced data
- Train / validation / test split, data leakage
- Data collection, labelling, data quality
- Data formats: CSV, Parquet, JSON, Arrow
- SQL for analysis, data warehouses (idea)
- Web scraping basics (and legal / ethics notes)

---
## PART 2 - CLASSICAL MACHINE LEARNING (B-I)

### M4. ML fundamentals
- Supervised vs unsupervised vs semi-supervised vs self-supervised vs reinforcement
- Bias-variance trade-off, overfitting, underfitting
- Loss functions, cost functions
- Regularisation: L1, L2
- Cross-validation, hyperparameter tuning (grid, random, Bayesian, Optuna)
- ML workflow end to end
- scikit-learn pipelines

### M5. Supervised models
- Linear regression
- Polynomial regression
- Logistic regression
- k-Nearest Neighbours
- Naive Bayes
- Support Vector Machines, kernels
- Decision trees
- Random forests
- Gradient boosting: XGBoost, LightGBM, CatBoost
- Ensembles: bagging, boosting, stacking
- Time-series basics: ARIMA, Prophet, forecasting

### M6. Evaluation metrics
- Accuracy, precision, recall, F1
- Confusion matrix, ROC-AUC, PR curve
- MAE, MSE, RMSE, R-squared
- Calibration
- Model comparison and statistical tests
- Explainability: feature importance, SHAP, LIME
- Fairness, bias, and error analysis

### M7. Unsupervised learning
- Clustering: k-means, hierarchical, DBSCAN, Gaussian mixtures
- Dimensionality reduction: PCA, t-SNE, UMAP
- Anomaly detection, isolation forest
- Association rules
- Recommender systems: collaborative filtering, content-based, matrix factorisation
- Topic modelling (LDA)

### M8. Reinforcement learning basics (I)
- Agent, environment, reward, policy
- Markov decision process
- Q-learning, Deep Q-networks
- Policy gradients, PPO
- Exploration vs exploitation
- RL in games and robotics (idea level)

---
## PART 3 - DEEP LEARNING (I)

### M9. Neural network core
- Perceptron and neuron (and the brain analogy, with its limits)
- Multi-layer perceptron
- Activation functions: sigmoid, tanh, ReLU, GELU, softmax
- Forward pass, loss, backpropagation
- Gradient descent, SGD, mini-batch
- Optimisers: momentum, RMSprop, Adam, AdamW
- Learning-rate schedules, warmup
- Initialisation, vanishing / exploding gradients
- Regularisation: dropout, weight decay, early stopping
- Normalisation: batch norm, layer norm, RMSNorm
- Mixed precision, GPUs, tensors
- Frameworks: PyTorch (main), TensorFlow / Keras, JAX
- Training loop, checkpoints, TensorBoard, Weights & Biases

### M10. Computer vision
- Images as pixels, colour channels
- Convolutional neural networks (CNN)
- Pooling, stride, padding, receptive field
- Classic architectures: LeNet, AlexNet, VGG, ResNet, EfficientNet
- Transfer learning, fine-tuning pretrained models
- Data augmentation
- Object detection: R-CNN family, YOLO, DETR
- Segmentation: U-Net, Mask R-CNN, Segment Anything
- Pose estimation, face recognition, OCR
- Vision Transformer (ViT)
- Self-supervised vision: DINO, contrastive learning
- Depth, 3D vision, NeRF, Gaussian splatting (idea)
- OpenCV basics

### M11. Sequences and classic NLP
- Text preprocessing: tokenisation, stemming, stop words
- Bag of words, TF-IDF
- Word embeddings: Word2Vec, GloVe, FastText
- n-grams and language models (old)
- Text classification, sentiment, named-entity recognition
- RNN, LSTM, GRU
- Seq2seq and the attention idea
- Machine translation
- Speech basics: spectrograms, MFCC, ASR (idea)

### M12. Transformers (core of modern AI)
- Attention: queries, keys, values
- Self-attention and multi-head attention
- Positional encoding: sinusoidal, RoPE, ALiBi
- Encoder, decoder, encoder-decoder
- BERT and encoder models
- GPT and decoder-only models
- T5 and seq2seq
- Tokenisation: BPE, WordPiece, SentencePiece, tokenizer quirks
- Embeddings (token, sentence, multimodal)
- Residual connections, layer norm, feed-forward blocks
- Build a tiny GPT from scratch (A)
- Hugging Face ecosystem: transformers, datasets, tokenizers, peft, trl, accelerate

### M13. Generative models before LLMs (I-A)
- Autoencoders, variational autoencoders (VAE)
- GANs: generator vs discriminator, mode collapse
- Normalising flows (idea)
- Energy-based models (idea)

---
## PART 4 - LARGE LANGUAGE MODELS (I-A)

### M14. How LLMs are built
- Pretraining: data sources, filtering, deduplication, scaling laws
- Next-token prediction
- Model sizes, parameters, compute, FLOPs
- Training infrastructure: GPUs, TPUs, distributed training (data / tensor / pipeline parallel), ZeRO, FSDP
- Mixture of Experts (MoE)
- Long context: context windows, sliding window, sparse attention
- Efficient attention: FlashAttention, multi-query / grouped-query attention
- State-space models and alternatives: Mamba, RWKV, hybrid
- Post-training: SFT (supervised fine-tuning)
- Alignment: RLHF, RLAIF, DPO, KTO, ORPO
- Reasoning training: reinforcement learning with verifiable rewards, GRPO
- Constitutional / safety training (idea)
- Synthetic data and distillation
- Model families overview: GPT, Claude, Gemini, Llama, Mistral, Qwen, DeepSeek, Gemma, Phi (verify the current list at recording time)
- Open vs closed models, open weights, licences
- Benchmarks and leaderboards (and their limits)

### M15. Using LLMs
- Model APIs: OpenAI, Anthropic, Google Gemini, others
- Chat messages: system, user, assistant roles
- Sampling: temperature, top-p, top-k, max tokens, stop sequences
- Tokens and cost, pricing, context budgeting
- Streaming responses
- Prompt engineering basics: clarity, examples, format
- Few-shot, zero-shot, chain-of-thought
- Structured output: JSON mode, schemas, pydantic, constrained decoding
- Function calling / tool calling
- Prompt caching, batching
- Reasoning models and "thinking" budgets
- Prompt templates and versioning
- Prompt injection (basics)
- Context engineering (what goes into the context window)

### M16. Local and open models
- Running models locally: Ollama, llama.cpp, LM Studio, vLLM
- Quantisation: GGUF, GPTQ, AWQ, int8 / int4
- Small language models and on-device AI
- Hugging Face Hub, model cards
- Inference servers: vLLM, TGI, TensorRT-LLM, SGLang
- Serving: batching, KV cache, speculative decoding
- Hardware choices: consumer GPU, cloud GPU, Apple silicon, NPU

### M17. Fine-tuning and customisation
- When to fine-tune vs prompt vs RAG
- Full fine-tuning vs parameter-efficient: LoRA, QLoRA, adapters
- Instruction tuning datasets, data formatting
- Preference tuning (DPO) and reward models
- Reinforcement fine-tuning (RFT)
- Fine-tuning tools: Hugging Face TRL, Unsloth, Axolotl, provider fine-tuning APIs
- Evaluating a fine-tuned model
- Merging models, distillation
- Domain adaptation (medical, legal, finance, code)

---
## PART 5 - GENERATIVE AI BEYOND TEXT (I-A)

### M18. Image generation
- History: GANs to diffusion
- Diffusion models: noise, denoising, schedulers
- Latent diffusion, VAE latent space
- Text conditioning: CLIP / T5 text encoders
- Classifier-free guidance, prompts and negative prompts
- Diffusion Transformers (DiT), flow matching
- Autoregressive image generation (tokens, VQ-VAE / visual tokenizers)
- Hybrid approaches (autoregressive + diffusion)
- How LLM-style models generate images (native multimodal generation)
- Model families: Stable Diffusion, FLUX, Midjourney, DALL-E, GPT Image, Imagen, Ideogram (verify current list)
- Control and editing: ControlNet, IP-Adapter, inpainting, outpainting, image-to-image, upscaling
- Customising: LoRA for images, DreamBooth, textual inversion
- Image quality, text in images, common failures (hands, text, counting)
- ComfyUI and node workflows
- Watermarks, C2PA content credentials, copyright and ethics

### M19. Vision-language models (VLMs / multimodal LLMs)
- Vision encoder (ViT), projector / connector, language model
- CLIP and SigLIP (contrastive image-text)
- How a VLM "sees": image patches become tokens
- Resolution handling, tiling, token cost of images
- Document understanding, charts, screenshots, OCR
- Visual question answering, captioning, grounding / pointing
- Video understanding: frame sampling, long video
- Examples: GPT, Gemini, Claude vision, Qwen-VL, InternVL, LLaVA, Llama Vision (verify current list)
- Limits: counting, small text, spatial reasoning, hallucination
- Multimodal embeddings and multimodal RAG
- Computer-use / screen-reading agents

### M20. Video generation
- Text-to-video, image-to-video
- Video diffusion and transformers (idea level)
- Temporal consistency, motion, physics errors
- Model families: Sora, Veo, Runway, Kling, Luma, Pika, Seedance and others (verify current list)
- Lip-sync, avatars, digital humans
- Editing and extending video
- Costs, limits, and misuse (deepfakes)

### M21. Audio, speech and music AI
- Speech-to-text (ASR): Whisper, streaming ASR, diarisation
- Text-to-speech (TTS): neural voices, expressive voices, instruction-steerable voices
- Voice cloning, and consent / misuse
- Speech-to-speech models
- Audio codecs and tokens
- Music and sound generation
- Audio understanding (sound events, emotion)
- Vendors: OpenAI, ElevenLabs, Cartesia, Deepgram, AssemblyAI, Google, Azure and others (verify current list)

### M22. Voice agents
- Pipeline (cascaded): speech-to-text, LLM, text-to-speech
- Native speech-to-speech (realtime) models
- Latency budgets (the ~800 ms rule of thumb) and streaming
- Turn detection, voice activity detection, interruption / barge-in
- Telephony: SIP, Twilio / Telnyx, phone-call agents
- Realtime protocols: WebRTC, WebSocket
- Frameworks: Pipecat, LiveKit, Vapi, Retell, ElevenLabs Agents, OpenAI Realtime (verify current list)
- Tools and memory in voice agents
- Evaluating voice agents, call quality, cost per minute
- Safety, consent, call recording laws

### M23. 3D, world models and other generation (A)
- 3D generation from text / image
- Text-to-3D, mesh and Gaussian splat generation
- World models and simulation (idea)
- Code generation and AI for science (idea)
- Embodied AI and robot foundation models (VLA models)

---
## PART 6 - BUILDING AI APPLICATIONS (I-A)

### M24. Embeddings, vector search and RAG
- What embeddings are, similarity (cosine, dot, L2)
- Embedding models and choosing one
- Chunking strategies (fixed, semantic, recursive, structure-aware)
- Vector databases: FAISS, Chroma, Qdrant, Pinecone, Weaviate, pgvector, Milvus
- Indexes: HNSW, IVF, product quantisation
- Keyword search (BM25) and hybrid search
- Reranking (cross-encoders)
- Query rewriting, HyDE, multi-query
- RAG pipeline end to end, citations
- Document parsing: PDFs, tables, images, OCR
- Metadata filters, access control
- Advanced RAG: GraphRAG, agentic RAG, multimodal RAG, late interaction (ColBERT)
- Knowledge graphs and graph databases (Neo4j)
- RAG evaluation (recall@k, faithfulness, RAGAS)
- When RAG is the wrong tool; long-context vs RAG

### M25. AI agents
- What an agent is (loop: plan, act, observe)
- Tool use / function calling in agents
- ReAct, plan-and-execute, reflection
- Memory: short-term, long-term, vector memory, episodic
- Planning and task decomposition
- Frameworks: LangGraph, LangChain, LlamaIndex, CrewAI, AutoGen, PydanticAI, OpenAI Agents SDK, Google ADK, Claude Agent SDK, smolagents (verify current list)
- Model Context Protocol (MCP): servers, clients, tools, resources
- Agent-to-agent protocols (A2A) and agent interoperability
- Multi-agent systems and orchestration patterns
- Human-in-the-loop and approvals
- Code-executing agents and sandboxes (E2B, Modal, Docker)
- Browser agents and computer-use agents
- Coding agents (Claude Code, Codex, Cursor, Copilot, and similar)
- Workflow tools: n8n, Zapier, Make
- Agent failure modes: loops, drift, long-horizon breakdown, runaway cost
- Agent UX and generative UI
- Skills, agent files and context management

### M26. Evaluation (evals)
- Why evals matter (more time on evals than on pipelines)
- Offline evals, golden datasets, test sets
- Deterministic checks and assertions
- LLM-as-a-judge, judge bias, judge calibration against human labels
- Metrics: faithfulness, relevance, correctness, safety
- Benchmarks vs product evals
- Evaluating RAG, agents, voice, image and multimodal outputs
- A/B tests, human review, annotation tools
- Regression testing for prompts
- Tools: RAGAS, DeepEval, Promptfoo, Braintrust, LangSmith, Langfuse, Arize Phoenix, W&B Weave
- Online monitoring and feedback loops

### M27. Safety, security and responsible AI
- Hallucinations and how to reduce them
- Prompt injection and indirect injection
- Jailbreaks and red teaming
- Data leakage, PII, privacy
- Insecure AI-generated code, hallucinated packages (slopsquatting)
- Guardrails and content filters
- Agent permissions and least privilege
- Bias and fairness
- Copyright, licensing, deepfakes, watermarking
- AI regulation overview: EU AI Act, US rules, others (verify current status)
- Model cards, documentation, responsible release
- AI alignment and safety research (idea level)

---
## PART 7 - PRODUCTION AI ENGINEERING (I-A)

### M28. Backend and app building
- FastAPI, Flask, Django (choose one main)
- Async APIs, streaming responses, WebSockets, Server-Sent Events
- Frontend basics: React / Next.js, Vercel AI SDK
- Databases for apps: PostgreSQL, Redis, vector stores
- Authentication and authorisation
- Queues and background jobs: Celery, Redis queues
- File storage (S3-style), caching
- Rate limits, retries, timeouts, fallbacks between models
- Gradio, Streamlit for quick demos
- Building AI products with AI coding tools ("vibe coding") and reviewing the result

### M29. MLOps and LLMOps
- Experiment tracking: MLflow, Weights & Biases
- Data and model versioning: DVC, model registry
- Docker and containers
- CI/CD for AI projects, GitHub Actions
- Prompt and model versioning
- Observability: tracing, logs, metrics (Langfuse, LangSmith, Helicone, OpenTelemetry)
- Monitoring drift and quality
- Feature stores (idea)
- Orchestration: Airflow, Prefect (idea)
- Cost tracking and budgets

### M30. Cloud and deployment
- Cloud basics: compute, storage, networking
- AWS, Azure, Google Cloud overview for AI
- Managed AI services: Bedrock, Azure AI Foundry / Azure OpenAI, Vertex AI, SageMaker
- GPU clouds and serverless GPU: Modal, Replicate, RunPod, Hugging Face Inference Endpoints
- Kubernetes (idea level)
- Serverless functions
- Edge and on-device deployment
- Scaling, load balancing, autoscaling
- Cost optimisation: caching, smaller models, routing, batching
- Latency optimisation
- Reliability, SLAs, incident handling
- Security in the cloud, secrets, IAM
- Data residency and compliance

### M31. System design for AI
- Designing a RAG product
- Designing an agent platform
- Designing a chatbot at scale
- Designing an evaluation pipeline
- Model routing and gateways
- Multi-tenant AI apps
- Build vs buy, vendor lock-in
- Trade-offs: quality, cost, latency, safety

---
## PART 8 - SPECIAL TOPICS AND TRENDS (A)
- Reasoning models and test-time compute
- Small specialised models vs frontier models
- Large context windows and their limits
- Memory and personalisation
- Generative UI
- Generative engine optimisation (GEO)
- Robotics foundation models and vision-language-action models
- AI for coding: assistants, agents, and their limits
- AI for science, healthcare, finance, education
- Synthetic data
- On-device and edge AI, TinyML
- AI hardware: GPUs, TPUs, NPUs, chips, memory bandwidth
- Energy and cost of AI
- Open-source ecosystem and licences
- Jobs, skills and the future of AI engineering
- Where AI fails today (limits series)

---
## PART 9 - PROJECTS AND CAREER (all levels)
- Project 1: Predict something with classical ML (tabular)
- Project 2: Image classifier with transfer learning
- Project 3: Chatbot with an LLM API and structured output
- Project 4: Document Q&A with RAG
- Project 5: Agent with tools and MCP
- Project 6: Voice agent
- Project 7: Image generation / editing workflow
- Project 8: Fine-tune a small model with LoRA
- Project 9: Evaluate and monitor an AI app
- Project 10: Deploy to the cloud with CI/CD
- Capstone: a full product with a live URL
- Portfolio, GitHub, and write-ups
- Resume and LinkedIn for AI engineers
- AI engineer interview preparation: LLM, RAG, agents, evals, system design, behavioural
- Open-source contribution, research-paper reading, staying current

---
## Notes for the next step
- Topic count is large (~30 modules). We should choose what is core, what is optional, and what is "later".
- "Names" of vendors/models go out of date; teach the idea, and put current names in short update videos.
- Suggested labels once Saud decides: CORE / OPTIONAL / LATER, and which topics also get Shorts.

---
## ADDITIONS (13 Oct 2026, from Saud's review list). Placement shown in brackets.

### High value
- Text-to-SQL and data agents: chat with your database, BI copilots [Part 6, after RAG]
- Multilingual and low-resource NLP: Urdu, Arabic, Hindi; tokenizer problems; evaluating non-English models [Part 4]
- AI-assisted coding workflow: spec-driven development, agent instruction files, reviewing and testing AI code [Part 7, after M28]
- Time-series and tabular foundation models: Chronos, TimesFM, TabPFN [Part 2, after M5]
- AI product and business: AI product design and UX, unit economics and pricing, freelancing / selling AI services (automation agencies) [Part 9]
- Practical AI literacy for non-engineers: using ChatGPT, Claude, Gemini well; deep research; NotebookLM; AI search [Part 0, on-ramp for general audience]

### Medium
- Interpretability: how researchers look inside models [Part 8]
- New architectures: diffusion language models, multi-token prediction, continual learning [Part 8]
- GPU and kernel programming: CUDA, Triton, how GPUs work [Part 8]
- Experimentation and causal inference: A/B testing, Bayesian methods, causal ML [Part 2]
- Graph ML: GNNs, graph embeddings [Part 3]
- Data engineering for AI: Spark, dbt, streaming (Kafka), ETL, data lakes [Part 7]
- Privacy tech: federated learning, differential privacy, on-premise / sovereign AI [Part 6, with safety]
- AI governance frameworks: NIST AI RMF, ISO 42001 [Part 6, with safety]

### Smaller
- Agent payments and commerce protocols: agentic commerce, wallet / payment standards [Part 8]
- AI search and classic information retrieval theory (beyond GEO) [Part 6, with RAG]
- Creative AI production workflows: image + video + voice + music in one pipeline [Part 5]
- Kaggle and competitions; TypeScript / JavaScript for AI apps [Part 1 and Part 7]
- Computer science basics: networking, operating systems, concurrency [Part 1]

Note: vendor/model names above (Chronos, TimesFM, TabPFN, NIST AI RMF, ISO 42001) should be re-checked when we script those videos.
