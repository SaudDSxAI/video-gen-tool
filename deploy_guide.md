# Putting the site live on Railway

Simple, step-by-step. Do these in order. You said you already have a Railway account, so we start there.

## 1. Push the code to GitHub

Railway deploys from a GitHub repo. If this project isn't on GitHub yet:

1. Create a new empty repository on GitHub (call it whatever you like, e.g. `video-gen-studio`).
2. In this project folder, run:
   ```
   git add -A
   git commit -m "Initial build"
   git branch -M main
   git remote add origin <your-new-repo-url>
   git push -u origin main
   ```

## 2. Create the Railway project

1. Go to Railway and click "New Project".
2. Choose "Deploy from GitHub repo" and pick the repo you just pushed.
3. Railway will try to set up one service automatically — that's fine, we'll add the second one next and fix the settings on both.

## 3. Add the database

1. In the project, click "New" → "Database" → "Add PostgreSQL".
2. That's it — Railway creates it and gives your other services a `DATABASE_URL` automatically once you link them (next step).

## 4. Set up the backend service

1. Click on the service Railway created (or "New" → "GitHub Repo" → same repo, if you need a second one).
2. Open its Settings tab:
   - **Root Directory**: `backend`
   - Railway will detect the `Dockerfile` automatically.
3. Open its Variables tab and add:
   - `ENV` = `production`
   - `JWT_SECRET` = a long random string (you can generate one at randomkeygen.com or just mash the keyboard for 40+ characters)
   - `OPENAI_API_KEY` = your real OpenAI API key (from platform.openai.com). This is the one key the whole app uses for every image and voice generation — there's nowhere else to set it.
   - `FRONTEND_URL` = leave blank for now, we'll fill it in after step 6
   - Click "Connect" on the Postgres plugin so this service gets `DATABASE_URL` automatically (Railway usually offers this as a one-click "Add Variable Reference").
4. For file storage, add these (see step 5 for where to get them):
   - `S3_ENDPOINT_URL`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL_BASE`
5. Under Settings → Networking, click "Generate Domain" so the backend gets a public URL like `https://your-backend.up.railway.app`.

## 5. Set up file storage (for your images and audio)

Railway's own disk gets wiped every time you deploy, so images and voiceovers need to live somewhere durable. The easiest option is **Cloudflare R2** (has a generous free tier and no surprise egress fees):

1. Go to the Cloudflare dashboard → R2 → Create bucket. Name it something like `video-gen-studio`.
2. Go to "Manage R2 API Tokens" → create a token with read/write access to that bucket. You'll get an Access Key ID and Secret Access Key — copy both.
3. Your endpoint URL will look like `https://<account-id>.r2.cloudflarestorage.com`.
4. In the bucket settings, enable public access (or connect a custom domain) so files can be viewed — this becomes your `S3_PUBLIC_URL_BASE`.
5. Back in Railway, fill in the backend's `S3_*` variables with these values, and `S3_REGION` = `auto`.

(AWS S3 or Backblaze B2 work the same way if you'd rather use one of those instead.)

## 6. Set up the frontend service

1. "New" → "GitHub Repo" → same repo again, for the frontend.
2. Settings tab:
   - **Root Directory**: `frontend`
3. Variables tab:
   - `NEXT_PUBLIC_API_URL` = the backend's public URL from step 4.5 (e.g. `https://your-backend.up.railway.app`)
4. Settings → Networking → "Generate Domain" to get the site's public URL, e.g. `https://your-studio.up.railway.app`.

## 7. Connect the two services

Go back to the **backend** service's Variables and set:
- `FRONTEND_URL` = the frontend's public URL from step 6.4

This lets the backend accept requests from your actual website (this is a security setting called CORS — it just means "only allow my own site to talk to me").

## 8. Deploy

Both services should redeploy automatically whenever you push to GitHub, and once after you save these variables. Watch the "Deployments" tab on each service — when both show "Success", open the frontend's URL.

## 9. First-time setup in the app

1. Open your site, click "Create account", and sign up with your email.
2. Try generating one image and one short voice clip to confirm everything is wired up (this uses the `OPENAI_API_KEY` you set on the backend in step 4).

## 10. Connect YouTube (optional, one time)

1. Go to console.cloud.google.com and create a new project.
2. Search for **YouTube Data API v3** and click **Enable**.
3. Open **OAuth consent screen** (Google Auth Platform): choose "External", fill in the app name and your email, and add yourself as a test user. Then set the publishing status to **In production**. (In "Testing" mode, the connection expires every 7 days.)
4. Open **Credentials** → **Create credentials** → **OAuth client ID** → type **Web application**.
5. Under "Authorized redirect URIs" add: `https://YOUR-BACKEND-URL/youtube/callback` (and `http://localhost:8000/youtube/callback` for local use).
6. Copy the Client ID and Client Secret into the **backend** variables: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `YOUTUBE_REDIRECT_URI` (the same callback URL as above). Optional: `YOUTUBE_AI_DISCLOSURE=true`.
7. In the app open **Settings → Connect YouTube** and sign in with the Google account that owns your channel.

Good to know:
- Until Google audits your app, YouTube forces every upload to be **private**. You can make them public by hand in YouTube Studio, or ask Google for an API audit.
- YouTube allows about 100 uploads per day on the default quota.
- The database needs the new tables: the backend does this by itself on start (`alembic upgrade head`).

## Login problem on Railway (check this)

The backend and frontend are on two different `*.up.railway.app` addresses, which browsers treat as different sites. The login cookie may then be blocked. If you can log in locally but not online, the simplest fix is a custom domain for both (for example `app.yourdomain.com` and `api.yourdomain.com`). Tell me and I will adjust the cookie setting.

## If something doesn't work

- **Backend shows "Application failed to respond"**: check its Deployments → logs. Usually a missing environment variable.
- **Frontend loads but nothing works**: open your browser's dev tools → Network tab, see if requests to the backend are failing (often `NEXT_PUBLIC_API_URL` was wrong when the frontend was built, or `FRONTEND_URL` on the backend doesn't match the frontend's real URL).
- **Images/audio don't save**: double-check the `S3_*` variables on the backend.

Send me the error message from the logs if you get stuck on any step and I'll help you fix it.
