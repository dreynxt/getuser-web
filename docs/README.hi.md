<p align="center">
  <a href="../README.md">🇬🇧 English</a> · <a href="README.fr.md">🇫🇷 Français</a> · <a href="README.es.md">🇪🇸 Español</a> · <a href="README.pt.md">🇧🇷 Português</a> · <a href="README.de.md">🇩🇪 Deutsch</a><br>
  <a href="README.ja.md">🇯🇵 日本語</a> · <a href="README.zh.md">🇨🇳 简体中文</a> · <a href="README.ko.md">🇰🇷 한국어</a> · <b>🇮🇳 हिन्दी</b> · <a href="README.ar.md">🇸🇦 العربية</a>
</p>

<h1 align="center">getuser-web</h1>

<p align="center">
  <a href="../LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-167e68"></a>
  <a href="../src/index.ts"><img alt="ES module" src="https://img.shields.io/badge/Web-ES_module-225588"></a>
  <a href="https://github.com/dreynxt/getuser-cli"><img alt="CLI" src="https://img.shields.io/badge/Getuser-CLI-126f82"></a>
  <a href="https://github.com/dreynxt/getuser-web/issues"><img alt="GitHub Issues" src="https://img.shields.io/badge/GitHub-Issues-25292e?logo=github"></a>
</p>

**“आज़माएँ” दबाने वालों में से कितने लोग बैकअप रिस्टोर कर पाए?**

SDK बताता है कि लोग कहाँ से आए और ऐप में क्या किया। क्लिक से इरादा पता चलता है, लेकिन सफलता की पुष्टि ऐप ही कर सकता है।

## इंस्टॉलेशन

`getuser instrument` चलाएँ, दोनों मान बदलें और अपने API का पता इस्तेमाल करें। `init` एक बार चलाएँ। जाँच सफल होने पर आपके ऐप को `restore:verified` भेजना होगा। बटन केवल अनुरोध दर्ज करता है।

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

डिफ़ॉल्ट रूप में ID `sessionStorage` में रहती है। `consent: true` पर `localStorage` इस्तेमाल होता है। दोनों में इवेंट भेजे जाते हैं। `init` से पहले ज़रूरी अनुमति लें। URL, त्रुटियों और इवेंट में संवेदनशील जानकारी न रखें।

## `getuser instrument`

<details>
<summary><strong>टर्मिनल के उदाहरण · सिम्युलेटेड API</strong></summary>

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

ब्राउज़र में `POST /v1/events` का जवाब देखें और फिर `getuser instrument` चलाएँ। निष्कर्ष के लिए `getuser insights` देखें।

[सभी कमांड (EN)](../README.md#api) · [getuser CLI](https://github.com/dreynxt/getuser-cli/blob/main/docs/README.hi.md) · [MIT](../LICENSE)
