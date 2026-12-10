# SHOW OS TINYFISH · BY MUELLE — runtime foundation

Independent, self-hostable agent runtime for SHOW OS and Academy. No TinyFish dependency, proprietary task credits, or mandatory commercial LLM.

## Implemented in this development branch
- Dependency-free JavaScript task runtime: typed tool registration, deny-by-default permissions, high/critical approval verification, AbortSignal cancellation, task state and audit events.
- SQLite local persistence using Node 22's built-in `node:sqlite`; stores tasks and audit events, not credentials.
- Versioned `showos-agent/v1` contract and audiovisual compatibility catalogue.
- Isolated Playwright-compatible browser worker for public read-only research.
- Authenticated loopback HTTP service: `GET /health`, `POST /v1/read`; exact allowed-origin and allowed-host configuration; each read creates a persistent task/audit record.
- Automated Node tests and repository CI.

## Not implemented yet
Secure remote pairing/device identity, browser service installation as a managed desktop/mobile daemon, end-to-end UI connection, credential vault/OAuth, Android Accessibility actions, iOS companion, production container/network-egress policy, and model/firmware-specific physical-equipment drivers. Protocol family names are not evidence of working device drivers.

## Local checks
```sh
node --test native-agent/core/agent-core.test.mjs
node --test native-agent/storage/sqlite-store.test.mjs
node --test native-agent/browser/browser-worker.test.mjs
node --test native-agent/browser/browser-service.test.mjs
```

## Security baseline
Never expose the local agent port publicly. Bind to loopback, use a unique 32+ character token, exact UI origin allowlist, explicit destination-host allowlist and network egress filtering. Run Chromium in a disposable sandbox with no host filesystem mounts or production secrets. Do not store passwords/API keys in task records or prompts. No arbitrary shell execution or bypass of MFA/CAPTCHA. Sensitive actions require a separately verified human approval.

This branch is development-only; no production deployment has been performed.

## Browser panel pairing (development only)

Start the local browser service on loopback with `SHOWOS_BROWSER_TOKEN`, an explicit `SHOWOS_BROWSER_ALLOWED_HOSTS` list, and exact `SHOWOS_BROWSER_ALLOWED_ORIGINS` entries for the Academy origin. Generate a one-time code on the trusted local machine:

```sh
curl -sS -X POST http://127.0.0.1:8789/v1/pairing/code \
  -H "Authorization: Bearer $SHOWOS_BROWSER_TOKEN"
```

Paste the returned code in Academy → Universal Agent → Browser Lab. The code expires after five minutes and can be consumed once. The browser receives a token limited to `browser:read`, held only in page memory, expiring after 30 days. List and revoke devices using `GET /v1/devices` and `DELETE /v1/devices/<device-id>` with the master token from the local machine. SQLite stores only SHA-256 hashes of pairing codes and device tokens. Do not expose the loopback service through a public reverse proxy.

Pairing is implemented but has not been penetration-tested or validated on deployed domains. Browser Private Network Access behavior and network-level egress filtering remain production gates.
