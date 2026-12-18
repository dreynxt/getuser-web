<p align="center">
  <a href="../README.md">🇬🇧 English</a> · <a href="README.fr.md">🇫🇷 Français</a> · <a href="README.es.md">🇪🇸 Español</a> · <a href="README.pt.md">🇧🇷 Português</a> · <a href="README.de.md">🇩🇪 Deutsch</a><br>
  <a href="README.ja.md">🇯🇵 日本語</a> · <a href="README.zh.md">🇨🇳 简体中文</a> · <b>🇰🇷 한국어</b> · <a href="README.hi.md">🇮🇳 हिन्दी</a> · <a href="README.ar.md">🇸🇦 العربية</a>
</p>

<h1 align="center">getuser-web</h1>

<p align="center">
  <a href="../LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-167e68"></a>
  <a href="../src/index.ts"><img alt="ES module" src="https://img.shields.io/badge/Web-ES_module-225588"></a>
  <a href="https://github.com/dreynxt/getuser-cli"><img alt="CLI" src="https://img.shields.io/badge/Getuser-CLI-126f82"></a>
  <a href="https://github.com/dreynxt/getuser-web/issues"><img alt="GitHub Issues" src="https://img.shields.io/badge/GitHub-Issues-25292e?logo=github"></a>
</p>

**‘사용해 보기’를 누른 사람 중 실제로 백업을 복구한 사람은 얼마나 될까요?**

SDK는 방문 경로와 앱 내 행동을 기록합니다. 클릭은 의도를 보여주지만 성공 여부는 앱만 알 수 있습니다.

## 설치

`getuser instrument`를 실행해 두 값을 바꾸고 API 주소를 확인하세요. `init`은 한 번만 호출합니다. 복구를 검증한 뒤 앱에서 `restore:verified`를 발생시키세요. 버튼은 요청만 기록합니다.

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

기본적으로 ID를 `sessionStorage`에 저장하고 `consent: true`이면 `localStorage`에 저장합니다. 두 모드 모두 이벤트를 전송합니다. 필요한 동의를 받은 뒤 `init`을 호출하고 URL, 오류, 이벤트에서 민감한 정보를 제외하세요.

## `getuser instrument`

<details>
<summary><strong>터미널 예시 · 모의 API</strong></summary>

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

브라우저에서 `POST /v1/events` 응답을 확인하세요. `getuser instrument`를 다시 실행하고 `getuser insights`로 결과를 확인하세요.

[전체 명령어 (EN)](../README.md#api) · [getuser CLI](https://github.com/dreynxt/getuser-cli/blob/main/docs/README.ko.md) · [MIT](../LICENSE)
