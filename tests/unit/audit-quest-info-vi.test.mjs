import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "11825";
const MODULE_ID = "10171";

function table(rowTexts) {
  const rows = rowTexts
    .map((text) => `<tr><td><p>${text}</p></td></tr>`)
    .join("");
  return `<table><tbody>${rows}</tbody></table>`;
}

function emptyTable() {
  return "<table><tbody><tr><td><p></p></td></tr></tbody></table>";
}

function questPage(html) {
  return {
    id: ENTRY_ID,
    name: "Đêm Đông, Quý Cô Và Tiệc Trà",
    desc: "<p>Mô tả.</p>",
    version: "2",
    menu_name: "Secret Tsarist Assignment",
    modules: [
      {
        id: MODULE_ID,
        name: html ? "Thông Tin Nhiệm Vụ" : "",
        components: [
          { component_id: "customize", data: JSON.stringify({ data: html }) }
        ]
      }
    ]
  };
}

function englishPage() {
  return {
    id: ENTRY_ID,
    name: "Winter Night, a Lady, and a Tea Party",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Secret Tsarist Assignment",
    modules: [
      {
        id: MODULE_ID,
        name: "",
        components: [{ component_id: "customize", data: JSON.stringify({ data: "" }) }]
      }
    ]
  };
}

const DEFAULT_SCORES = [
  { type: "FirstTimeEditing", score: "0", min_score: "20", max_score: "500" },
  { type: "ErrorCorrection", score: "0", min_score: "10", max_score: "10" },
  { type: "UnpublishedContent", score: "0", min_score: "50", max_score: "100" },
  { type: "Non", score: "0", min_score: "0", max_score: "0" },
  { type: "AddNewContent", score: "0", min_score: "10", max_score: "500" }
];

const MAIN_HTML =
  `<h3>Điều Kiện Mở Khoá</h3>` +
  table(["Hạng mạo hiểm 28 trở lên.", "Hoàn thành nhiệm vụ trước đó."]) +
  `<h3>Phần Thưởng</h3>` +
  emptyTable() +
  `<p>Thành Tựu</p>` +
  table(["Không"]) +
  `<h3>Nhân Vật Tham Gia</h3>` +
  table(["Nhân vật tham gia."]) +
  `<h3>NPC Tham Gia</h3>` +
  table(["Chayka"]);

const REWARDS_TWO_HTML =
  `<h3>Điều Kiện Mở Khoá</h3>` +
  table(["Hạng mạo hiểm 28 trở lên.", "Hoàn thành nhiệm vụ trước đó."]) +
  `<h3>Phần Thưởng</h3>` +
  table(["Phần thưởng một.", "Phần thưởng hai."]) +
  `<h3>Nhân Vật Tham Gia</h3>` +
  table(["Nhân vật tham gia."]) +
  `<h3>NPC Tham Gia</h3>` +
  table(["Chayka"]);

const REWARDS_EMPTY_HTML =
  `<h3>Điều Kiện Mở Khoá</h3>` +
  table(["Hạng mạo hiểm 28 trở lên.", "Hoàn thành nhiệm vụ trước đó."]) +
  `<h3>Phần Thưởng</h3>` +
  emptyTable() +
  `<p>Thành Tựu</p>` +
  emptyTable() +
  `<h3>Nhân Vật Tham Gia</h3>` +
  table(["Nhân vật tham gia."]) +
  `<h3>NPC Tham Gia</h3>` +
  table(["Chayka"]);

function auditViewFor(html, { compare = "diff", oldPage = null } = {}) {
  const { core } = coreWindow("vi-vn");
  const rules = rulesFor(core, {});
  const english = core.englishReference(englishPage());
  const newPage = questPage(html);
  const pages = [newPage, english.page];
  const env = {
    rules,
    english,
    lang: "vi-vn",
    placeName: core.placeNameState(pages, () => false, false),
    filterIds: core.filterIdsOf(pages),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  return core.auditView({
    env,
    data: {
      auditId: "test-vi-quest-info",
      entryId: ENTRY_ID,
      lang: "vi-vn",
      newPage,
      oldPage: oldPage || questPage(""),
      audit: { audit_scores: {} },
      scores: [
        { module_id: MODULE_ID, module_name: "Quest Information", default_scores: DEFAULT_SCORES }
      ]
    },
    english,
    englishKey: ENTRY_ID,
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    compare
  });
}

function editorViewFor(html) {
  const { core } = coreWindow("vi-vn");
  const rules = rulesFor(core, {});
  const english = core.englishReference(englishPage());
  const newPage = questPage(html);
  const oldPage = questPage("");
  const analysis = core.articleAnalysis({
    entryId: ENTRY_ID,
    page: newPage,
    english,
    caps: rules.caps,
    pageMenu: newPage.menu_name || "",
    breadcrumbMenu: () => ""
  });
  const pages = [newPage, oldPage, english.page];
  const env = {
    rules,
    english,
    lang: "vi-vn",
    placeName: core.placeNameState(pages, () => false, false),
    filterIds: core.filterIdsOf(pages),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  return core.editorView({
    env,
    analysis,
    draftPage: newPage,
    basePage: oldPage,
    staff: {},
    english,
    checklist: null,
    specialLore: false
  });
}

function editRowBySection(rows, section) {
  return (rows || []).find((row) => row.rule?.sections?.[0] === section);
}

function assertMainBreakdown(rows) {
  assert.equal(rows.length, 4);
  assert.equal(rows.some((row) => row.rule?.id === "base.edit"), false);

  const properties = rows.find((row) => row.rule?.id === "2.2/quests/properties");
  assert.ok(properties, "properties row must exist");
  assert.equal(properties.quantity, 1);
  assert.equal(properties.reward.min, 50);
  assert.equal(properties.reward.max, 50);
  assert.equal(properties.localization.min, 30);
  assert.equal(properties.localization.max, 30);

  const rewards = editRowBySection(rows, "Rewards (for quest chapters)");
  assert.ok(rewards, "rewards row must exist");
  assert.equal(rewards.quantity, 1);
  assert.equal(rewards.reward.min, 10);
  assert.equal(rewards.reward.max, 10);
  assert.equal(rewards.localization.min, 5);
  assert.equal(rewards.localization.max, 5);

  const characters = editRowBySection(rows, "related characters");
  assert.ok(characters, "related characters row must exist");
  assert.equal(characters.quantity, 1);
  assert.equal(characters.reward.min, 20);
  assert.equal(characters.localization.min, 10);

  const npcs = editRowBySection(rows, "related npcs");
  assert.ok(npcs, "related npcs row must exist");
  assert.equal(npcs.quantity, 1);
  assert.equal(npcs.reward.min, 20);
  assert.equal(npcs.localization.min, 10);
}

test("vi-vn quest information module 10171 scores 100 in audit diff", () => {
  const view = auditViewFor(MAIN_HTML);
  const row = view.rows.find((item) => String(item.id) === MODULE_ID);
  assert.ok(row, "quest information module row must exist");
  assert.equal(row.suggested, 100);
  assert.equal(row.localization, 55);
  assertMainBreakdown(row.editRows);
  assert.equal((view.sectionFlags || []).length, 0);
  assert.equal(
    (view.warnings || []).some((warning) => /unrecognised|unrecognized/i.test(String(warning))),
    false
  );
});

test("vi-vn quest information module 10171 scores 100 in editor view", () => {
  const view = editorViewFor(MAIN_HTML);
  const item = (view.modules || []).find((entry) => String(entry.module?.id) === MODULE_ID);
  assert.ok(item, "quest information module must be present in editor view");
  assert.equal(item.module?.titleEn, "quest information");
  assert.equal(item.min, 100);
  assert.equal(item.locMin, 55);
  assert.equal(view.totalMin, 100);
  assertMainBreakdown(item.rows);
  assert.equal((view.sectionFlags || []).length, 0);
  assert.equal(
    (view.warnings || []).some((warning) => /unrecognised|unrecognized/i.test(String(warning))),
    false
  );
});

test("vi-vn quest information rewards count real rows only", () => {
  const two = auditViewFor(REWARDS_TWO_HTML).rows.find((item) => String(item.id) === MODULE_ID);
  assert.ok(two, "quest information module row must exist");
  assert.equal(two.suggested, 110);
  const twoRewards = editRowBySection(two.editRows, "Rewards (for quest chapters)");
  assert.ok(twoRewards, "rewards row must exist");
  assert.equal(twoRewards.quantity, 2);
  assert.equal(twoRewards.reward.min, 20);
  assert.equal(twoRewards.localization.min, 10);

  const empty = auditViewFor(REWARDS_EMPTY_HTML).rows.find((item) => String(item.id) === MODULE_ID);
  assert.ok(empty, "quest information module row must exist");
  assert.equal(empty.suggested, 90);
  assert.equal(empty.localization, 50);
  assert.equal(empty.editRows.length, 3);
  assert.equal(editRowBySection(empty.editRows, "Rewards (for quest chapters)"), undefined);
});

test("vi-vn quest information module 10171 first-fill scores the same 100", () => {
  const view = auditViewFor(MAIN_HTML, {
    compare: null,
    oldPage: {
      id: ENTRY_ID,
      name: "Đêm Đông, Quý Cô Và Tiệc Trà",
      desc: "",
      version: "0",
      menu_name: "Secret Tsarist Assignment",
      modules: []
    }
  });
  const row = view.rows.find((item) => String(item.id) === MODULE_ID);
  assert.ok(row, "quest information module row must exist");
  assert.equal(row.suggested, 100);
  assert.equal(row.localization, 55);
  assertMainBreakdown(row.editRows);
  assert.equal((view.sectionFlags || []).length, 0);
});
