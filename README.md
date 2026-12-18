<p align="center">
  <b>🇬🇧 English</b> · <a href="docs/README.fr.md">🇫🇷 Français</a> · <a href="docs/README.es.md">🇪🇸 Español</a> · <a href="docs/README.pt.md">🇧🇷 Português</a> · <a href="docs/README.de.md">🇩🇪 Deutsch</a><br>
  <a href="docs/README.ja.md">🇯🇵 日本語</a> · <a href="docs/README.zh.md">🇨🇳 简体中文</a> · <a href="docs/README.ko.md">🇰🇷 한국어</a> · <a href="docs/README.hi.md">🇮🇳 हिन्दी</a> · <a href="docs/README.ar.md">🇸🇦 العربية</a>
</p>

<h1 align="center">getuser-web</h1>

<p align="center">
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-167e68"></a>
  <a href="src/index.ts"><img alt="ES module" src="https://img.shields.io/badge/Web-ES_module-225588"></a>
  <a href="https://github.com/dreynxt/getuser-cli"><img alt="CLI" src="https://img.shields.io/badge/Getuser-CLI-126f82"></a>
  <a href="https://github.com/dreynxt/getuser-web/issues"><img alt="GitHub Issues" src="https://img.shields.io/badge/GitHub-Issues-25292e?logo=github"></a>
</p>

**A thousand people clicked “Try it.” Did anyone actually restore a backup?**

The [getuser CLI](https://github.com/dreynxt/getuser-cli) helps you find people who need your software. This browser SDK tells Getuser what happened after they arrived. It captures the source of a visit and lets you record the moment your product actually helped.

[Setup](#setup) · [Events](#events) · [Privacy](#privacy) · [Verification](#verification) · [Source](src/index.ts)

## Setup

### With a bundler

Install the npm release with `npm install getuser-web`. Use the project ID and publishable token printed by `getuser instrument`:

```js
import { init, track } from "getuser-web";

init({ id: "prj_example", token: "gu_pub_example" });
document.addEventListener("restore:verified", () => {
  track("action", { name: "restore_verified" });
});
```

### Without a bundler

Use this option **instead of** the npm import, not in addition to it.

1. In your project, run `getuser instrument`. It prints your project ID and publishable `gu_pub_` token. It doesn't edit your app.
2. Replace the placeholders below. Use the module URL from your running Getuser API, or serve your own build. Initialize once per page, after any required consent.
3. Wire the action to your application's success path. In this example, **your app** dispatches `restore:verified` after checking the restored data. The SDK doesn't verify backups.

```html
<script type="module">
  import { init, track } from "https://api.getuser.io/sdk.js";

  init({ id: "prj_example", token: "gu_pub_example" });

  document.addEventListener("restore:verified", () => {
    track("action", { name: "restore_verified" });
  });
</script>
```

Using a different API? Pass `endpoint: "https://your-api.example"` to `init` as well. The endpoint is a base URL, not the full events route.

## Events

| Signal | How it's collected | What it tells you |
| --- | --- | --- |
| `session` | On initialization: user agent, available UTM source, medium, campaign and external referrer host | Where did this visit start? |
| `screen` | Initial path and query string, then navigation changes | How far did someone get? |
| `action` | Interactive clicks, named elements or explicit `track` calls | What did they try or finish? |
| `error` | Browser errors, unhandled rejections or explicit calls | What got in the way? |
| `purchase` | Explicit call only | Did your app report a purchase? |

### Separate intent from success

```html
<button data-gu-action="restore_requested">Run a restore drill</button>
```

That click records intent, even if the restore fails. Record `restore_verified` from the success handler, not from the button. If the requests are there but the completions aren't, reproduce the flow before sending another audience through it.

### API

| Export | Behavior |
| --- | --- |
| `init({ id, token, endpoint?, consent?, debug? })` | Starts capture and batching. The default API is `https://api.getuser.io`. |
| `track(kind, data?)` | Queues `action`, `purchase` or `error` after initialization. |
| `await close()` | Stops the periodic timer and attempts to flush pending events. Doesn't remove browser listeners. |
| `version` | SDK version string. |

## Privacy

`consent: false` is the default. It stores a random ID in `sessionStorage`; `true` uses `localStorage` across visits. **This setting controls persistence, not whether events are sent.** If you need permission to collect events, wait to call `init` until you have it.

Paths, query strings, element IDs, link destinations, error messages and custom payloads can contain sensitive data. Keep credentials and personal details out of these fields. Review [automatic capture](src/capture.ts) before enabling it on sensitive pages. Never use a private CLI token in the browser.

## Verification

<details>
<summary><strong>Terminal example · simulated API</strong></summary>

```console
$ getuser instrument
  ▲ getuser
  Measure what happens after the click.

  Add this snippet once to your web app to connect visits with product usage.

  ╭─ add to your app's entry point ──────────────────────────────────────────╮
  │ import { init } from "https://api.getuser.io/sdk.js";                    │
  │ init({ id: "prj_demo", token: "gu_pub_demo" });                          │
  ╰──────────────────────────────────────────────────────────────────────────╯
  The SDK collects sessions, screens, clicks and errors. Review URLs and error
  messages for sensitive data and obtain any required consent before
  initialization. The key above is publishable; it can only send events.

  ● I can see — events are flowing and I'm learning from real usage.
```

</details>

1. Open the app with `?utm_source=demo&utm_medium=community&utm_campaign=restore`.
2. Perform the action. Inspect the browser Network panel for `POST /v1/events`. Check the response status and the session and action payloads. Delivery is best effort, not a payment ledger.
3. Run `getuser instrument` again to check for recent signals. Use `getuser users` and `getuser insights` for aggregated observations. `getuser report` is for channel metrics.

## Build from source

From a local checkout of this repository:

```sh
npm ci && npm run build
```

Serve `dist/sdk.js` as an ES module, or import the compiled package entry from `dist/index.js`. The browser still needs a reachable ingestion endpoint.

[Distribution as Code](https://github.com/dreynxt/getuser-cli#distribution-as-code) · [MIT license](LICENSE)
