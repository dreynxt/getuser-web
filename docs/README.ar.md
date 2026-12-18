<p align="center">
  <a href="../README.md">🇬🇧 English</a> · <a href="README.fr.md">🇫🇷 Français</a> · <a href="README.es.md">🇪🇸 Español</a> · <a href="README.pt.md">🇧🇷 Português</a> · <a href="README.de.md">🇩🇪 Deutsch</a><br>
  <a href="README.ja.md">🇯🇵 日本語</a> · <a href="README.zh.md">🇨🇳 简体中文</a> · <a href="README.ko.md">🇰🇷 한국어</a> · <a href="README.hi.md">🇮🇳 हिन्दी</a> · <b>🇸🇦 العربية</b>
</p>

<h1 align="center">getuser-web</h1>

<p align="center">
  <a href="../LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-167e68"></a>
  <a href="../src/index.ts"><img alt="ES module" src="https://img.shields.io/badge/Web-ES_module-225588"></a>
  <a href="https://github.com/dreynxt/getuser-cli"><img alt="CLI" src="https://img.shields.io/badge/Getuser-CLI-126f82"></a>
  <a href="https://github.com/dreynxt/getuser-web/issues"><img alt="GitHub Issues" src="https://img.shields.io/badge/GitHub-Issues-25292e?logo=github"></a>
</p>

**كم شخصًا نجح في استرجاع نسخة احتياطية بعد الضغط على «جرّب»؟**

تسجّل الحزمة مصدر الزيارة وما يحدث داخل التطبيق. تدلّ النقرة على النية، لكن التطبيق وحده يمكنه تأكيد النجاح.

## التثبيت

شغّل `getuser instrument` واستبدل القيمتين واستخدم عنوان واجهتك. استدعِ `init` مرة واحدة. على تطبيقك إطلاق الحدث `restore:verified` بعد التحقق. يسجّل الزر الطلب فقط.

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

يُحفظ المعرّف افتراضيًا في `sessionStorage` ومع `consent: true` يُحفظ في `localStorage`. تُرسل الأحداث في الحالتين. احصل على الأذونات اللازمة قبل `init` ولا تضع بيانات حساسة في الروابط أو الأخطاء أو الأحداث.

## `getuser instrument`

<details>
<summary><strong>أمثلة من الطرفية · محاكاة للواجهة</strong></summary>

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

تحقق من استجابة `POST /v1/events` في المتصفح ثم أعد تشغيل `getuser instrument`. راجع الملاحظات باستخدام `getuser insights`.

[كل الأوامر (EN)](../README.md#api) · [getuser CLI](https://github.com/dreynxt/getuser-cli/blob/main/docs/README.ar.md) · [MIT](../LICENSE)
