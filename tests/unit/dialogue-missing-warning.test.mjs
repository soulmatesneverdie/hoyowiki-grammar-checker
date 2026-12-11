import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "8427";

test("unrecognised dialogue module warns that the checklist dialogue amount was not applied", () => {
  const { core } = coreWindow("ru-ru");
  const rules = rulesFor(core, {
    translationChecklist: {
      by_entry: {
        [ENTRY_ID]: [
          {
            sheet: "Event Quests",
            kind: "quest",
            scope: "dialogue",
            group: "",
            name: "Cards Out! Grievances Begone",
            entry_id: 8427,
            localization: 170,
            dialogue: 2500
          }
        ]
      }
    }
  });
  const newPage = {
    id: ENTRY_ID,
    name: "Cards Out! Grievances Begone",
    desc: "<p>Описание.</p>",
    version: "2",
    menu_name: "Event Quests",
    modules: [
      {
        id: "139",
        name: "Notes",
        components: [
          {
            component_id: "customize",
            data: JSON.stringify({ data: "<p>Some notes text for this article.</p>".repeat(20) })
          }
        ]
      }
    ]
  };
  const oldPage = { ...newPage, desc: "", modules: [], version: "0" };
  const env = {
    rules,
    english: null,
    lang: "ru-ru",
    placeName: core.placeNameState([newPage], () => false, false),
    filterIds: core.filterIdsOf([newPage]),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  const view = core.auditView({
    env,
    data: {
      auditId: "test-dialogue-missing-warning",
      entryId: ENTRY_ID,
      lang: "ru-ru",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "139",
          module_name: "Notes",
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
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    compare: "diff"
  });
  assert.ok(
    view.warnings.some((warning) => warning.includes("Диалоговая сумма") && warning.includes("2500")),
    `expected dialogue warning, got: ${view.warnings.join(" | ")}`
  );
  assert.ok(
    view.warnings.includes(
      "Диалоговая сумма чек-листа не применена: диалоговый раздел не распознан: 2500"
    ),
    `expected exact dialogue warning, got: ${view.warnings.join(" | ")}`
  );
});
