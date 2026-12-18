<p align="center">
  <a href="../README.md">🇬🇧 English</a> · <b>🇫🇷 Français</b> · <a href="README.es.md">🇪🇸 Español</a> · <a href="README.pt.md">🇧🇷 Português</a> · <a href="README.de.md">🇩🇪 Deutsch</a><br>
  <a href="README.ja.md">🇯🇵 日本語</a> · <a href="README.zh.md">🇨🇳 简体中文</a> · <a href="README.ko.md">🇰🇷 한국어</a> · <a href="README.hi.md">🇮🇳 हिन्दी</a> · <a href="README.ar.md">🇸🇦 العربية</a>
</p>

<h1 align="center">getuser-web</h1>

<p align="center">
  <a href="../LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-167e68"></a>
  <a href="../src/index.ts"><img alt="ES module" src="https://img.shields.io/badge/Web-ES_module-225588"></a>
  <a href="https://github.com/dreynxt/getuser-cli"><img alt="CLI" src="https://img.shields.io/badge/Getuser-CLI-126f82"></a>
  <a href="https://github.com/dreynxt/getuser-web/issues"><img alt="GitHub Issues" src="https://img.shields.io/badge/GitHub-Issues-25292e?logo=github"></a>
</p>

**Combien de personnes ont réussi à restaurer leur sauvegarde, pas seulement cliqué sur « Essayer » ?**

Le SDK relie la provenance d’une visite aux actions dans ton application. Un clic indique une intention ; seule l’application sait si la restauration a réussi.

## Installation

Lance `getuser instrument`, remplace les deux identifiants et utilise l’URL de ton API. Appelle `init` une seule fois. C’est à ton application d’émettre `restore:verified` après vérification. Le bouton seul enregistre la demande.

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

Par défaut, l’identifiant reste dans `sessionStorage`. `consent: true` utilise `localStorage`. Les deux modes envoient des événements. Attends les autorisations nécessaires avant `init` et évite toute donnée sensible dans les URL, erreurs et événements.

## `getuser instrument`

<details>
<summary><strong>Exemples de terminal · API simulée</strong></summary>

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

Vérifie la réponse de `POST /v1/events` dans le navigateur, puis relance `getuser instrument`. Consulte `getuser insights` pour les observations.

[Toutes les commandes (EN)](../README.md#api) · [getuser CLI](https://github.com/dreynxt/getuser-cli/blob/main/docs/README.fr.md) · [MIT](../LICENSE)
