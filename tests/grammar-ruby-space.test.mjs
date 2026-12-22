import assert from "node:assert/strict";
import { launchExtension } from "./helpers/extension.mjs";
import { routeLanguageTool } from "./helpers/languagetool.mjs";

const entryHtml = `<!doctype html><html lang="ru"><head><title>Test</title></head>
<body><main class="genshin-entry-page">
  <h1>Тестовая статья</h1>
  <div class="genshin-entry-child-page-module">
    <div class="et-custom-editor"></div>
  </div>
</main></body></html>`;

const { context, worker } = await launchExtension({
  name: "grammar-ruby-space",
  settings: {
    autoCheck: false,
    grammar: true,
    spelling: false,
    terms: false,
    language: "ru",
    onlyAuthorText: false,
    includeTables: true
  }
});
await routeLanguageTool(context);
await context.addCookies([{ name: "mi18nLang", value: "ru-ru", domain: ".hoyolab.com", path: "/" }]);
await context.route("https://wiki.hoyolab.com/pc/genshin/entry/7623**", (route) =>
  route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: entryHtml })
);
await context.route("https://sg-act-public-api.hoyolab.com/**", (route) =>
  route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ retcode: 0, message: "OK", data: {} }) })
);
await context.route("https://bbs-api-os.hoyolab.com/**", (route) =>
  route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ retcode: 0, message: "OK", data: { user_info: { uid: "" } } }) })
);

const page = await context.newPage();
await page.goto("https://wiki.hoyolab.com/pc/genshin/entry/7623?lang=ru-ru", {
  waitUntil: "domcontentloaded",
  timeout: 60000
});
await page.waitForTimeout(1800);
await page.evaluate(() => {
  const root = document.querySelector(".et-custom-editor");
  const paragraph = document.createElement("p");
  paragraph.append(
    document.createTextNode("Но вместо Катерины их ожидала номер семь из Предвестников Фатуи,")
  );
  const wrapper = document.createElement("div");
  wrapper.setAttribute("data-node-view-wrapper", "");
  wrapper.className = "custom-ruby-wrapper";
  wrapper.contentEditable = "false";
  wrapper.style.whiteSpace = "normal";
  const ruby = document.createElement("ruby");
  ruby.className = "et-ruby";
  const rt = document.createElement("rt");
  rt.append(document.createTextNode("Сандроне"));
  ruby.append(document.createTextNode("Марионетка,"), rt, document.createTextNode(""));
  wrapper.append(ruby);
  paragraph.append(wrapper, document.createTextNode("которая предупредила не вмешиваться."));
  const control = document.createElement("p");
  control.textContent = "Это тест,здесь нет пробела.";
  root.append(paragraph, control);
});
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
console.log("RUBY SPACE CARDS", JSON.stringify(cards).slice(0, 3000));
const extraction = await worker.evaluate(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return chrome.tabs.sendMessage(tab.id, { type: "GET_EXTRACTION" });
});
console.log("EXTRACTION", JSON.stringify(extraction.text).slice(0, 3000));
assert.ok(
  extraction.text.includes("Предвестников Фатуи, Марионетка, Сандроне которая предупредила"),
  `extraction must space the ruby construction after the comma: ${extraction.text}`
);
assert.ok(
  !extraction.text.includes("Фатуи,Марионетка"),
  `extraction must not glue the comma to the ruby text: ${extraction.text}`
);
const commaCards = cards.filter((card) => card.rule === "COMMA_SPACE");
assert.equal(
  commaCards.length,
  1,
  `expected exactly 1 comma-space issue (control only), got ${commaCards.length}: ${JSON.stringify(commaCards)}`
);
assert.match(
  commaCards[0].context,
  /Это тест,здесь нет пробела\./,
  `the surviving comma issue must be the control sentence: ${JSON.stringify(commaCards[0])}`
);
assert.ok(
  !cards.some((card) => /Фатуи, ?Марионетка/.test(`${card.context} ${card.text}`)),
  `no card may be attributable to the ruby comma position: ${JSON.stringify(cards)}`
);
await context.close();
console.log("grammar ruby space OK");
