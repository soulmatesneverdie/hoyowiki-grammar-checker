import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor, scoreArticleView } from "../helpers/core-node.mjs";

const ENTRY_ID = "11747";

const DEFAULT_SCORES = [
  { type: "FirstTimeEditing", score: "0", min_score: "20", max_score: "500" },
  { type: "ErrorCorrection", score: "0", min_score: "10", max_score: "10" },
  { type: "UnpublishedContent", score: "0", min_score: "50", max_score: "100" },
  { type: "Non", score: "0", min_score: "0", max_score: "0" },
  { type: "AddNewContent", score: "0", min_score: "10", max_score: "500" }
];

function recipeTable(dataRows) {
  const rows = Array.from(
    { length: dataRows },
    (_, index) =>
      `<tr><td>요리법 ${index + 1} 설명입니다.</td><td>재료 ${index + 1} 설명입니다.</td></tr>`
  ).join("");
  return `<table><tbody><tr><th>요리</th><th>재료</th></tr>${rows}</tbody></table>`;
}

function foodPage({ html = "", name = "요리", filterId = "4117", desc = "<p>설명입니다.</p>" } = {}) {
  return {
    id: ENTRY_ID,
    name: "이상한 궁정 생선구이",
    desc,
    version: "2",
    menu_name: "티바트 물산",
    filter_values: {
      food_type: {
        key: null,
        value_types: [{ id: filterId, value: "음식" }],
        values: []
      }
    },
    modules: [
      {
        id: "41",
        name,
        components: [{ component_id: "customize", data: JSON.stringify({ data: html }) }]
      }
    ]
  };
}

function englishPage() {
  return {
    id: ENTRY_ID,
    name: "Strange Court Grilled Fish",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Teyvat's Resources",
    modules: [
      {
        id: "41",
        name: "",
        components: [{ component_id: "customize", data: JSON.stringify({ data: "" }) }]
      }
    ]
  };
}

function auditViewFor(newPage, oldPage) {
  const { core } = coreWindow("ko-kr");
  const rules = rulesFor(core, {});
  const english = core.englishReference(englishPage());
  const pages = [newPage, english.page];
  const filterIds = core.filterIdsOf(pages);
  assert.ok(filterIds.has("4117") || filterIds.has("4217"), "fixture filter id must reach env");
  const env = {
    rules,
    english,
    lang: "ko-kr",
    placeName: core.placeNameState(pages, () => false, false),
    filterIds,
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  return core.auditView({
    env,
    data: {
      auditId: "test-ko-food-cooking-headingless",
      entryId: ENTRY_ID,
      lang: "ko-kr",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        { module_id: "41", module_name: "요리", default_scores: DEFAULT_SCORES }
      ]
    },
    english,
    englishKey: ENTRY_ID,
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    compare: "diff"
  });
}

function cookingModule(view) {
  return view.rows.find((row) => String(row.id) === "41");
}

test("ko-kr Food headingless Cooking table scores resources.crafting from empty module", () => {
  const view = auditViewFor(
    foodPage({ html: recipeTable(5) }),
    foodPage({ html: "", name: "" })
  );
  const mod = cookingModule(view);
  assert.ok(mod, "module 41 row must exist");
  assert.equal(mod.editRows?.length, 1);
  assert.equal(mod.editRows[0].rule?.id, "resource-cooking-module");
  assert.equal(mod.editRows[0].rule?.sections?.[0], "Cooking");
  assert.equal(mod.editRows[0].quantity, 1);
  assert.equal(mod.editRows[0].reward?.min, 50);
  assert.equal(mod.editRows[0].reward?.max, 50);
  assert.equal(mod.suggested, 50);
  assert.equal(mod.localization, 40);
});

test("ko-kr Food headingless Cooking table with same table count stays base edit", () => {
  const view = auditViewFor(
    foodPage({ html: recipeTable(6) }),
    foodPage({ html: recipeTable(5) })
  );
  const mod = cookingModule(view);
  assert.ok(mod, "module 41 row must exist");
  assert.equal(mod.suggested, 10);
  assert.equal(mod.editRows?.length, 1);
  assert.equal(mod.editRows[0].rule?.id, "base-edit");
  assert.equal(mod.editRows[0].reward?.min, 10);
});

test("ko-kr Kitchen Ingredient headingless Cooking table gets no cooking row", () => {
  const view = auditViewFor(
    foodPage({ html: recipeTable(5), filterId: "4217" }),
    foodPage({ html: "", name: "", filterId: "4217" })
  );
  const mod = cookingModule(view);
  assert.ok(mod, "module 41 row must exist");
  assert.equal(mod.suggested, 10);
  assert.equal(mod.editRows?.length, 1);
  assert.equal(mod.editRows[0].rule?.id, "base-edit");
  assert.equal(mod.editRows[0].reward?.min, 10);
});

test("ko-kr Food headingless Cooking table scores 50 in article view", () => {
  const { snapshot } = scoreArticleView({
    id: ENTRY_ID,
    lang: "ko-kr",
    apis: {
      "ko-kr": { data: { page: foodPage({ html: recipeTable(5), desc: "" }) } },
      "en-us": { data: { page: englishPage() } }
    }
  });
  const row = snapshot.rows.find((item) => item.ruleId === "resource-cooking-module");
  assert.ok(row, "article view must contain the cooking row");
  assert.equal(snapshot.rows.length, 1);
  assert.equal(row.module, "요리");
  assert.equal(row.name, "Cooking");
  assert.equal(row.qty, 1);
  assert.equal(row.min, 50);
  assert.equal(row.max, 50);
  assert.equal(row.locMin, 40);
  assert.equal(snapshot.totals.orig.min, 50);
});
