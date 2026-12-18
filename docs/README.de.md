<p align="center">
  <a href="../README.md">🇬🇧 English</a> · <a href="README.fr.md">🇫🇷 Français</a> · <a href="README.es.md">🇪🇸 Español</a> · <a href="README.pt.md">🇧🇷 Português</a> · <b>🇩🇪 Deutsch</b><br>
  <a href="README.ja.md">🇯🇵 日本語</a> · <a href="README.zh.md">🇨🇳 简体中文</a> · <a href="README.ko.md">🇰🇷 한국어</a> · <a href="README.hi.md">🇮🇳 हिन्दी</a> · <a href="README.ar.md">🇸🇦 العربية</a>
</p>

<h1 align="center">getuser-web</h1>

<p align="center">
  <a href="../LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-167e68"></a>
  <a href="../src/index.ts"><img alt="ES module" src="https://img.shields.io/badge/Web-ES_module-225588"></a>
  <a href="https://github.com/dreynxt/getuser-cli"><img alt="CLI" src="https://img.shields.io/badge/Getuser-CLI-126f82"></a>
  <a href="https://github.com/dreynxt/getuser-web/issues"><img alt="GitHub Issues" src="https://img.shields.io/badge/GitHub-Issues-25292e?logo=github"></a>
</p>

**Wer hat nach dem Klick auf „Ausprobieren“ tatsächlich ein Backup wiederhergestellt?**

Das SDK erfasst die Herkunft des Besuchs und Aktionen im Produkt. Ein Klick zeigt Interesse. Nur die Anwendung kann den Erfolg bestätigen.

## Installation

Führe `getuser instrument` aus, ersetze beide Platzhalter und nutze die URL deiner API. Rufe `init` einmal auf. Deine Anwendung muss nach erfolgreicher Prüfung `restore:verified` auslösen. Der Button erfasst nur die Anfrage.

```html
<script type="module">
  import { init, track } from "https://api.getuser.io/sdk.js";

  init({ id: "prj_example", token: "gu_pub_example" });

  document.addEventListener("restore:verified", () => {
    track("action", { name: "restore_verified" });
  });
</script>
```

```html
<button data-gu-action="restore_requested">Restore</button>
```

## `consent`

Standardmäßig liegt die ID im `sessionStorage`, mit `consent: true` im `localStorage`. Beide Modi senden Daten. Hole vor `init` nötige Einwilligungen ein und halte sensible Daten aus URLs, Fehlern und Ereignissen heraus.

## `getuser instrument`

<details>
<summary><strong>Terminalbeispiele · simulierte API</strong></summary>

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

Prüfe die Antwort auf `POST /v1/events` im Browser. Führe erneut `getuser instrument` aus und sieh unter `getuser insights` nach.

[Alle Befehle (EN)](../README.md#api) · [getuser CLI](https://github.com/dreynxt/getuser-cli/blob/main/docs/README.de.md) · [MIT](../LICENSE)
