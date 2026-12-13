import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "8913";

function entryCell(name, epid) {
  return `<td><p><custom-entry name="${name}" epid="${epid}"></custom-entry></p></td>`;
}
function shopPage(html) {
  return {
    id: ENTRY_ID,
    name: "Limppu",
    desc: "<p>Mô tả.</p>",
    version: "2",
    menu_name: "Thư Viện NPC",
    modules: [
      {
        id: "36",
        name: html ? "Cửa Hàng " : "",
        components: [
          { component_id: "customize", data: JSON.stringify({ data: html }) }
        ]
      }
    ]
  };
}

const SHOP_HTML =
  "<h3>Cửa Hàng</h3>" +
  "<h4>Nod-Krai - Thị Trấn Nasha</h4>" +
  "<table><tbody>" +
  `<tr>${entryCell("Vật phẩm 1", 1)}<td><p>10</p></td><td><p>x2500</p></td></tr>` +
  `<tr>${entryCell("Vật phẩm 2", 2)}<td><p>20</p></td><td><p>x5000</p></td></tr>` +
  "</tbody></table>";

test("vi-vn NPC Shop module uses tiered shop reward, not overview", () => {
  const { core } = coreWindow("vi-vn");
  const rules = rulesFor(core, {});
  const newPage = shopPage(SHOP_HTML);
  const oldPage = shopPage("");
  const englishPage = {
    id: ENTRY_ID,
    name: "Limppu",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "NPC Archive",
    modules: [
      {
        id: "36",
        name: "Shop",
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
      auditId: "test-vi-npc-shop",
      entryId: ENTRY_ID,
      lang: "vi-vn",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "36",
          module_name: "Shop",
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
  const row = view.rows.find((item) => String(item.id) === "36");
  assert.ok(row, "shop module row must exist");
  assert.equal(row.suggested, 50);
  assert.equal(row.editRows?.[0]?.rule?.id, "2.2/npc/shop");
});
