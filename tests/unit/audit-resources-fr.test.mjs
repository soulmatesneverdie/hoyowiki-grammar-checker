import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "2684";

function table(rowText) {
  return `<table><tbody><tr><td><p>${rowText}</p></td></tr></tbody></table>`;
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

const DEFAULT_SCORES = [
  { type: "FirstTimeEditing", score: "0", min_score: "20", max_score: "500" },
  { type: "ErrorCorrection", score: "0", min_score: "10", max_score: "10" },
  { type: "UnpublishedContent", score: "0", min_score: "50", max_score: "100" },
  { type: "Non", score: "0", min_score: "0", max_score: "0" },
  { type: "AddNewContent", score: "0", min_score: "10", max_score: "500" }
];

function frResourceAudit({ sourceHtml, usageHtml, otherHtml }) {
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
