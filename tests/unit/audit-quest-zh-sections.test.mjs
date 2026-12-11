import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "6543";

function table(rowTexts) {
  const rows = rowTexts
    .map((text) => `<tr><td><p>${text}</p></td></tr>`)
    .join("");
  return `<table><tbody>${rows}</tbody></table>`;
}
function questPage(html) {
  return {
    id: ENTRY_ID,
    name: "如朝露一般",
    desc: "<p>描述。</p>",
    version: "2",
    menu_name: "魔神任务",
    modules: [
      {
        id: "110",
        name: html ? "任务详情" : "",
        components: [
          { component_id: "customize", data: JSON.stringify({ data: html }) }
        ]
      }
    ]
  };
}

const NEW_HTML =
  `<h3>相关信息</h3>${table(["触发条件"])}` +
  `<h3>任务流程</h3>${table(["步骤一", "步骤二", "步骤三", "步骤四", "步骤五"])}` +
  `<h3>相关角色</h3>${table(["角色一"])}` +
  `<h3>相关NPC</h3>${table(["NPC一"])}`;

test("zh-cn quest info module scores objectives, related characters and NPCs", () => {
  const { core } = coreWindow("zh-cn");
  const rules = rulesFor(core, {});
  const newPage = questPage(NEW_HTML);
  const oldPage = questPage("");
  const englishPage = {
    id: ENTRY_ID,
    name: "As Though Morning Dew",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Archon Quests",
    modules: [
      {
        id: "110",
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
    lang: "zh-cn",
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
      auditId: "test-zh-quest-sections",
      entryId: ENTRY_ID,
      lang: "zh-cn",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "110",
          module_name: "Quest Information",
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
  const row = view.rows.find((item) => String(item.id) === "110");
  assert.ok(row, "quest info module row must exist");
  // Quest information 50 + walkthrough/objectives 50 + related characters 20 + related NPCs 20
  assert.equal(row.suggested, 140);
});
