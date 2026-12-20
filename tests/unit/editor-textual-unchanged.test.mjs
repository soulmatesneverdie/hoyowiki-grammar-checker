import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "11952";
const MODULE_ID = "10185";

const BASE_ITEM = {
  img: "https://example.com/a.png",
  title: "Подземелье наказания",
  desc: "<p>Первый абзац текста.</p><p>Второй абзац текста.</p>",
  audios: []
};

function textualPage(list) {
  return {
    id: ENTRY_ID,
    name: "Подземелье наказания",
    desc: "",
    version: "1",
    menu_name: "Подземелье",
    modules: [
      {
        id: MODULE_ID,
        name: "Дополнительно",
        components: [{ component_id: "textual_research", data: JSON.stringify({ list }) }]
      }
    ]
  };
}

function scoreEditor(draftPage, basePage) {
  const { core } = coreWindow("ru-ru");
  const rules = rulesFor(core, {});
  const analysis = core.articleAnalysis({
    entryId: ENTRY_ID,
    page: draftPage,
    english: null,
    caps: rules.caps,
    pageMenu: draftPage.menu_name || "",
    breadcrumbMenu: () => ""
  });
  const env = {
    rules,
    english: null,
    lang: "ru-ru",
    placeName: core.placeNameState([draftPage], () => false, true),
    filterIds: core.filterIdsOf([draftPage]),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  return core.editorView({
    env,
    analysis,
    draftPage,
    basePage,
    staff: {},
    english: null,
    checklist: null,
    specialLore: false
  });
}

function moduleRows(view) {
  const item = view.modules.find((entry) => String(entry.module.id) === MODULE_ID);
  return item ? item.rows : [];
}

const unchangedVariants = [
  [
    "paragraph tags replaced by a line break",
    [{ ...BASE_ITEM, desc: "<p>Первый абзац текста.<br>Второй абзац текста.</p>" }]
  ],
  [
    "whitespace between paragraphs",
    [{ ...BASE_ITEM, desc: "<p>Первый абзац текста.</p>\n\n<p>Второй абзац текста.</p>" }]
  ],
  ["trailing empty paragraph", [{ ...BASE_ITEM, desc: `${BASE_ITEM.desc}<p></p>` }]],
  ["audios replaced by null", [{ ...BASE_ITEM, audios: null }]],
  ["appended empty item", [structuredClone(BASE_ITEM), { title: "", desc: "", img: "" }]]
];

for (const [label, draftList] of unchangedVariants) {
  test(`unchanged textual_research with ${label} earns nothing in editor delta`, () => {
    const published = textualPage([structuredClone(BASE_ITEM)]);
    const draft = textualPage(draftList);
    const view = scoreEditor(draft, published);
    const rows = moduleRows(view);
    assert.equal(rows.length, 0, `unchanged module must have no reward rows: ${JSON.stringify(rows)}`);
    assert.equal(view.totalMin, 0, `unchanged module must pay 0 in editor delta, got ${view.totalMin}`);
  });
}

test("changed textual_research description word earns the base edit reward", () => {
  const published = textualPage([structuredClone(BASE_ITEM)]);
  const draft = textualPage([
    { ...BASE_ITEM, desc: "<p>Первый абзац текста.</p><p>Другой абзац текста.</p>" }
  ]);
  const view = scoreEditor(draft, published);
  const rows = moduleRows(view);
  assert.equal(rows.length, 1, `changed module must have one reward row: ${JSON.stringify(rows)}`);
  assert.equal(rows[0].rule.id, "base-edit");
  assert.equal(rows[0].quantity, 1);
  assert.equal(rows[0].reward.min, 10);
  assert.equal(view.totalMin, 10);
});

test("second real textual_research record earns the Domain additional information row", () => {
  const published = textualPage([structuredClone(BASE_ITEM)]);
  const draft = textualPage([
    structuredClone(BASE_ITEM),
    {
      img: "https://example.com/b.png",
      title: "Второй заголовок",
      desc: "<p>Третий абзац текста.</p>",
      audios: []
    }
  ]);
  const view = scoreEditor(draft, published);
  const rows = moduleRows(view);
  assert.equal(rows.length, 1, `added record must have one reward row: ${JSON.stringify(rows)}`);
  assert.equal(rows[0].rule.id, "domain/additional-information");
  assert.equal(rows[0].quantity, 1);
  assert.equal(rows[0].reward.min, 10);
  assert.equal(view.totalMin, 10);
});
