# Studio Two Ten v1.5.0 — Class Session Builder

This is an incremental update to v1.4.0. Copy the eight files in this archive into the existing repository root. Keep all other files, especially your configured spotify.js, remote-host.js, remote-common.js, pairing-qr.js, presets.js and preset-ui.js. Review git diff before merging.

## Usage
- Choose a saved class (the 90-minute Evening BJJ class is provided), then Load Class and Start.
- Or New Draft, enter a class name, Add Phase or import an existing training preset. Edit activity, round/rest durations and count, reorder with arrows, and save. Choose the saved session from the dropdown and load it.
- Each class has 1–20 finite phases, with 1–99 rounds per phase. Rest occurs between rounds only, never after a phase's final round. Add a separate one-round activity named Break if you want an inter-phase break. Estimated total includes all configured work and intra-phase rest.
- Reset returns to the beginning of the loaded class; Standard Timer unloads it. Applying a training preset also returns to standard timer mode. Changes are locked while a class is active or paused.
- The phone remote has the same builder and loads/saves sessions on the TV. Stored templates persist on that browser, not in the cloud. Loaded/running session state does not survive a reload.
- Existing audio signals remain; at a no-rest transition the start signal follows the two-second end signal while the next timer is already counting. Very short intervals may truncate/overlap signals; use normal training lengths for live sessions. Spoken announcements are not implemented in this release.

## Acceptance tests
Test on TV and phone: create/edit/reorder/delete and import presets; reload to confirm persistence; run a two-phase short class with rest; pause/resume and skip; verify completion and reset; return to standard timer; verify QR and Spotify and normal buzzer audio. Refresh both pages after deployment. Automated Node syntax and mocked timer state tests were run, not live browser/WebRTC/audio testing.
