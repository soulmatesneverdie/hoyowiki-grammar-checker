import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "2684";

function table(rowText) {
  return `<table><tbody><tr><td><p>${rowText}</p></td></tr></tbody></table>`;
}
function conversionTable() {
  return "<table><tbody><tr><th>Produit</th><th>Matériaux de conversion</th></tr><tr><td><p>Teinture.</p></td><td><p>Matériau.</p></td></tr></tbody></table>";
}
function resourcePage(modules) {
  return {
    id: ENTRY_ID,
    name: "Guide de l'Admonestation",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Produits de Teyvat",
    modules
  };
}
function customizeModule(id, name, html) {
  return {
    id,
    name,
    components: [{ component_id: "customize", data: JSON.stringify({ data: html }) }]
  };
}

const SOURCE_HTML =
  "<h3>Carte interactive</h3>" + table("Carte.") +
  "<h3>Synthèse</h3>" + table("Transmutation.") +
  "<h3>Autre source</h3>" + table("Autre.");
const USAGE_HTML =
  "<h3>Élévation de personnage</h3>" + table("Élévation.") +
  "<h3>Synthèse</h3>" + table("Transmutation.");
const OTHER_HTML = "<h3>Matériaux liés</h3>" + table("Matériaux.");
const BUTIN_HTML = "<h3>Butin de</h3>" + table("Butin.");
const TALENT_HTML = "<h3>Élévation d'aptitudes</h3>" + table("Élévation d'aptitudes.");
const TEINTURES_HTML =
  "<h3>Préparation</h3>" + table("Plat.") +
  "<h3>Teintures</h3>" + conversionTable();

const DEFAULT_SCORES = [
  { type: "FirstTimeEditing", score: "0", min_score: "20", max_score: "500" },
  { type: "ErrorCorrection", score: "0", min_score: "10", max_score: "10" },
  { type: "UnpublishedContent", score: "0", min_score: "50", max_score: "100" },
  { type: "Non", score: "0", min_score: "0", max_score: "0" },
  { type: "AddNewContent", score: "0", min_score: "10", max_score: "500" }
];

function frResourceAudit({ sourceHtml, usageHtml, otherHtml, filterId = null }) {
  const { core } = coreWindow("fr-fr");
  const rules = rulesFor(core, {});
  const newPage = resourcePage([
    customizeModule("41", "Source", sourceHtml),
    customizeModule("10145", "Utilité", usageHtml),
    customizeModule("10146", "Autres", otherHtml)
  ]);
  const oldPage = resourcePage([
    customizeModule("41", "", ""),
    customizeModule("10145", "", ""),
    customizeModule("10146", "", "")
  ]);
  if (filterId) {
    const filterValues = {
      resource_type: {
        key: null,
        value_types: [{ id: filterId, value: "Ingrédient" }],
        values: []
      }
    };
    newPage.filter_values = filterValues;
    oldPage.filter_values = filterValues;
  }
  const englishPage = {
    id: ENTRY_ID,
    name: "Guide to Admonition",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Teyvat's Resources",
    modules: [
      customizeModule("41", "Properties", ""),
      customizeModule("10145", "", ""),
      customizeModule("10146", "", "")
    ]
  };
  const english = core.englishReference(englishPage);
  const pages = [newPage, english.page];
  const env = {
    rules,
    english,
    lang: "fr-fr",
    placeName: core.placeNameState(pages, () => false, false),
    filterIds: core.filterIdsOf(pages),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  return core.auditView({
    env,
    data: {
      auditId: "test-fr-resources",
      entryId: ENTRY_ID,
      lang: "fr-fr",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        { module_id: "41", module_name: "Properties", default_scores: DEFAULT_SCORES },
        { module_id: "10145", module_name: "Utility", default_scores: DEFAULT_SCORES },
        { module_id: "10146", module_name: "Other", default_scores: DEFAULT_SCORES }
      ]
    },
    english,
    englishKey: ENTRY_ID,
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    compare: "diff"
  });
}

test("fr-fr resource sections Synthèse, Autre source and Matériaux liés are scored", () => {
  const view = frResourceAudit({
    sourceHtml: SOURCE_HTML,
    usageHtml: USAGE_HTML,
    otherHtml: OTHER_HTML
  });
  const byId = new Map(view.rows.map((row) => [String(row.id), row]));
  // Location 20 + Transmutation 20 (Autre source without cells yields no row)
  assert.equal(byId.get("41")?.suggested, 40);
  assert.equal(byId.get("10145")?.suggested, 40);
  assert.equal(byId.get("10146")?.suggested, 20);
  assert.equal((view.sectionFlags || []).length, 0);
});

test("fr-fr resource sections Butin de and Élévation d'aptitudes are scored", () => {
  const view = frResourceAudit({
    sourceHtml: BUTIN_HTML,
    usageHtml: TALENT_HTML,
    otherHtml: ""
  });
  const byId = new Map(view.rows.map((row) => [String(row.id), row]));
  assert.equal(byId.get("41")?.suggested, 20);
  assert.equal(byId.get("10145")?.suggested, 20);
  assert.equal((view.sectionFlags || []).length, 0);
});

test("fr-fr resource sections Préparation and Teintures are scored", () => {
  const view = frResourceAudit({
    sourceHtml: "",
    usageHtml: TEINTURES_HTML,
    otherHtml: "",
    filterId: "4217"
  });
  const mod = view.rows.find((row) => String(row.id) === "10145");
  assert.ok(mod, "module 10145 row must exist");
  assert.equal(mod.suggested, 30);
  assert.equal(mod.localization, 20);
  assert.equal(view.total, 30);
  assert.equal(mod.editRows?.length, 2);
  assert.equal(mod.editRows[0].rule?.id, "resource-cooking-ingredient-0");
  assert.equal(mod.editRows[0].rule?.sections?.[0], "Cooking (1 tables)");
  assert.equal(mod.editRows[0].quantity, 1);
  assert.equal(mod.editRows[0].reward?.min, 10);
  assert.equal(mod.editRows[0].reward?.max, 10);
  assert.equal(mod.editRows[0].localization?.min, 10);
  assert.equal(mod.editRows[0].localization?.max, 10);
  assert.equal(mod.editRows[1].rule?.id, "resource-transmute-1");
  assert.equal(mod.editRows[1].rule?.sections?.[0], "Transmutation");
  assert.equal(mod.editRows[1].quantity, 1);
  assert.equal(mod.editRows[1].reward?.min, 20);
  assert.equal(mod.editRows[1].reward?.max, 20);
  assert.equal(mod.editRows[1].localization?.min, 10);
  assert.equal(mod.editRows[1].localization?.max, 10);
  assert.equal(mod.editRows[1].rule?.reward?.variants?.[0]?.unit, "table");
  assert.equal(mod.editRows[1].rule?.reward?.variants?.[0]?.min, 20);
  assert.equal(mod.editRows[1].rule?.reward?.variants?.[0]?.max, 20);
  assert.equal(mod.editRows[1].rule?.localization?.variants?.[0]?.unit, "table");
  assert.equal(mod.editRows[1].rule?.localization?.variants?.[0]?.min, 10);
  assert.equal(mod.editRows[1].rule?.localization?.variants?.[0]?.max, 10);
  assert.equal((view.sectionFlags || []).length, 0);
});
