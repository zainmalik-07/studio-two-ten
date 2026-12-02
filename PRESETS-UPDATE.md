# Studio Two Ten v1.4.0 — Training presets

Copy the eight files in the update ZIP into your existing v1.3 repository root. Keep your configured spotify.js, remote-host.js, remote-common.js, pairing-qr.js and QR-LICENSE.txt. This is an incremental update, not a fresh installation. Review git diff before merging.

## Usage
Choose a preset and press LOAD PRESET to apply its round/rest/count settings. On the phone the settings are applied directly to the TV. To create a preset, enter the desired durations and count in session configuration, enter a name, then SAVE NEW. To edit or rename, select and load a preset, modify the fields/name and press UPDATE. DELETE removes the selected preset. RESTORE DEFAULTS replaces the whole library, including custom presets, after confirmation. Reset a running or paused session before changing presets. Zero rounds means unlimited; zero rest is allowed. Maximum 50 presets. Presets are stored on the TV browser, not the phone; they survive reloads but not clearing browser storage. The paired phone receives the library from the TV. The nine starter presets are illustrative, not official competition rules.

## Acceptance checks
1. Load Standard rolling and check 05:00 / 01:00 / unlimited.
2. Save a custom preset, reload TV, verify it survives.
3. Edit, rename, delete and restore defaults (confirm destructive action).
4. Pair phone with QR, verify both see the same list, load a preset from phone, check TV fields and countdown. Save/edit/delete on phone and verify TV updates.
5. Start/pause session: preset controls should lock until reset or completion. Verify buzzer sequence and Spotify still work.
6. Disconnect phone and verify TV timer continues. Reconnect to obtain current library.

Validation: JavaScript syntax and preset storage unit checks passed; live cross-device testing is still required. Based on supplied v1.2 and v1.3 artifacts, not a live checkout.
