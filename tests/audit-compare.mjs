import assert from "node:assert/strict";
import { launchExtension, openRewardPanel } from "./helpers/extension.mjs";

const auditId = "testaudit123456";
const entryId = "13739";

const baseInfo = JSON.stringify({
  list: [{ key: "Имя:", value: ["<p>Test entry</p>"] }]
});
const oldGallery = JSON.stringify({
  list: [
    { key: "A", img: "https://example.com/a.png", imgDesc: "" },
    { key: "B", img: "https://example.com/b.png", imgDesc: "" }
  ]
});
const newGallery = JSON.stringify({
  list: [
    { key: "A", img: "https://example.com/a.png", imgDesc: "" },
    { key: "B", img: "https://example.com/b.png", imgDesc: "" },
    { key: "C", img: "https://example.com/c.png", imgDesc: "" }
  ]
});
const relation = (name, epid) =>
  `<tr><td><p><custom-entry name="${name}" epid="${epid}" amount="0" displaystyle="card"></custom-entry></p></td><td><p>Старый друг, с которым ${name} путешествовал.</p></td></tr>`;
const oldCustom = JSON.stringify({
  data: `<h3>Связи</h3><table><tbody>${relation("Rel A", 1)}</tbody></table><h3>Связанные задания</h3><p><custom-entry name="Quest A" epid="2" amount="0"></custom-entry></p>`
});
const newCustom = JSON.stringify({
  data: `<h3>Связи</h3><table><tbody>${relation("Rel A", 1)}${relation("Rel B", 3)}</tbody></table><h3>Связанные задания</h3><p><custom-entry name="Quest A" epid="2" amount="0"></custom-entry><custom-entry name="Quest B" epid="4" amount="0"></custom-entry></p><h3>Связанные предметы</h3><p><custom-entry name="Item A" epid="5" amount="0"></custom-entry></p>`
});

function makePage(name, version, gallery, custom) {
  return {
    id: entryId,
    name,
    desc: "<p>Описание статьи.</p>",
    version,
    menu_name: "NPC Archive",
    modules: [
      {
        id: "10071",
        name: "Характеристики",
        components: [{ component_id: "baseInfo", data: baseInfo }]
      },
      {
        id: "10072",
        name: "Галерея",
        components: [{ component_id: "gallery_character", data: gallery }]
      },
      {
        id: "10073",
        name: "Временная шкала",
        components: [{ component_id: "timeline", data: "" }]
      },
      {
        id: "10074",
        name: "Подробности",
        components: [{ component_id: "customize", data: custom }]
      }
    ]
  };
}

const oldPage = makePage("Test entry", "0", oldGallery, oldCustom);
const newPage = makePage("Test entry", "200", newGallery, newCustom);

const defaults = (first, add) => [
  { type: "FirstTimeEditing", score: "0", min_score: String(first), max_score: String(first) },
  { type: "ErrorCorrection", score: "0", min_score: "10", max_score: "10" },
  { type: "UnpublishedContent", score: "0", min_score: "50", max_score: "100" },
  { type: "Non", score: "0", min_score: "0", max_score: "0" },
  { type: "AddNewContent", score: "0", min_score: "10", max_score: String(add) }
];
const scores = {
  scores: [
    { module_id: "0", module_name: "Abstract", default_scores: defaults(10, 10) },
    { module_id: "10071", module_name: "Attributes", default_scores: defaults(10, 10) },
    { module_id: "10072", module_name: "Gallery", default_scores: defaults(20, 20) },
    { module_id: "10073", module_name: "Timeline", default_scores: defaults(0, 100) },
    { module_id: "10074", module_name: "Properties", default_scores: defaults(50, 500) }
  ]
};

const { context, worker } = await launchExtension({
  name: "audit-compare",
  settings: { autoCheck: false, grammar: false, spelling: false, terms: false }
});

await context.route("https://wiki.hoyolab.com/pc/genshin/audit/**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "text/html; charset=utf-8",
    body: `<!doctype html><html><body><main><h1>Аудит</h1><p>Тестовая страница аудита для проверки сравнения версий.</p><iframe id="auditContentIframe" src="/pc/genshin/entry/${entryId}?audit_lang=ru-ru"></iframe></main></body></html>`
  })
);
await context.route("https://wiki.hoyolab.com/pc/genshin/entry/**", (route) =>
  route.fulfill({
    status: 200,
    contentType: "text/html; charset=utf-8",
    body: `<!doctype html><html><body><main><h1>Test entry</h1><p>Просмотр статьи внутри аудита.</p></main></body></html>`
  })
);
await context.route("https://sg-act-public-api.hoyolab.com/hoyowiki/genshin/wapi/**", (route) => {
  const url = new URL(route.request().url());
  const pathname = url.pathname;
  let payload;
  if (pathname.endsWith("/get_audit_content")) {
    payload = { retcode: 0, message: "OK", data: { page: newPage, audit_scores: {} } };
  } else if (pathname.endsWith("/entry_page_v2")) {
    payload = { retcode: 0, message: "OK", data: { page: oldPage } };
  } else if (pathname.endsWith("/score/default_module_score")) {
    payload = { retcode: 0, message: "OK", data: scores };
  } else {
    payload = { retcode: -1, message: "unexpected" };
  }
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(payload)
  });
});

const page = await context.newPage();
page.on("pageerror", (error) => console.log("PAGE ERROR", error.message, error.stack));
await page.goto(`https://wiki.hoyolab.com/pc/genshin/audit/${auditId}?audit_lang=ru-ru`, {
  waitUntil: "domcontentloaded",
  timeout: 60000
});
await openRewardPanel(page);
await page.waitForFunction(
  () => document.querySelector("#hwgc-root")?.shadowRoot?.querySelector(".hwgc-rw-mod.audit"),
  { timeout: 30000 }
);
await page.waitForTimeout(500);

function readPanel() {
  return page.evaluate(() => {
    const root = document.querySelector("#hwgc-root").shadowRoot;
    return {
      total: root.querySelector(".hwgc-rw-total")?.getAttribute("data-rw-min"),
      banner: root.querySelector(".hwgc-rw-banner")?.innerText || "",
      modes: [...root.querySelectorAll("[data-rw-audit-compare]")].map((button) => ({
        value: button.getAttribute("data-rw-audit-compare"),
        label: button.innerText || "",
        active: button.classList.contains("active")
      })),
      modules: [...root.querySelectorAll(".hwgc-rw-mod.audit")].map((card) => ({
        title: card.querySelector(".hwgc-rw-mod-title")?.innerText || "",
        type: card.querySelector("[data-rw-audit-type]")?.value || "",
        score: card.querySelector(".hwgc-rw-audit-controls .hwgc-rw-points")?.getAttribute("data-rw-score") || "",
        sections: [...card.querySelectorAll(".hwgc-rw-audit-section")].map(
          (section) => section.innerText
        )
      }))
    };
  });
}

const diffResult = await readPanel();
console.log("DIFF", JSON.stringify(diffResult, null, 2));

assert.deepEqual(
  diffResult.modes,
  [
    { value: "diff", label: "diff", active: true },
    { value: "entry_page_v2", label: "Сравнение с опубликованной статьёй", active: false }
  ],
  "по умолчанию должна быть активна кнопка diff"
);

const gallery = diffResult.modules.find((row) => row.title.includes("Галерея"));
const details = diffResult.modules.find((row) => row.title.includes("Подробности"));
assert.ok(gallery, "не найден модуль Галерея");
assert.ok(details, "не найден модуль Подробности");
assert.equal(diffResult.modules.length, 2, "в diff должны быть только изменённые модули");
assert.equal(gallery.type, "AddNewContent", "Галерея должна быть AddNewContent");
assert.equal(Number(gallery.score), 10, "одно новое изображение = 10");
assert.equal(
  Number(details.score),
  60,
  `Подробности: связь 30 + связанные предметы 20 + правка заданий 10, получено ${details.score}`
);
assert.equal(Number(diffResult.total), 70, `итог diff должен быть 70, получено ${diffResult.total}`);
assert.ok(
  details.sections.some((section) => section.includes("Связи")),
  "в разбивке должны быть Связи"
);
assert.ok(
  diffResult.banner.includes("Опубликованная версия") === false,
  "в diff старая версия не должна считаться пустой"
);

await page.evaluate(() => {
  const root = document.querySelector("#hwgc-root").shadowRoot;
  root.querySelector("[data-rw-audit-compare='entry_page_v2']")?.click();
});
await page.waitForFunction(
  () =>
    document
      .querySelector("#hwgc-root")
      ?.shadowRoot?.querySelector("[data-rw-audit-compare='entry_page_v2']")
      ?.classList.contains("active"),
  { timeout: 30000 }
);
await page.waitForTimeout(500);

const versionResult = await readPanel();
console.log("ENTRY_PAGE_V2", JSON.stringify(versionResult, null, 2));

assert.deepEqual(
  versionResult.modes,
  [
    { value: "diff", label: "diff", active: false },
    { value: "entry_page_v2", label: "Сравнение с опубликованной статьёй", active: true }
  ],
  "после переключения должна быть активна кнопка entry_page_v2"
);
assert.ok(
  versionResult.banner.includes("Опубликованная версия пуста"),
  "в entry_page_v2 должно быть предупреждение о первичном заполнении"
);
assert.equal(versionResult.modules.length, 4, "в entry_page_v2 неизменённые модули тоже оплачиваются");
assert.deepEqual(
  versionResult.modules.map((row) => [row.title, row.type, Number(row.score)]),
  [
    ["Abstract", "AddNewContent", 10],
    ["Характеристики", "FirstTimeEditing", 10],
    ["Галерея", "FirstTimeEditing", 30],
    ["Подробности", "FirstTimeEditing", 100]
  ],
  "в entry_page_v2 всё считается первичным заполнением"
);
assert.equal(
  Number(versionResult.total),
  150,
  `итог entry_page_v2 должен быть 150, получено ${versionResult.total}`
);

await context.close();
console.log("audit compare OK");
