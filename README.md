# Studio Two Ten — BJJ round timer

A dependency-free static website. No npm, backend or external audio files required.

## Run locally

Open `index.html` in a modern browser, or serve the directory:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000.

## Deploy to GitHub Pages

Create an empty public repository named `studio-two-ten-timer`. From this directory:

```sh
git init -b main
git add .
git commit -m "Initial Studio Two Ten timer"
git remote add origin https://github.com/YOUR-USERNAME/studio-two-ten-timer.git
git push -u origin main
```

In GitHub: Settings → Pages → Build and deployment → Deploy from a branch → main → / (root) → Save.

Open `https://YOUR-USERNAME.github.io/studio-two-ten-timer/` on the gym's TV or an HDMI-connected computer. Select session settings, click Start (required for browser audio permissions), then TV Mode. Space pauses/resumes when focus is not on a control; Escape exits TV mode.

## Features

- Round/rest duration in MM:SS, fixed or unlimited rounds (0).
- Three aggressive start beeps, two-second end buzzer, one short warning beep at each of 3, 2 and 1 seconds remaining in rest.
- Accelerating visual warning in final 10 seconds of rest; static warning if reduced motion is enabled.
- Volume, mute, test buzzer, 10-second rest preview, saved settings.
- Deadline-based countdown, fullscreen and screen wake lock where supported.

## Deployment notes

Use a foreground browser tab. Browser background throttling or device sleep can delay or omit audio cues; expired cues are not replayed. Use at least 5 seconds of rest to avoid overlapping signals. Zero rest schedules the start sound after the end buzzer while the next round timer begins immediately. Test audio at moderate speaker volume before increasing it. Smart TV browsers may not support all APIs; Chrome/Chromium on an HDMI-connected computer is recommended. No official logo supplied; the wordmark is a placeholder. The app has no remote phone control or service worker. A local copy can run without internet.
