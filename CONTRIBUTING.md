# Contributing to getuser-web

The browser SDK — two lines of instrumentation give Getuser the feedback loop:
anonymous sessions, screens, actions, errors and purchases, plus attribution
from the links Getuser distributes.

## Setup

```bash
npm ci
npm run build   # tsc → dist/ + esbuild → dist/sdk.js
npm test        # node --test on the transport/identity/config layers
```

## Contract rules that PRs must not break

- **Anonymous by default.** The anon id is a random uuid, never tied to a
  person; it persists only with `consent: true` (localStorage vs
  sessionStorage). No fingerprinting, no PII capture.
- **All DOM access is behind `isBrowser`** — the package must keep importing
  cleanly in Node/SSR.
- **The buffer is bounded at 100 events.** A dead network must never grow
  memory; failed flushes requeue within that cap.
- **The token is publishable (`gu_pub_`)** — it identifies the project, it is
  not a secret. Never require a private credential.
- **Event payloads stay minimal** — tags, ids, truncated urls; never user
  content.
- `sideEffects: false` in package.json must keep holding — no top-level
  side effects outside `init()`.

## Commits

[Conventional Commits](https://www.conventionalcommits.org) — release-please
reads them for semver and the changelog:

- `feat:` → minor, `fix:` → patch, `feat!:` / `BREAKING CHANGE:` → major
- `test:`, `chore:`, `refactor:`, `docs:`, `perf:`, `ci:` → no release

Imperative subject ≤72 chars; the body explains **why** — the diff shows what.

## Pull requests

One concern per PR. New behavior needs tests; a fix needs a test that failed
before it. Keep the bundle small — think before adding a dependency.
