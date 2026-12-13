import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "8913";

function overviewPage(html) {
  return {
    id: ENTRY_ID,
    name: "Limppu",
    desc: "<p>Mô tả.</p>",
    version: "2",
    menu_name: "Thư Viện NPC",
    modules: [
      {
        id: "68",
        name: html ? "Tổng Quan" : "",
        components: [
          { component_id: "customize", data: JSON.stringify({ data: html }) }
        ]
      }
    ]
  };
}

const NEW_HTML =
  "<p><strong>Nhiệm Vụ Liên Quan</strong></p>" +
  "<p>Thị Trấn Nasha - Kẹo Cầu Nguyệt Trăm Vị</p>" +
  "<p>Đến gần gian hàng Thị Trấn Nasha, trò chuyện với Limppu.</p>";

test("vi-vn Tổng Quan module is recognised as Overview in audit diff", () => {
  const { core } = coreWindow("vi-vn");
  const rules = rulesFor(core, {});
  const newPage = overviewPage(NEW_HTML);
  const oldPage = overviewPage("");
  const englishPage = {
    id: ENTRY_ID,
    name: "Limppu",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "NPC Archive",
    modules: [
      {
        id: "68",
        name: "",
        components: [{ component_id: "customize", data: JSON.stringify({ data: "" }) }]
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
      auditId: "test-vi-overview",
      entryId: ENTRY_ID,
      lang: "vi-vn",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "68",
          module_name: "Overview",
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
  const row = view.rows.find((item) => String(item.id) === "68");
  assert.ok(row, "overview module row must exist");
  assert.equal(row.suggested, 20);
  assert.equal(row.editRows?.[0]?.rule?.id, "overview");
});
