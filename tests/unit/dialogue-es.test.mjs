import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "8426";

function customizePage(name, html, menuName) {
  return {
    id: ENTRY_ID,
    name,
    desc: "<p>Descripción.</p>",
    version: "2",
    menu_name: menuName,
    modules: [
      {
        id: "139",
        name: html ? "Diálogo" : "",
        components: [{ component_id: "customize", data: JSON.stringify({ data: html }) }]
      }
    ]
  };
}

test("es-es Diálogo module gets the checklist dialogue reward", () => {
  const { core } = coreWindow("es-es");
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
            entry_id: 8426,
            localization: 170,
            dialogue: 2500
          }
        ]
      }
    }
  });
  const dialogueHtml =
    "<p><strong>Jane:</strong> Hola.<br>Texto del diálogo de la misión.</p>".repeat(20);
  const newPage = customizePage("¡Las cartas sobre la mesa!", dialogueHtml, "Misión de evento");
  const oldPage = customizePage("¡Las cartas sobre la mesa!", "", "Misión de evento");
  const englishPage = {
    ...customizePage("Cards Out! Grievances Begone", "<p>Info</p>", "Event Quests"),
    modules: [
      {
        id: "139",
        name: "Additional Information",
        components: [{ component_id: "customize", data: JSON.stringify({ data: "<p>Info</p>" }) }]
      }
    ]
  };
  const english = core.englishReference(englishPage);
  const pages = [newPage, english.page];
  const env = {
    rules,
    english,
    lang: "es-es",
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
      auditId: "test-es-dialogue",
      entryId: ENTRY_ID,
      lang: "es-es",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "139",
          module_name: "Dialogue",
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
  const row = view.rows.find((item) => String(item.id) === "139");
  assert.ok(row, "dialogue module row must exist");
  assert.equal(row.suggested, 2500);
  assert.ok(
    !view.warnings.some(
      (warning) =>
        warning.includes("Dialogue checklist amount not applied") ||
        warning.includes("Диалоговая сумма")
    ),
    `recognised dialogue must not warn, got: ${view.warnings.join(" | ")}`
  );
});
