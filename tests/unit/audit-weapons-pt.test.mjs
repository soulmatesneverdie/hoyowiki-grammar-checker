import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "2042";

function bannerTable() {
  return "<table><tbody><tr><td><p>Banner.</p></td></tr></tbody></table>";
}
function mediaTable() {
  return (
    "<table><tbody><tr><td><img src=\"https://example.com/a.png\">" +
    "<p>01/01/2026 Anúncio das orações com texto suficiente para contar como mídia.</p>" +
    "<a href=\"https://example.com/post\">Post</a></td></tr></tbody></table>"
  );
}
function weaponPage(propertiesHtml, newsHtml) {
  return {
    id: ENTRY_ID,
    name: "Segadeira da Chuva",
    desc: "<p>Descrição.</p>",
    version: "2",
    menu_name: "Arma",
    modules: [
      {
        id: "39",
        name: propertiesHtml ? "Propriedades" : "",
        components: [
          { component_id: "customize", data: JSON.stringify({ data: propertiesHtml }) }
        ]
      },
      {
        id: "10144",
        name: newsHtml ? "Notícias" : "",
        components: [
          { component_id: "customize", data: JSON.stringify({ data: newsHtml }) }
        ]
      }
    ]
  };
}

const PROPERTIES_HTML =
  "<h3>Origem</h3>" +
  "<h4>Oração de Evento de Arma</h4>" + bannerTable() + bannerTable() +
  "<h4>Registro de Oração</h4>" + bannerTable() +
  "<h4>Oração Comum</h4>" + bannerTable();
const NEWS_HTML =
  "<h3>Anúncios das Orações</h3>" +
  "<h4>Anúncio Oração Comum</h4>" + mediaTable() +
  "<h4>Anúncio das Orações da Versão 4.1</h4>" + mediaTable() +
  "<h4>Anúncio das Orações da Versão 4.6</h4>" + mediaTable();

const DEFAULT_SCORES = [
  { type: "FirstTimeEditing", score: "0", min_score: "20", max_score: "500" },
  { type: "ErrorCorrection", score: "0", min_score: "10", max_score: "10" },
  { type: "UnpublishedContent", score: "0", min_score: "50", max_score: "100" },
  { type: "Non", score: "0", min_score: "0", max_score: "0" },
  { type: "AddNewContent", score: "0", min_score: "10", max_score: "500" }
];

test("pt-pt weapon Origem banners and Notícias media are scored", () => {
  const { core } = coreWindow("pt-pt");
  const rules = rulesFor(core, {});
  const newPage = weaponPage(PROPERTIES_HTML, NEWS_HTML);
  const oldPage = weaponPage("", "");
  const englishPage = {
    id: ENTRY_ID,
    name: "Rainslasher",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Weapons",
    modules: [
      {
        id: "39",
        name: "Properties",
        components: [{ component_id: "customize", data: JSON.stringify({ data: "" }) }]
      },
      {
        id: "10144",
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
      auditId: "test-pt-weapons",
      entryId: ENTRY_ID,
      lang: "pt-pt",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        { module_id: "39", module_name: "Properties", default_scores: DEFAULT_SCORES },
        { module_id: "10144", module_name: "Media", default_scores: DEFAULT_SCORES }
      ]
    },
    english,
    englishKey: ENTRY_ID,
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    compare: "diff"
  });
  const properties = view.rows.find((row) => String(row.id) === "39");
  const news = view.rows.find((row) => String(row.id) === "10144");
  assert.ok(properties, "properties module row must exist");
  assert.ok(news, "news module row must exist");
  // Source flat 20 + 4 banner tables x 50
  assert.equal(properties.suggested, 220);
  // 3 prayer-announcement media entries x 50
  assert.equal(news.suggested, 150);
});
