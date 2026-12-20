import assert from "node:assert/strict";
import { launchExtension } from "./helpers/extension.mjs";
import { routeLanguageTool } from "./helpers/languagetool.mjs";

const headerRow =
  `<tr><td><p style="text-align:center"><strong>в течении</strong></p></td>` +
  `<td><strong>Материалы</strong></td></tr>`;
const dataRow =
  `<tr><td>Чистый текст для контроля</td><td>Обычный текст для контроля</td></tr>`;

const entryHtml = `<!doctype html><html lang="ru"><head><title>Test</title></head>
<body><main class="genshin-entry-page">
  <h1>Тестовая статья</h1>
  <div class="genshin-entry-child-page-module">
    <div class="entry-common-module-title"><span>Модуль в течении</span></div>
    <div class="et-custom-editor">
      <h2>Заголовок в течении недели</h2>
      <h2>подробност</h2>
      <p>Это обычный текст в течении недели.</p>
      <table><tbody>${headerRow}${dataRow}</tbody></table>
      <table><tbody>${headerRow}${dataRow}</tbody></table>
    </div>
  </div>
</main></body></html>`;

const { context, worker } = await launchExtension({
  name: "grammar-headings",
  settings: {
    autoCheck: false,
    grammar: true,
    spelling: true,
    terms: false,
    language: "ru",
    onlyAuthorText: false,
    includeTables: true
  }
});
await routeLanguageTool(context);
await context.addCookies([{ name: "mi18nLang", value: "ru-ru", domain: ".hoyolab.com", path: "/" }]);
await context.route("https://wiki.hoyolab.com/pc/genshin/entry/9045**", (route) =>
  route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: entryHtml })
);
await context.route("https://sg-act-public-api.hoyolab.com/**", (route) =>
  route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ retcode: 0, message: "OK", data: {} }) })
);
await context.route("https://bbs-api-os.hoyolab.com/**", (route) =>
  route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ retcode: 0, message: "OK", data: { user_info: { uid: "" } } }) })
);

const page = await context.newPage();
await page.goto("https://wiki.hoyolab.com/pc/genshin/entry/9045?lang=ru-ru", {
  waitUntil: "domcontentloaded",
  timeout: 60000
});
await page.waitForTimeout(1800);
await page.evaluate(() => {
  const root = document.querySelector("#hwgc-root")?.shadowRoot;
  root?.querySelector("[data-action='open-floating']")?.click();
});
await page.waitForTimeout(300);
await page.evaluate(() => {
  const root = document.querySelector("#hwgc-root")?.shadowRoot;
  root?.querySelector("[data-action='check']")?.click();
});
await page.waitForFunction(
  () => (document.querySelector("#hwgc-root")?.shadowRoot?.querySelectorAll(".hwgc-issue").length || 0) > 0,
  { timeout: 30000 }
);
const cards = await page.evaluate(() => {
  const root = document.querySelector("#hwgc-root")?.shadowRoot;
  return [...(root ? root.querySelectorAll(".hwgc-issue") : [])].map((card) => ({
    rule: card.getAttribute("data-rule") || "",
    message: card.querySelector(".hwgc-msg")?.textContent || "",
    context: card.querySelector(".hwgc-ctx")?.textContent || "",
    text: card.innerText
  }));
});
console.log("HEADING CARDS", JSON.stringify(cards).slice(0, 3000));

const grammarCards = cards.filter((card) => card.rule === "V_TECHENIE");
assert.equal(
  grammarCards.length,
  1,
  `expected exactly 1 grammar issue for «в течении» (body control only), got ${grammarCards.length}: ${JSON.stringify(grammarCards)}`
);
assert.match(
  grammarCards[0].context,
  /Это обычный текст в течении недели/,
  `the surviving grammar issue must be the body control: ${JSON.stringify(grammarCards[0])}`
);
assert.ok(
  cards.some((card) => card.rule === "HUNSPELL" && /Подробност/i.test(`${card.message} ${card.context}`)),
  `heading misspelling was not spelling-checked: ${JSON.stringify(cards)}`
);
await context.close();
console.log("grammar headings OK");
