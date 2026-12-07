# Studio Two Ten — BJJ round timer

A static website. No npm, self-hosted backend or external audio files required. Optional remote uses PeerJS.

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

Use a foreground browser tab. Browser background throttling or device sleep can delay or omit audio cues; expired cues are not replayed. Use at least 5 seconds of rest to avoid overlapping signals. Zero rest schedules the start sound after the end buzzer while the next round timer begins immediately. Test audio at moderate speaker volume before increasing it. Smart TV browsers may not support all APIs; Chrome/Chromium on an HDMI-connected computer is recommended. No official logo supplied; the wordmark is a placeholder. The app has no service worker. A local copy can run without internet.

## Spotify Now Playing (v1.1)

Optional read-only integration. The timer works without Spotify. No backend or client secret is needed.

1. Register an app at https://developer.spotify.com/dashboard (subject to Spotify developer eligibility and access limits). Enable Web API and register the exact redirect URI `https://zainmalik-07.github.io/studio-two-ten/`.
2. Replace `YOUR_SPOTIFY_CLIENT_ID` in `spotify.js` with the app's Client ID. Never commit a Client Secret. If hosting elsewhere, update the redirect URI in both places. For local OAuth testing, register an appropriate loopback redirect and use its exact URL in the module.
3. Copy the project files into your existing repository and commit/push to main. GitHub Pages redeploys automatically when configured for main.
4. Open the deployed site, select Connect Spotify, and authorise the account before starting a training session (login reloads the page). Play music on that same account on another device.
5. Track information updates roughly every five seconds, with interpolated progress. Disconnect clears locally saved tokens; revoke app access in Spotify account settings if required. Tokens are stored in this browser's local storage, so use a trusted device and disconnect on shared devices.

Spotify is optional; failures hide the now-playing display and retry independently. Spotify API availability, eligibility and branding requirements apply. The text attribution is provisional; use Spotify's approved brand assets for final distribution. Playback licensing is separate from metadata display. This integration does not play or control music.

Production URL: https://zainmalik-07.github.io/studio-two-ten/

## Mobile remote (v1.2)

This release is an overlay for v1.1: keep your existing `spotify.js` with the configured Client ID. Copy all eight files in this package into the root of your existing repository. No new Spotify configuration is required.

1. Open the TV timer in Chrome/Chromium. Click ENABLE REMOTE on the TV (also unlocks TV audio).
2. Copy the private pairing link or use Share Link when supported. Send it to the instructor’s phone and open it there.
3. On the phone use Start/Pause, Skip, Reset, Apply Settings (when idle), Apply Audio or Test Buzzer. The TV plays the sound; phone shows the synchronized countdown.
4. Enter TV Mode locally on the TV. Keep the TV page open and awake. Disable remote when finished or reload the TV to invalidate the old link. Only one phone can connect at a time. Reconnect on the phone after a network interruption; a TV reload requires a new link.

The optional remote uses PeerJS 1.5.5 from jsDelivr and its free public signalling service to establish a WebRTC encrypted data channel. No Firebase or paid server is required. Use trusted devices, keep the high-entropy pairing link private (anyone with it can control the timer if no phone is connected), and preferably use the same Wi-Fi. Internet access is needed to pair; restrictive Wi-Fi/NAT may require a separate TURN relay or alternate network. Third-party service uptime is not guaranteed. The timer and Spotify do not depend on remote connectivity. The remote does not send Spotify credentials or control Spotify. Browser autoplay restrictions require a local interaction on the TV to enable sound. Fullscreen must be enabled on the TV itself.

Test before training: pair, start, pause, resume, skip to rest, verify 10-second visual and 3-second sound warnings, verify end buzzer, disconnect phone while timer runs, reconnect, reset, apply settings, and disable pairing.

## v1.5.0 — Class Session Builder

Introduces structured, multi-phase class planning on the main timer and instructor's mobile remote. Build an entire BJJ class once and run it automatically from warm-up to cool-down.

### New Features

- Create, update and delete up to 30 saved class templates, stored locally in the main display's browser.
- Configure 1–20 ordered training phases per class, each with a named activity, round and rest durations, and 1–99 rounds.
- Add, remove and reorder phases, or import existing training presets as phases. Unlimited presets import as one round; counts above 99 are capped at 99 and can be adjusted.
- Live estimated class duration, including work intervals and rest between rounds within each phase.
- Automatic progression between phases and completion after the final phase.
- Main display shows the class name, current phase, phase progress and next activity when available; the mobile remote shows the current class and phase.
- Full class builder on the paired mobile remote, with the main display as the source of truth.
- Includes a 90-minute Evening BJJ class template.

### Usage

1. Under Class Session Builder, select Evening BJJ class or another saved session, click LOAD CLASS and then START.
2. To create a class, click NEW DRAFT, enter a class name and add phases manually or use ADD PRESET AS PHASE.
3. Edit activity names, round/rest times and round counts. Use the arrows to reorder phases and review the estimated duration.
4. Click SAVE NEW, select the saved class and click LOAD CLASS. Use UPDATE or DELETE to manage existing templates.
5. Use Start/Pause, Skip and Reset as usual. Reset returns to the first phase of the loaded class. Select STANDARD TIMER or load a training preset to return to normal round-timer mode.

Rest is applied between rounds only, not after the final round of a phase. For a break between phases, add a separate one-round activity named Break with the desired duration. Class and preset configuration changes are locked during active or paused sessions; reset before making changes.

### Compatibility and limitations

- Retains the standard timer, training presets, QR pairing, mobile remote, Spotify Now Playing and existing audio cues.
- No additional backend or hosting dependencies. Saved templates persist in the TV browser's local storage, not in the cloud; the loaded class and running timer state do not survive a reload.
- At transitions without rest, the next timer begins immediately and the start signal follows the two-second end buzzer. Very short intervals may truncate or overlap signals. Spoken announcements are not included in this release.
- Refresh both the TV and phone pages after deploying the update.

### Validation

The release notes record automated Node syntax checks and mocked timer state tests. Live browser, WebRTC and audio testing were not verified by those checks. Before using in class, test saving, editing, reordering, deleting and importing phases on both devices; persistence after reload; a short multi-phase class with rest; pause/resume, skip, completion and reset; return to standard mode; QR pairing, Spotify and audio cues.

See [SESSION-UPDATE.md](SESSION-UPDATE.md) for the original update and acceptance-test notes.

---

## v1.4.0 — Training Presets

Introduces a configurable training preset system, allowing instructors to quickly switch between different training formats without manually adjusting timer settings before each session.

### New Features

- Nine built-in training presets covering BJJ, MMA, boxing and fitness intervals.
- Create, edit, rename and delete custom training presets.
- Save up to 50 personalised training configurations.
- One-touch preset loading with automatic timer configuration.
- Full mobile remote integration for preset management.
- Real-time preset synchronisation between the main display and mobile remote.
- Persistent local storage, retaining saved presets across browser sessions.
- Option to restore default training presets.

### Improvements

- Improved session configuration interface.
- Configuration protection during active and paused training sessions.
- Centralised preset management, with the main display acting as the source of truth.

### Compatibility

- Retains existing Spotify integration, QR code pairing, mobile remote functionality and competition audio.
- No additional backend infrastructure or hosting dependencies required.

---

## v1.3.0 — QR Code Pairing

Introduces QR code pairing for mobile remote control, simplifying the connection process between the main timer display and an instructor's mobile device.

### New Features

- Automatically generated, session-specific QR codes.
- Instant mobile remote pairing using a smartphone camera.
- Automatic QR code visibility based on remote connection status.
- Existing pairing link retained as an alternative connection method.
- Automatic QR code reappearance following remote disconnection.

### Improvements

- Streamlined mobile remote onboarding experience.
- Reduced manual interaction required to establish a remote connection.
- Client-side QR code generation without external QR generation services.
- Existing private pairing credentials and encrypted WebRTC communication retained.
- Pairing credentials invalidated when remote access is disabled.

### Compatibility

- Retains all existing timer, Spotify and mobile remote functionality.
- No additional infrastructure or hosting costs.


