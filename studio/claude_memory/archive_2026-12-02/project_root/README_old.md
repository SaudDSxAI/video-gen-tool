# Video Gen Studio

A private platform for AI image generation (OpenAI GPT Image) and multi-part AI voiceovers (OpenAI TTS), organized per client.

## Structure

- `frontend/` -- Next.js website (TypeScript, Tailwind, shadcn-style UI)
- `backend/` -- FastAPI server (talks to OpenAI, stores data in Postgres, files in S3-compatible storage)
- `plan.md` -- the full build plan
- `context.md` -- running summary of where the project stands (Claude keeps this updated)
- `instruction.md` -- how Claude should communicate about this project
- `deploy_guide.md` -- step-by-step guide to putting this live on Railway

## Local development

**Backend** (needs Python 3.11+):
```
cd backend
pip install -r requirements.txt
cp .env.example .env   # then edit .env -- for local dev, DATABASE_URL can stay as the sqlite default
                        # but you must set OPENAI_API_KEY to a real key, or generation calls will fail
alembic upgrade head
uvicorn app.main:app --reload
```
Runs at http://localhost:8000. Health check: http://localhost:8000/health

**Frontend** (needs Node 20+):
```
cd frontend
npm install
npm run dev
```
Runs at http://localhost:3000. Make sure `frontend/.env.local` has `NEXT_PUBLIC_API_URL=http://localhost:8000`.

Sign up for an account in the app, then you're ready to generate -- the OpenAI key comes from `OPENAI_API_KEY` in `backend/.env`, not from anything you paste in the app.

## Deploying

See `deploy_guide.md` for the full Railway walkthrough.
