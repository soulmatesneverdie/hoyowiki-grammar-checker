import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "8847";

function moduleOf(id, name, html) {
  return {
    id,
    name,
    components: [{ component_id: "customize", data: JSON.stringify({ data: html }) }]
  };
}
function questPage(modules) {
  return {
    id: ENTRY_ID,
    name: "Echoes of an Unfinished Past",
    desc: "",
    version: "2",
    menu_name: "World Quests",
    modules
  };
}

const DEFAULT_SCORES = [
  { type: "FirstTimeEditing", score: "0", min_score: "20", max_score: "500" },
  { type: "ErrorCorrection", score: "0", min_score: "10", max_score: "10" },
  { type: "UnpublishedContent", score: "0", min_score: "50", max_score: "100" },
  { type: "Non", score: "0", min_score: "0", max_score: "0" },
  { type: "AddNewContent", score: "0", min_score: "10", max_score: "500" }
];

test("quest checklist localization is whole-article reward besides dialogue", () => {
  const { core } = coreWindow("en-us");
  const rules = rulesFor(core, {
    translationChecklist: {
      by_entry: {
        [ENTRY_ID]: [
          {
            sheet: "World Quests",
            kind: "quest",
            scope: "dialogue",
            group: "Nod-Krai",
            name: "Echoes of an Unfinished Past",
            entry_id: 8847,
            localization: 670,
            dialogue: 720
          }
        ]
      }
    }
  });
  const newPage = questPage([
    moduleOf("131", "Quest Information", "<h3>Properties</h3><table><tbody><tr><td>Unlock.</td></tr></tbody></table>"),
    moduleOf(
      "132",
      "Walkthrough",
      "<h3>Walkthrough</h3><table><tbody><tr><td>Step 1.</td></tr><tr><td>Step 2.</td></tr><tr><td>Step 3.</td></tr></tbody></table>"
    ),
    moduleOf("133", "Dialogue", "<p><strong>NPC:</strong> Hello.</p>")
  ]);
  const oldPage = questPage([
    moduleOf("131", "", ""),
    moduleOf("132", "", ""),
    moduleOf("133", "", "")
  ]);
  const env = {
    rules,
    english: null,
    lang: "en-us",
    placeName: "unknown",
    filterIds: new Set(),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  const view = core.auditView({
    env,
    data: {
      auditId: "test-quest-localization",
      entryId: ENTRY_ID,
      lang: "en-us",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        { module_id: "131", module_name: "Quest Information", default_scores: DEFAULT_SCORES },
        { module_id: "132", module_name: "Walkthrough", default_scores: DEFAULT_SCORES },
        { module_id: "133", module_name: "Dialogue", default_scores: DEFAULT_SCORES }
      ]
    },
    english: null,
    englishKey: "",
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    compare: "diff"
  });
  const total = view.rows.reduce((sum, row) => sum + (Number(row.suggested) || 0), 0);
  assert.equal(total, 1390);
  const whole = view.rows.find((row) => String(row.id) === "checklist-game-mechanics");
  assert.ok(whole, "whole-article checklist row must exist");
  assert.equal(whole.suggested, 1390);
});

test("quest checklist localization without dialogue amount keeps usual dialogue rows", () => {
  const { core } = coreWindow("en-us");
  const rules = rulesFor(core, {
    translationChecklist: {
      by_entry: {
        [ENTRY_ID]: [
          {
            sheet: "World Quests",
            kind: "quest",
            scope: "dialogue",
            group: "Nod-Krai",
            name: "Echoes of an Unfinished Past",
            entry_id: 8847,
            localization: 670
          }
        ]
      }
    }
  });
  const newPage = questPage([
    moduleOf("131", "Quest Information", "<h3>Properties</h3><table><tbody><tr><td>Unlock.</td></tr></tbody></table>"),
    moduleOf(
      "132",
      "Walkthrough",
      "<h3>Walkthrough</h3><table><tbody><tr><td>Step 1.</td></tr><tr><td>Step 2.</td></tr><tr><td>Step 3.</td></tr></tbody></table>"
    ),
    moduleOf("133", "Dialogue", "<p><strong>NPC:</strong> Hello.</p>")
  ]);
  const oldPage = questPage([
    moduleOf("131", "", ""),
    moduleOf("132", "", ""),
    moduleOf("133", "", "")
  ]);
  const env = {
    rules,
    english: null,
    lang: "en-us",
    placeName: "unknown",
    filterIds: new Set(),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  const view = core.auditView({
    env,
    data: {
      auditId: "test-quest-localization-without-dialogue",
      entryId: ENTRY_ID,
      lang: "en-us",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        { module_id: "131", module_name: "Quest Information", default_scores: DEFAULT_SCORES },
        { module_id: "132", module_name: "Walkthrough", default_scores: DEFAULT_SCORES },
        { module_id: "133", module_name: "Dialogue", default_scores: DEFAULT_SCORES }
      ]
    },
    english: null,
    englishKey: "",
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    compare: "diff"
  });
  const whole = view.rows.find((row) => String(row.id) === "checklist-game-mechanics");
  assert.ok(whole, "whole-article checklist row must exist");
  assert.equal(whole.suggested, 670);
  const dialogue = view.rows.find((row) => String(row.id) === "133");
  assert.ok(dialogue, "dialogue module row must exist");
  assert.equal(dialogue.suggested, 50, "usual quest-walkthrough row for module 133: one step at 50");
  assert.equal(
    view.rows.some((row) => (row.editRows || []).some((editRow) => editRow.rule && editRow.rule.id === "checklist-dialogue")),
    false,
    "no checklist-dialogue row without a checklist dialogue amount"
  );
  const total = view.rows.reduce((sum, row) => sum + (Number(row.suggested) || 0), 0);
  assert.equal(total, 720);
});
