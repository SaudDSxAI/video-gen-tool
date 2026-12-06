# App changes asked by Saud (26 Oct 2026). One at a time. Backups: *.bak_20261026
- [x] 1 LearnDigit videos no longer land in Easy Go: channel now comes from the video's own folder (video.json) -> API field `channel`; ep09 esp32 pair set to LearnDigit. DB rows could not be edited from the Mac VM (disk I/O error), so folder is the truth. Files: services/video_library.py (channel_index), schemas.py (VideoOut.channel), routers/videos.py, frontend videos/page.tsx, types.
- [x] 2 "Open <channel> on YouTube" button on Videos page (POST /manual-post/open-channel); channel ids saved (Easy Go, Saud Ahmad; LearnDigit id still empty).
- [x] 3 Automatic upload only for Easy Go: hidden on video page for other channels + backend guard in pipeline.py /publish.
- [x] 6 Images page: new "Pictures of my videos" view (GET /video-folders/pictures; 38 videos, 493 pictures found). Old history kept as 2nd view.
- [ ] 4 videos/ folder split into Easy Go / Saud Ahmad / LearnDigit  (needs migration script: symlinks studio/public/<alias>, claude_jobs/out links, tools/video.py, video_library.py, docs). NOT started; waiting for Saud's OK on layout.
- [ ] 5 simple names + numbers (newest at the bottom, 01, 02, ...). Same migration as 4.
Needs app restart to see 1,2,3,6 (backend + frontend).
