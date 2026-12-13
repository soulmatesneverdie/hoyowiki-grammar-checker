import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "8913";

function dialogue(title, text) {
  return { title, desc: `<p><strong>Limppu</strong> ${text}</p>` };
}
function storyPage(entries) {
  return {
    id: ENTRY_ID,
    name: "Limppu",
    desc: "<p>Mô tả.</p>",
    version: "2",
    menu_name: "Thư Viện NPC",
    modules: [
      {
        id: "24",
        name: entries.length ? "Câu Chuyện" : "",
        components: [
          { component_id: "story", data: JSON.stringify({ list: entries }) }
        ]
      }
    ]
  };
}

test("vi-vn NPC dialogue story module scores flat 100", () => {
  const { core } = coreWindow("vi-vn");
  const rules = rulesFor(core, {});
  const newPage = storyPage([
    dialogue("Chào Hỏi", "Cô/Cậu muốn mua gì?"),
    dialogue("Cửa Hàng", "Để tôi xem..."),
    dialogue("Về Thị Trấn Nasha", "Thị trấn là nhà của tôi."),
    dialogue("Tạm Biệt", "Hẹn gặp lại!")
  ]);
  const oldPage = storyPage([]);
  const englishPage = {
    id: ENTRY_ID,
    name: "Limppu",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "NPC Archive",
    modules: [
      {
        id: "24",
        name: "Description",
        components: [{ component_id: "story", data: JSON.stringify({ list: [] }) }]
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
      auditId: "test-vi-npc-dialogue",
      entryId: ENTRY_ID,
      lang: "vi-vn",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "24",
          module_name: "Description",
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
  const row = view.rows.find((item) => String(item.id) === "24");
  assert.ok(row, "dialogue module row must exist");
  assert.equal(row.suggested, 100);
});
