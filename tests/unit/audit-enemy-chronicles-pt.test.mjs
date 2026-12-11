import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "13747";

function propertiesPage(html) {
  return {
    id: ENTRY_ID,
    name: "Porco-Espinho Antigo Metálico",
    desc: "<p>Descrição.</p>",
    version: "2",
    menu_name: "Inimigos e Monstros",
    modules: [
      {
        id: "37",
        name: html ? "Propriedades" : "",
        components: [
          { component_id: "customize", data: JSON.stringify({ data: html }) }
        ]
      }
    ]
  };
}

const NEW_HTML =
  "<h3>Localização</h3><h4>Mapa Interativo</h4>" +
  "<table><tbody><tr><td><p>Mapa.</p></td></tr></tbody></table>" +
  "<h3>Crônicas Valorosas</h3>" +
  "<table><tbody><tr><td><p>Texto das crônicas valorosas sobre esta criatura.</p></td></tr></tbody></table>";

test("pt-pt enemy Properties scores Valiant Chronicles section", () => {
  const { core } = coreWindow("pt-pt");
  const rules = rulesFor(core, {});
  const newPage = propertiesPage(NEW_HTML);
  const oldPage = propertiesPage("");
  const englishPage = {
    id: ENTRY_ID,
    name: "Ancient Ironquill",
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
              data: NEW_HTML.replaceAll("Localização", "Location")
                .replaceAll("Mapa Interativo", "Interactive Map")
                .replaceAll("Crônicas Valorosas", "Valiant Chronicles")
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
    lang: "pt-pt",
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
      auditId: "test-pt-chronicles",
      entryId: ENTRY_ID,
      lang: "pt-pt",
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
  // Location (20) + Achievements/Valiant Chronicles (20)
  assert.equal(row.suggested, 40);
});
