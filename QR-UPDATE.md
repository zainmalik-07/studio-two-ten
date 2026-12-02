# v1.3.0 — QR pairing update

Overlay for the working v1.2 project. Copy all files in this package to the existing repository root. Keep your existing spotify.js, timer.js, remote-common.js, remote-phone.js and remote.html. If you changed index.html, styles.css or remote-host.js locally since v1.2, review the diff before replacing.

Enable Remote on the TV, then scan the QR with your phone camera and open the link. The QR disappears on successful pairing and returns when the phone disconnects. Copy/Share Link remains available. Enter TV Mode after pairing. Exit TV Mode to pair again. Disable remote or reload TV to invalidate the old credentials. Only one phone connects at a time. Treat the QR as a private access credential; do not display it to unauthorised people.

QR generation is local with a bundled QR encoder. No extra service, account or hosting cost; the existing PeerJS connection still requires its existing network services.
