import assert from "node:assert/strict";
import { launchExtension } from "./helpers/extension.mjs";
import { routeLanguageTool } from "./helpers/languagetool.mjs";

const entryHtml = `<!doctype html><html lang="ru"><head><title>Test</title></head>
<body><main class="genshin-entry-page">
  <h1>Тестовая статья</h1>
  <div class="genshin-entry-child-page-module">
    <div class="entry-common-module-title"><span>Модуль</span></div>
    <div class="et-custom-editor">
      <p>Школа заршан набирает учеников в этом году.</p>
      <p>Школа даршан набирает учеников в этом году.</p>
      <p>Это обычный текст в течении недели.</p>
    </div>
  </div>
</main></body></html>`;

const { context, worker } = await launchExtension({
  name: "grammar-dictionary-add",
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
  () => {
    const root = document.querySelector("#hwgc-root")?.shadowRoot;
    const rules = [...(root ? root.querySelectorAll(".hwgc-issue") : [])].map((card) =>
      card.getAttribute("data-rule")
    );
    return rules.includes("CAPITALIZATION_TERM") && rules.includes("V_TECHENIE");
  },
  { timeout: 30000 }
);

const readCards = () =>
  page.evaluate(() => {
    const root = document.querySelector("#hwgc-root")?.shadowRoot;
    return [...(root ? root.querySelectorAll(".hwgc-issue") : [])].map((card) => ({
      rule: card.getAttribute("data-rule") || "",
      message: card.querySelector(".hwgc-msg")?.textContent || "",
      marked: card.querySelector(".hwgc-ctx mark")?.textContent || "",
      context: card.querySelector(".hwgc-ctx")?.textContent || "",
      buttons: [...card.querySelectorAll("[data-action='add-word'], [data-action='suggest-word']")].map(
        (button) => ({
          action: button.getAttribute("data-action") || "",
          word: button.getAttribute("data-word") || ""
        })
      )
    }));
  });

let cards = await readCards();
console.log("GRAMMAR DICTIONARY CARDS", JSON.stringify(cards).slice(0, 3000));

const capitalizationCards = cards.filter((card) => card.rule === "CAPITALIZATION_TERM");
const darshanCards = capitalizationCards.filter((card) => card.marked === "даршан");
const zarshanCards = capitalizationCards.filter((card) => card.marked === "заршан");
assert.equal(
  darshanCards.length,
  0,
  `shared glossary word must not produce a grammar card: ${JSON.stringify(cards)}`
);
assert.equal(
  zarshanCards.length,
  1,
  `expected exactly 1 capitalization card for заршан, got ${zarshanCards.length}: ${JSON.stringify(cards)}`
);
assert.deepEqual(
  zarshanCards[0].buttons,
  [
    { action: "add-word", word: "заршан" },
    { action: "suggest-word", word: "заршан" }
  ],
  `grammar card must offer add-word and suggest-word: ${JSON.stringify(zarshanCards[0])}`
);
const controlCards = cards.filter((card) => card.rule === "V_TECHENIE");
assert.equal(
  controlCards.length,
  1,
  `expected exactly 1 control grammar card, got ${controlCards.length}: ${JSON.stringify(cards)}`
);
assert.equal(controlCards[0].marked, "в течении", JSON.stringify(controlCards[0]));

await page.evaluate(() => {
  const root = document.querySelector("#hwgc-root")?.shadowRoot;
  const card = [...(root ? root.querySelectorAll(".hwgc-issue") : [])].find(
    (item) => item.getAttribute("data-rule") === "CAPITALIZATION_TERM"
  );
  card?.querySelector("[data-action='add-word']")?.click();
});
await page.waitForFunction(
  () => {
    const root = document.querySelector("#hwgc-root")?.shadowRoot;
    const rules = [...(root ? root.querySelectorAll(".hwgc-issue") : [])].map((card) =>
      card.getAttribute("data-rule")
    );
    return !rules.includes("CAPITALIZATION_TERM") && rules.includes("V_TECHENIE");
  },
  { timeout: 30000 }
);
await page.waitForTimeout(500);

cards = await readCards();
assert.equal(
  cards.filter((card) => card.rule === "CAPITALIZATION_TERM").length,
  0,
  `added word must suppress the grammar card after recheck: ${JSON.stringify(cards)}`
);
assert.equal(
  cards.filter((card) => card.rule === "V_TECHENIE").length,
  1,
  `control card must survive the first add: ${JSON.stringify(cards)}`
);

const dictionaryAfterWord = await worker.evaluate(() =>
  chrome.storage.local.get({ userDictionary: [] })
);
assert.deepEqual(
  (dictionaryAfterWord.userDictionary || []).map((entry) => entry.text),
  ["заршан"],
  JSON.stringify(dictionaryAfterWord.userDictionary)
);

await page.evaluate(() => {
  const root = document.querySelector("#hwgc-root")?.shadowRoot;
  const card = [...(root ? root.querySelectorAll(".hwgc-issue") : [])].find(
    (item) => item.getAttribute("data-rule") === "V_TECHENIE"
  );
  card?.querySelector("[data-action='add-word']")?.click();
});
await page.waitForFunction(
  () => {
    const root = document.querySelector("#hwgc-root")?.shadowRoot;
    return !(root ? root.querySelectorAll(".hwgc-issue").length : 0);
  },
  { timeout: 30000 }
);
await page.waitForTimeout(500);

cards = await readCards();
assert.equal(cards.length, 0, `added phrase must suppress its card after recheck: ${JSON.stringify(cards)}`);

const dictionaryAfterPhrase = await worker.evaluate(() =>
  chrome.storage.local.get({ userDictionary: [] })
);
assert.deepEqual(
  (dictionaryAfterPhrase.userDictionary || []).map((entry) => entry.text),
  ["заршан", "в течении"],
  JSON.stringify(dictionaryAfterPhrase.userDictionary)
);

await context.close();
console.log("grammar dictionary add OK");
