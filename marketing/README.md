# Marketing

Tooling and rules for DJ SetPrep social content. Nothing in this folder posts anything anywhere: every video and caption is reviewed by a person before it goes out.

## Videos

Short vertical videos (1080x1920, H.264, 30fps, 10 to 15 seconds) recorded from the real app.

```bash
npm run build && npx next start -p 3100   # in one terminal
node marketing/video/record.js            # all scenes
node marketing/video/record.js 02         # scenes starting with 02
```

Needs Playwright with Chromium and ffmpeg on the machine. Output goes to `marketing/video/out/final/` (git-ignored).

Every video gets an original background loop (`music.js`: 124 BPM house in A minor, synthesised from code, so no licensing issues), mixed to about -16 LUFS with fades. `VIDEO_MUSIC=off` gives silent videos; `VIDEO_MUSIC=/path/track.wav` uses your own track, only if you hold the rights to it.

Each scene is a file in `marketing/video/scenes/` exporting `{ name, run(page, start) }`. Call `start()` when the first frame should be captured. Helpers in `lib.js`: `caption`, `tap`, `typeSlow`, `scrollToEl`, `smoothScrollTo`, `end` (end card).

## Rules for every video and post

1. Only show features that are built and working in the app today. A landing-page mock-up of an unbuilt feature is not proof it exists.
2. Only use the fictional sample library or invented track names. Never record a real person's library or file paths.
3. Never claim audio analysis, direct Rekordbox sync or anything the app does not do.
4. Say Rekordbox is a trademark of AlphaTheta; we are not affiliated.
5. Videos ship with our own music. To swap in a platform sound instead, use the in-app library (business accounts are limited to commercially licensed sounds). Never add commercial tracks to the file itself.
6. A person reviews and posts. No automatic posting.

## Current scenes

| Scene | Shows | Status |
|---|---|---|
| 01-plan-before-the-booth | Landing page, including the set preview mock-up | OK to post: the set builder and transition ratings are live, and the preview labels come from the same engine |
| 02-library-sorted-for-mixing | Library: key sort, search, energy filter | OK to post |
| 03-key-to-camelot | Add track with live Camelot conversion | OK to post |
