import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "3797";

function entryCell(name, epid) {
  return `<td><p><custom-entry name="${name}" epid="${epid}"></custom-entry></p></td>`;
}
function linkedTable(rows) {
  return `<table><tbody>${rows}</tbody></table>`;
}
function rowOf(names, start) {
  return `<tr>${names.map((name, index) => entryCell(name, start + index)).join("")}</tr>`;
}
function overviewPage(sectionsHtml) {
  return {
    id: ENTRY_ID,
    name: "璃月",
    desc: "<p>描述。</p>",
    version: "2",
    menu_name: "国度",
    modules: [
      {
        id: "76",
        name: "总览",
        components: [
          { component_id: "customize", data: JSON.stringify({ data: sectionsHtml }) }
        ]
      }
    ]
  };
}

const OLD_HTML =
  `<h2>角色</h2>${linkedTable(rowOf(["A", "B", "C"], 1) + rowOf(["D"], 4))}` +
  `<h2>位置</h2>${linkedTable(rowOf(["E", "F"], 5))}` +
  `<h2>任务</h2><h3>魔神任务</h3>${linkedTable(rowOf(["G"], 7))}`;
const NEW_HTML =
  `<h2>角色</h2>${linkedTable(rowOf(["A", "B", "C"], 1) + rowOf(["D", "H"], 4) + rowOf(["I"], 8))}` +
  `<h2>位置</h2>${linkedTable(rowOf(["E", "F"], 5))}` +
  `<h2>任务</h2><h3>魔神任务</h3>${linkedTable(rowOf(["G"], 7) + rowOf(["J"], 9))}`;

test("zh-cn Nations overview module scores linked-row gain in audit diff", () => {
  const { core } = coreWindow("zh-cn");
  const rules = rulesFor(core, {});
  const newPage = overviewPage(NEW_HTML);
  const oldPage = overviewPage(OLD_HTML);
  const englishPage = {
    id: ENTRY_ID,
    name: "Liyue",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Nations",
    modules: [
      {
        id: "76",
        name: "Overview",
        components: [
          { component_id: "customize", data: JSON.stringify({ data: NEW_HTML }) }
        ]
      }
    ]
  };
  const english = core.englishReference(englishPage);
  const pages = [newPage, english.page];
  const env = {
    rules,
    english,
    lang: "zh-cn",
    placeName: core.placeNameState(pages, () => false, false),
    filterIds: core.filterIdsOf(pages),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  const gain =
    core.extractContent(newPage.modules[0]).linkedRows -
    core.extractContent(oldPage.modules[0]).linkedRows;
  assert.ok(gain > 0, "fixture must add linked rows");
  const view = core.auditView({
    env,
    data: {
      auditId: "test-zh-overview",
      entryId: ENTRY_ID,
      lang: "zh-cn",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "76",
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
  const row = view.rows.find((item) => String(item.id) === "76");
  assert.ok(row, "overview module row must exist");
  assert.equal(row.suggested, gain * 20);
});
