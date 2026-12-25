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

function rewardsItemsTable(offset = 0) {
  return (
    `<table><tbody><tr>` +
    `<td><p><custom-entry name="Mora" epid="${3333 + offset}" displaystyle="card"></custom-entry></p></td>` +
    `<td><p><custom-entry name="Trí Tuệ Anh Hùng" epid="${1001 + offset}" displaystyle="card"></custom-entry></p></td>` +
    `<td><p><custom-entry name="Quặng Cường Hóa Thần Bí" epid="${1002 + offset}" displaystyle="card"></custom-entry></p></td>` +
    `</tr></tbody></table>`
  );
}

function chapterRewardsTable(chapterCount = 2) {
  const chapters = ["Первая глава", "Вторая глава"];
  const rows = chapters
    .slice(0, chapterCount)
    .map(
      (name, index) =>
        `<tr><td><p>${name}</p></td>` +
        `<td><p><custom-entry name="Mora" epid="${3333 + index}" displaystyle="card"></custom-entry></p></td></tr>`
    )
    .join("");
  return (
    `<table><tbody>` +
    `<tr><td><p>Задание</p></td><td><p>Награда</p></td></tr>` +
    rows +
    `<tr><td><p></p></td><td><p></p></td></tr>` +
    `</tbody></table>`
  );
}

function textFirstCellRewardsTable() {
  return (
    `<table><tbody><tr>` +
    `<td><p>Phần thưởng.</p></td>` +
    `<td><p><custom-entry name="Mora" epid="3333" displaystyle="card"></custom-entry></p></td>` +
    `</tr></tbody></table>`
  );
}

function questPage(html, menuName = "Secret Tsarist Assignment") {
  return {
    id: ENTRY_ID,
    name: "Đêm Đông, Quý Cô Và Tiệc Trà",
    desc: "<p>Mô tả.</p>",
    version: "2",
    menu_name: menuName,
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

function englishPage(menuName = "Secret Tsarist Assignment") {
  return {
    id: ENTRY_ID,
    name: "Winter Night, a Lady, and a Tea Party",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: menuName,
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
  rewardsItemsTable() +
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

const REWARDS_TWO_ITEMS_TABLES_HTML =
  `<h3>Điều Kiện Mở Khoá</h3>` +
  table(["Hạng mạo hiểm 28 trở lên.", "Hoàn thành nhiệm vụ trước đó."]) +
  `<h3>Phần Thưởng</h3>` +
  rewardsItemsTable() +
  rewardsItemsTable(3) +
  `<p>Thành Tựu</p>` +
  table(["Không"]) +
  `<h3>Nhân Vật Tham Gia</h3>` +
  table(["Nhân vật tham gia."]) +
  `<h3>NPC Tham Gia</h3>` +
  table(["Chayka"]);

const REWARDS_EMPTY_ITEMS_HTML =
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

const CHAPTER_REWARDS_HTML =
  `<h3>Điều Kiện Mở Khoá</h3>` +
  table(["Hạng mạo hiểm 28 trở lên.", "Hoàn thành nhiệm vụ trước đó."]) +
  `<h3>Награды дневника приключений Снежной</h3>` +
  chapterRewardsTable() +
  `<p>Thành Tựu</p>` +
  table(["Không"]) +
  `<h3>Nhân Vật Tham Gia</h3>` +
  table(["Nhân vật tham gia."]) +
  `<h3>NPC Tham Gia</h3>` +
  table(["Chayka"]);

const CHAPTER_HEADER_ONLY_HTML =
  `<h3>Điều Kiện Mở Khoá</h3>` +
  table(["Hạng mạo hiểm 28 trở lên.", "Hoàn thành nhiệm vụ trước đó."]) +
  `<h3>Награды дневника приключений Снежной</h3>` +
  chapterRewardsTable(0) +
  `<p>Thành Tựu</p>` +
  table(["Không"]) +
  `<h3>Nhân Vật Tham Gia</h3>` +
  table(["Nhân vật tham gia."]) +
  `<h3>NPC Tham Gia</h3>` +
  table(["Chayka"]);

const TEXT_FIRST_CELL_ITEMS_HTML =
  `<h3>Điều Kiện Mở Khoá</h3>` +
  table(["Hạng mạo hiểm 28 trở lên.", "Hoàn thành nhiệm vụ trước đó."]) +
  `<h3>Phần Thưởng</h3>` +
  textFirstCellRewardsTable() +
  `<p>Thành Tựu</p>` +
  table(["Không"]) +
  `<h3>Nhân Vật Tham Gia</h3>` +
  table(["Nhân vật tham gia."]) +
  `<h3>NPC Tham Gia</h3>` +
  table(["Chayka"]);

function auditViewFor(html, { compare = "diff", oldPage = null, menu = "Secret Tsarist Assignment" } = {}) {
  const { core } = coreWindow("vi-vn");
  const rules = rulesFor(core, {});
  const english = core.englishReference(englishPage(menu));
  const newPage = questPage(html, menu);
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
      oldPage: oldPage || questPage("", menu),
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

function editorViewFor(html, menu = "Secret Tsarist Assignment") {
  const { core } = coreWindow("vi-vn");
  const rules = rulesFor(core, {});
  const english = core.englishReference(englishPage(menu));
  const newPage = questPage(html, menu);
  const oldPage = questPage("", menu);
  const analysis = core.articleAnalysis({
    entryId: ENTRY_ID,
    page: newPage,
    english,
    caps: rules.caps,
    pageMenu: newPage.menu_name || "",
    breadcrumbMenu: () => "",
    menuOverride: menu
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

function assertPropertiesAndRelated(rows) {
  assert.equal(rows.some((row) => row.rule?.id === "base.edit"), false);

  const properties = rows.find((row) => row.rule?.id === "2.2/quests/properties");
  assert.ok(properties, "properties row must exist");
  assert.equal(properties.quantity, 1);
  assert.equal(properties.reward.min, 50);
  assert.equal(properties.reward.max, 50);
  assert.equal(properties.localization.min, 30);
  assert.equal(properties.localization.max, 30);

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

function assertNoRewardsBreakdown(rows) {
  assert.equal(rows.length, 3);
  assert.equal(editRowBySection(rows, "Rewards (for quest chapters)"), undefined);
  assertPropertiesAndRelated(rows);
}

function assertChapterBreakdown(rows, quantity) {
  assert.equal(rows.length, 4);
  assertPropertiesAndRelated(rows);

  const rewards = editRowBySection(rows, "Rewards (for quest chapters)");
  assert.ok(rewards, "rewards row must exist");
  assert.equal(rewards.quantity, quantity);
  assert.equal(rewards.reward.min, quantity * 10);
  assert.equal(rewards.reward.max, quantity * 10);
  assert.equal(rewards.localization.min, quantity * 5);
  assert.equal(rewards.localization.max, quantity * 5);
}

test("vi-vn quest information module 10171 scores 90 in audit diff", () => {
  const view = auditViewFor(MAIN_HTML);
  const row = view.rows.find((item) => String(item.id) === MODULE_ID);
  assert.ok(row, "quest information module row must exist");
  assert.equal(row.suggested, 90);
  assert.equal(row.localization, 50);
  assertNoRewardsBreakdown(row.editRows);
  assert.equal((view.sectionFlags || []).length, 0);
  assert.equal(
    (view.warnings || []).some((warning) => /unrecognised|unrecognized/i.test(String(warning))),
    false
  );
});

test("vi-vn quest information module 10171 scores 90 in editor view", () => {
  const view = editorViewFor(MAIN_HTML);
  const item = (view.modules || []).find((entry) => String(entry.module?.id) === MODULE_ID);
  assert.ok(item, "quest information module must be present in editor view");
  assert.equal(item.module?.titleEn, "quest information");
  assert.equal(item.min, 90);
  assert.equal(item.locMin, 50);
  assert.equal(view.totalMin, 90);
  assertNoRewardsBreakdown(item.rows);
  assert.equal((view.sectionFlags || []).length, 0);
  assert.equal(
    (view.warnings || []).some((warning) => /unrecognised|unrecognized/i.test(String(warning))),
    false
  );
});

test("vi-vn quest information first-cell text rewards rows pay as chapter rows", () => {
  const two = auditViewFor(REWARDS_TWO_HTML).rows.find((item) => String(item.id) === MODULE_ID);
  assert.ok(two, "quest information module row must exist");
  assert.equal(two.suggested, 110);
  assert.equal(two.localization, 60);
  assertChapterBreakdown(two.editRows, 2);

  const empty = auditViewFor(REWARDS_EMPTY_HTML).rows.find((item) => String(item.id) === MODULE_ID);
  assert.ok(empty, "quest information module row must exist");
  assert.equal(empty.suggested, 90);
  assert.equal(empty.localization, 50);
  assertNoRewardsBreakdown(empty.editRows);
});

test("vi-vn quest information rewards-items row with first-cell text pays as a chapter row", () => {
  const view = auditViewFor(TEXT_FIRST_CELL_ITEMS_HTML);
  const row = view.rows.find((item) => String(item.id) === MODULE_ID);
  assert.ok(row, "quest information module row must exist");
  assert.equal(row.suggested, 100);
  assert.equal(row.localization, 55);
  assertChapterBreakdown(row.editRows, 1);
});

test("vi-vn Archon Quests quest information pays nothing for a rewards-items row", () => {
  const view = auditViewFor(MAIN_HTML, { menu: "Archon Quests" });
  const row = view.rows.find((item) => String(item.id) === MODULE_ID);
  assert.ok(row, "quest information module row must exist");
  assert.equal(row.suggested, 90);
  assert.equal(row.localization, 50);
  assertNoRewardsBreakdown(row.editRows);
  assert.equal((view.sectionFlags || []).length, 0);
  assert.equal(
    (view.warnings || []).some((warning) => /unrecognised|unrecognized/i.test(String(warning))),
    false
  );

  const editor = editorViewFor(MAIN_HTML, "Archon Quests");
  const item = (editor.modules || []).find((entry) => String(entry.module?.id) === MODULE_ID);
  assert.ok(item, "quest information module must be present in editor view");
  assert.equal(item.min, 90);
  assert.equal(item.locMin, 50);
  assert.equal(editor.totalMin, 90);
  assertNoRewardsBreakdown(item.rows);
});

test("vi-vn Archon Quests quest information pays nothing for two rewards-items tables and excludes the achievement table", () => {
  const twoTables = auditViewFor(REWARDS_TWO_ITEMS_TABLES_HTML, { menu: "Archon Quests" })
    .rows.find((item) => String(item.id) === MODULE_ID);
  assert.ok(twoTables, "quest information module row must exist");
  assert.equal(twoTables.suggested, 90);
  assert.equal(twoTables.localization, 50);
  assertNoRewardsBreakdown(twoTables.editRows);

  const emptyItems = auditViewFor(REWARDS_EMPTY_ITEMS_HTML, { menu: "Archon Quests" })
    .rows.find((item) => String(item.id) === MODULE_ID);
  assert.ok(emptyItems, "quest information module row must exist");
  assert.equal(emptyItems.suggested, 90);
  assert.equal(emptyItems.localization, 50);
  assertNoRewardsBreakdown(emptyItems.editRows);
});

test("vi-vn World Quests quest information pays two chapter rewards rows", () => {
  const view = auditViewFor(CHAPTER_REWARDS_HTML, { menu: "World Quests" });
  const row = view.rows.find((item) => String(item.id) === MODULE_ID);
  assert.ok(row, "quest information module row must exist");
  assert.equal(row.suggested, 110);
  assert.equal(row.localization, 60);
  assertChapterBreakdown(row.editRows, 2);
  assert.equal((view.sectionFlags || []).length, 0);
  assert.equal(
    (view.warnings || []).some((warning) => /unrecognised|unrecognized/i.test(String(warning))),
    false
  );

  const editor = editorViewFor(CHAPTER_REWARDS_HTML, "World Quests");
  const item = (editor.modules || []).find((entry) => String(entry.module?.id) === MODULE_ID);
  assert.ok(item, "quest information module must be present in editor view");
  assert.equal(item.min, 110);
  assert.equal(item.locMin, 60);
  assert.equal(editor.totalMin, 110);
  assertChapterBreakdown(item.rows, 2);

  const headerOnly = auditViewFor(CHAPTER_HEADER_ONLY_HTML, { menu: "World Quests" })
    .rows.find((entry) => String(entry.id) === MODULE_ID);
  assert.ok(headerOnly, "quest information module row must exist");
  assert.equal(headerOnly.suggested, 90);
  assert.equal(headerOnly.localization, 50);
  assertNoRewardsBreakdown(headerOnly.editRows);
});

test("vi-vn quest information module 10171 first-fill scores the same 90", () => {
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
  assert.equal(row.suggested, 90);
  assert.equal(row.localization, 50);
  assertNoRewardsBreakdown(row.editRows);
  assert.equal((view.sectionFlags || []).length, 0);
});
