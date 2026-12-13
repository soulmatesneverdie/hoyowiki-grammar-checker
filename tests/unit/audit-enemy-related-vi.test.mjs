import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "11422";

function entryCell(name, epid) {
  return `<td><p><custom-entry name="${name}" epid="${epid}" menuid="7"></custom-entry></p></td>`;
}
function enemyPage(html) {
  return {
    id: ENTRY_ID,
    name: "Thợ Săn Sói Hú",
    desc: "<p>Mô tả.</p>",
    version: "2",
    menu_name: "Kẻ Địch Và Ma Vật",
    modules: [
      {
        id: "37",
        name: html ? "Thông Tin Thảo Phạt" : "",
        components: [
          { component_id: "customize", data: JSON.stringify({ data: html }) }
        ]
      }
    ]
  };
}

const NEW_HTML =
  "<h3>Bạo Đồ Volkodlak</h3>" +
  "<p>Vị trí: Trong số các fae của Snezhnaya.</p>" +
  "<table><tbody>" +
  "<tr><td><p>Текст про Volkodlak.</p></td></tr>" +
  `<tr>${entryCell("Волкодлак-метатель", 11414)}${entryCell("Волкодлак-громила", 11415)}</tr>` +
  `<tr>${entryCell("Mora", 757)}${entryCell("Thể Tăng Sinh Trầm Tích", 11375)}</tr>` +
  "</tbody></table>";

test("vi-vn enemy Volkodlak entry table counts as Related Entries rows", () => {
  const { core } = coreWindow("vi-vn");
  const rules = rulesFor(core, {});
  const newPage = enemyPage(NEW_HTML);
  const oldPage = enemyPage("");
  const englishPage = {
    id: ENTRY_ID,
    name: "Voywolf Hunter",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Enemies and Monsters",
    modules: [
      {
        id: "37",
        name: "Properties",
        components: [
          {
            component_id: "customize",
            data: JSON.stringify({
              data:
                "<h3>Interactive Map</h3>" +
                "<table><tbody><tr><td><p>Map.</p></td></tr></tbody></table>"
            })
          }
        ]
      }
    ]
  };
  const english = core.englishReference(englishPage);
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
  const view = core.auditView({
    env,
    data: {
      auditId: "test-vi-enemy-related",
      entryId: ENTRY_ID,
      lang: "vi-vn",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "37",
          module_name: "Properties",
          default_scores: [
            { type: "FirstTimeEditing", score: "0", min_score: "20", max_score: "500" },
            { type: "ErrorCorrection", score: "0", min_score: "10", max_score: "10" },
            { type: "UnpublishedContent", score: "0", min_score: "50", max_score: "100" },
            { type: "Non", score: "0", min_score: "0", max_score: "0" },
            { type: "AddNewContent", score: "0", min_score: "10", max_score: "500" }
          ]
        }
      ]
    },
    english,
    englishKey: ENTRY_ID,
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    compare: "diff"
  });
  const row = view.rows.find((item) => String(item.id) === "37");
  assert.ok(row, "properties module row must exist");
  // 2 functional (linked) rows x 20 as Related Entries
  assert.equal(row.suggested, 40);
  assert.equal(row.editRows?.[0]?.rule?.id, "enemy-related");
});
