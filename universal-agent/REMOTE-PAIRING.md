# Remote pairing protocol — SHOW OS Academy Universal Agent

Status: design contract, not yet enabled in production.

## Independent identity
- Authority: Academy account/session system backed by this repository's D1 database.
- Worker: Academy's own `tutor-showos` Worker only.
- Device credential: random, per-device, revocable secret stored in the OS credential store.
- No credential, database, queue, or device identity is shared with SHOW OS.

## Two connection modes
1. Local: Academy frontend connects to the desktop bridge on 127.0.0.1 with a per-install bearer token.
2. Remote: desktop bridge makes an outbound TLS connection to the Academy relay. No inbound port forwarding and no public listener on the computer.

## Pairing lifecycle
1. Authenticated Academy user requests a short-lived, single-use pairing challenge.
2. Desktop displays the challenge and user approves pairing locally.
3. Worker validates the active Academy D1 session and consumes the challenge atomically.
4. Device receives a unique revocable credential; only its hash is stored server-side.
5. Remote commands are scoped to that Academy user and device, expire quickly, carry a unique command ID and require explicit approval for consequential actions.
6. User/admin revokes a device immediately. Revocation closes its relay session and rejects queued commands.

## Relay contract
- WSS only; authenticated device connection and authenticated Academy session.
- Durable queue/session state (Cloudflare Durable Objects or an equivalent persistent relay).
- Heartbeats, bounded queue, command expiry, cancellation and emergency stop.
- Append-only audit metadata; never log screenshots, typed secrets, passwords or full message contents.
- Never accept shell commands, arbitrary code, unrestricted file access, MFA/CAPTCHA bypass, or silent purchases/publishing/deletion.
- Academy tutoring, grades and student progress remain separate from desktop execution permissions.

## Required infrastructure before enabling
- Dedicated Durable Object namespace and migration for the Academy Worker.
- Secret for signing short-lived pairing challenges.
- D1 schema for device records, pairing challenges, hashed device credentials, revocation and audit metadata.
- Tests for cross-user isolation, replay, expiry, revoked devices, origin checks and reconnects.

## Release gate
Remote mode remains disabled until authentication, durable storage, security tests and a staging deployment pass. Local mode remains available independently.
