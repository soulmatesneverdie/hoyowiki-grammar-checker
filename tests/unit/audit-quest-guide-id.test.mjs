import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "8847";

function stepsTable(count) {
  return (
    "<table><tbody><tr><td><p><strong>Langkah</strong></p></td><td><p><strong>Panduan</strong></p></td></tr>" +
    Array.from(
      { length: count },
      (_, i) => `<tr><td><p>${i + 1}.</p></td><td><p>Langkah ${i + 1}.</p></td></tr>`
    ).join("") +
    "</tbody></table>"
  );
}
function guidePage(html) {
  return {
    id: ENTRY_ID,
    name: "Gema Masa Lalu yang Tak Terselesaikan",
    desc: "<p>Deskripsi.</p>",
    version: "2",
    menu_name: "Quest Dunia",
    modules: [
      {
        id: "132",
        name: html ? "Panduan Quest" : "",
        components: [
          { component_id: "customize", data: JSON.stringify({ data: html }) }
        ]
      }
    ]
  };
}

test("id-id Panduan Quest module scores as Quest Walkthrough", () => {
  const { core } = coreWindow("id-id");
  const rules = rulesFor(core, {});
  const newPage = guidePage(`<h3>Panduan</h3>${stepsTable(3)}`);
  const oldPage = guidePage("");
  const englishPage = {
    id: ENTRY_ID,
    name: "Echoes of an Unfinished Past",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "World Quests",
    modules: [
      {
        id: "132",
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
    lang: "id-id",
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
      auditId: "test-id-quest-guide",
      entryId: ENTRY_ID,
      lang: "id-id",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "132",
          module_name: "Walkthrough",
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
  const row = view.rows.find((item) => String(item.id) === "132");
  assert.ok(row, "quest guide module row must exist");
  assert.equal(row.editRows?.length, 1);
  assert.equal(row.editRows[0].rule?.sections?.[0], "Walkthrough");
  assert.equal(row.suggested, 150);
});
