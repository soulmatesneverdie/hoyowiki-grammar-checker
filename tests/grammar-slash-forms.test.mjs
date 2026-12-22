import assert from "node:assert/strict";
import { launchExtension } from "./helpers/extension.mjs";
import { routeLanguageTool } from "./helpers/languagetool.mjs";

const entryHtml = `<!doctype html><html lang="ru"><head><title>Test</title></head>
<body><main class="genshin-entry-page">
  <h1>Тестовая статья</h1>
  <div class="genshin-entry-child-page-module">
    <div class="entry-common-module-title"><span>Модуль</span></div>
    <div class="et-custom-editor">
      <p>Он/а колебался/ась, но так ничего и не сказал/а.</p>
      <p>Это обычный текст в течении недели.</p>
      <p>Это слово с ашибкой здесь.</p>
    </div>
  </div>
</main></body></html>`;

const { context, worker } = await launchExtension({
  name: "grammar-slash-forms",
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
console.log("SLASH FORM CARDS", JSON.stringify(cards).slice(0, 3000));

const grammarCards = cards.filter((card) => card.rule !== "HUNSPELL");
assert.equal(
  cards.filter((card) => card.rule === "CAPITALIZATION_AFTER_SLASH").length,
  0,
  `slash fragments must not produce grammar cards: ${JSON.stringify(cards)}`
);
assert.ok(
  !cards.some((card) => /[«“](?:Ась|ась|А|а)[»”]/.test(card.message)),
  `no card may quote a slash fragment as a standalone word: ${JSON.stringify(cards)}`
);
assert.equal(
  grammarCards.length,
  1,
  `expected exactly 1 grammar card (the «в течении» control), got ${grammarCards.length}: ${JSON.stringify(grammarCards)}`
);
assert.equal(
  grammarCards[0].rule,
  "V_TECHENIE",
  `the surviving grammar card must be the control: ${JSON.stringify(grammarCards[0])}`
);
assert.match(
  grammarCards[0].context,
  /Это обычный текст в течении недели/,
  `the surviving grammar issue must be the body control: ${JSON.stringify(grammarCards[0])}`
);
const spellingCards = cards.filter((card) => card.rule === "HUNSPELL");
assert.equal(
  spellingCards.length,
  1,
  `expected exactly 1 spelling card (the «ашибкой» control), got ${spellingCards.length}: ${JSON.stringify(spellingCards)}`
);
assert.ok(
  spellingCards.some((card) => /ашибкой/.test(card.message)),
  `misspelling outside slash forms was not spelling-checked: ${JSON.stringify(cards)}`
);
assert.equal(
  cards.length,
  2,
  `expected exactly 2 cards in total (1 grammar control + 1 spelling control), got ${cards.length}: ${JSON.stringify(cards)}`
);
await context.close();
console.log("grammar slash forms OK");
