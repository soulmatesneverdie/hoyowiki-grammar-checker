import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor, scoreArticleView } from "../helpers/core-node.mjs";

const ENTRY_ID = "13830";
const MODULE_TITLE = "Rekomendasi Artefak dan Senjata";

const entry = (name, epid, displaystyle = "card") =>
  `<custom-entry name="${name}" epid="${epid}" amount="0" displaystyle="${displaystyle}" menuid="2"></custom-entry>`;

const weaponRow = (name, epid, prefix = "") =>
  `<tr><td><p>${prefix}${entry(name, epid)}</p></td><td><p>${name} keterangan senjata.</p></td></tr>`;

const setRow = (name, epid) =>
  `<tr><td><p>${entry(name, epid)}</p></td><td><p>Keterangan efek set.</p></td></tr>`;

const comboRow = (first, second) =>
  `<tr><td><p>${entry(first.name, first.epid, first.displaystyle)}${entry(second.name, second.epid, second.displaystyle)}</p></td><td><p>Keterangan kombinasi 2+2.</p></td></tr>`;

function recommendationsHtml() {
  const weapons = Array.from({ length: 15 }, (_, index) => {
    const number = index + 1;
    return [`Senjata${String(number).padStart(2, "0")}`, String(2100 + number)];
  });
  const weaponsTable = (list, firstPrefix = "") =>
    `<table><tbody>${list.map(([name, epid], index) => weaponRow(name, epid, index === 0 ? firstPrefix : "")).join("")}</tbody></table>`;

  const sets = Array.from({ length: 6 }, (_, index) => {
    const number = index + 1;
    return [`Artefak${String(number).padStart(2, "0")}`, String(3100 + number)];
  });
  const combo = [
    { name: "Artefak07", epid: "3107" },
    { name: "Artefak08", epid: "3108" }
  ];
  const textSetsRow =
    `<tr><td><p>` +
    Array.from({ length: 10 }, (_, index) =>
      entry(`Artefak9${index}`, String(3190 + index), "text")
    ).join("") +
    `</p></td><td><p>Keterangan set teks.</p></td></tr>`;
  const setsTable =
    `<table><tbody>` +
    sets.map(([name, epid]) => setRow(name, epid)).join("") +
    comboRow(combo[0], combo[1]) +
    textSetsRow +
    `</tbody></table>`;

  return (
    "<h2>Ringkasan Talent</h2>" +
    "<p>Ringkasan talent karakter ini menjelaskan cara menggunakan talent dalam pertarungan.</p>" +
    "<h2>Rekomendasi Senjata</h2>" +
    "<h3>Senjata Bintang 5</h3>" +
    weaponsTable(weapons.slice(0, 6)) +
    "<h3>Senjata Bintang 4</h3>" +
    weaponsTable([...weapons.slice(6, 14), weapons[0]], entry("Senjata99", "2199", "text")) +
    "<h3>Senjata Bintang 3</h3>" +
    weaponsTable(weapons.slice(14)) +
    "<h2>Rekomendasi Artefak</h2>" +
    setsTable
  );
}

function indonesianPage(html) {
  return {
    id: ENTRY_ID,
    name: "Anastasya",
    desc: "<p>Deskripsi karakter.</p>",
    version: "2",
    menu_name: "Arsip Karakter",
    modules: [
      {
        id: "34",
        name: MODULE_TITLE,
        components: [{ component_id: "customize", data: JSON.stringify({ data: html }) }]
      }
    ]
  };
}

function englishPage() {
  return {
    id: ENTRY_ID,
    name: "Anastasya",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Character Archive",
    modules: [{ id: "34", name: "", components: [] }]
  };
}

function auditViewFor(newPage, oldPage) {
  const { core } = coreWindow("id-id");
  const rules = rulesFor(core, {});
  const english = core.englishReference(englishPage());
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
  return core.auditView({
    env,
    data: {
      auditId: "test-id-recommendations",
      entryId: ENTRY_ID,
      lang: "id-id",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "34",
          module_name: MODULE_TITLE,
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
}

function editorViewFor(newPage, oldPage) {
  const { core } = coreWindow("id-id");
  const rules = rulesFor(core, {});
  const english = core.englishReference(englishPage());
  const analysis = core.articleAnalysis({
    entryId: ENTRY_ID,
    page: newPage,
    english,
    caps: rules.caps,
    pageMenu: newPage.menu_name || "",
    breadcrumbMenu: () => ""
  });
  const pages = [newPage, oldPage, english.page];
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
  return core.editorView({
    env,
    analysis,
    draftPage: newPage,
    basePage: oldPage,
    staff: {},
    english,
    checklist: null,
    specialLore: false
  });
}

function assertRecommendationRows(rows, label) {
  const byId = (id) => rows.find((row) => row.rule?.id === id || row.ruleId === id);
  const talent = byId("2.2/character-archive/talent-overview");
  const weapons = byId("2.2/character-archive/weapon-recommendations");
  const sets = byId("2.2/character-archive/artifact-recommendations");
  const combos = byId("2.2/character-archive/artifact-recommendations-2-2-set");
  assert.ok(talent, `${label} talent row missing: ${JSON.stringify(rows)}`);
  assert.ok(weapons, `${label} weapon row missing: ${JSON.stringify(rows)}`);
  assert.ok(sets, `${label} artifact row missing: ${JSON.stringify(rows)}`);
  assert.ok(combos, `${label} 2+2 row missing: ${JSON.stringify(rows)}`);
  assert.equal(talent.quantity ?? talent.qty, 1);
  assert.equal(weapons.quantity ?? weapons.qty, 15);
  assert.equal(sets.quantity ?? sets.qty, 6);
  assert.equal(combos.quantity ?? combos.qty, 1);
  return { talent, weapons, sets, combos };
}

test("id-id recommendations filled from an empty module score 1180 original and 930 localization in audit diff", () => {
  const filled = recommendationsHtml();
  const view = auditViewFor(indonesianPage(filled), indonesianPage(""));
  const row = view.rows.find((item) => String(item.id) === "34");
  assert.ok(row, "recommendations module row must exist");
  assert.equal(row.nameEn, "Weapon and Artifact Recommendations");
  assert.equal(row.scoringModule?.titleEn, "Weapon and Artifact Recommendations");
  assert.equal(row.scoringModule?.recommendations?.talentOverview, true);
  assert.equal(row.scoringModule?.recommendations?.weapons.length, 15);
  assert.equal(row.scoringModule?.recommendations?.sets.length, 6);
  assert.equal(row.scoringModule?.recommendations?.combos.length, 1);
  assert.equal(row.editRows.length, 4, `recommendation rows only: ${JSON.stringify(row.editRows)}`);
  const { talent, weapons, sets, combos } = assertRecommendationRows(row.editRows, "audit");
  assert.equal(talent.reward.min, 80);
  assert.equal(talent.reward.max, 80);
  assert.equal(talent.localization.min, 60);
  assert.equal(talent.localization.max, 60);
  assert.equal(weapons.reward.min, 750);
  assert.equal(weapons.reward.max, 750);
  assert.equal(weapons.localization.min, 600);
  assert.equal(weapons.localization.max, 600);
  assert.equal(sets.reward.min, 300);
  assert.equal(sets.reward.max, 300);
  assert.equal(sets.localization.min, 240);
  assert.equal(sets.localization.max, 240);
  assert.equal(combos.reward.min, 50);
  assert.equal(combos.reward.max, 50);
  assert.equal(combos.localization.min, 30);
  assert.equal(combos.localization.max, 30);
  assert.equal(row.suggested, 1180);
  assert.equal(row.localization, 930);
  assert.ok(
    !row.editRows.some((item) => item.rule?.id === "base-edit"),
    `no base-edit row: ${JSON.stringify(row.editRows)}`
  );
  assert.ok(
    !(view.warnings || []).some((warning) => String(warning).includes(MODULE_TITLE)),
    `recommendations module must be recognised: ${(view.warnings || []).join("; ")}`
  );
});

test("id-id recommendations whole article scores the same 1180 and 930", () => {
  const filled = recommendationsHtml();
  const { snapshot } = scoreArticleView({
    id: ENTRY_ID,
    lang: "id-id",
    apis: {
      "id-id": { data: { page: indonesianPage(filled) } },
      "en-us": { data: { page: englishPage() } }
    }
  });
  const recommendationRows = snapshot.rows.filter((row) =>
    [
      "2.2/character-archive/talent-overview",
      "2.2/character-archive/weapon-recommendations",
      "2.2/character-archive/artifact-recommendations",
      "2.2/character-archive/artifact-recommendations-2-2-set"
    ].includes(row.ruleId)
  );
  assert.equal(recommendationRows.length, 4, `whole article rows: ${JSON.stringify(snapshot.rows)}`);
  const { talent, weapons, sets, combos } = assertRecommendationRows(recommendationRows, "article");
  assert.equal(talent.min, 80);
  assert.equal(talent.locMin, 60);
  assert.equal(weapons.min, 750);
  assert.equal(weapons.locMin, 600);
  assert.equal(sets.min, 300);
  assert.equal(sets.locMin, 240);
  assert.equal(combos.min, 50);
  assert.equal(combos.locMin, 30);
  assert.equal(recommendationRows.reduce((total, item) => total + item.min, 0), 1180);
  assert.equal(recommendationRows.reduce((total, item) => total + item.locMin, 0), 930);
});

test("id-id recommendations filled from empty earn 1180 in editor delta", () => {
  const filled = recommendationsHtml();
  const view = editorViewFor(indonesianPage(filled), indonesianPage(""));
  const item = view.modules.find((entryItem) => String(entryItem.module.id) === "34");
  assert.ok(item, `editor module must be present: ${JSON.stringify(view.modules)}`);
  assert.equal(item.rows.length, 4, `editor rows: ${JSON.stringify(item.rows)}`);
  assert.ok(
    !item.rows.some((row) => row.rule?.id === "base-edit"),
    `no base-edit row: ${JSON.stringify(item.rows)}`
  );
  const { talent, weapons, sets, combos } = assertRecommendationRows(item.rows, "editor");
  assert.equal(talent.quantity, 1);
  assert.equal(talent.reward.min, 80);
  assert.equal(talent.localization.min, 60);
  assert.equal(weapons.quantity, 15);
  assert.equal(weapons.reward.min, 750);
  assert.equal(weapons.localization.min, 600);
  assert.equal(sets.quantity, 6);
  assert.equal(sets.reward.min, 300);
  assert.equal(sets.localization.min, 240);
  assert.equal(combos.quantity, 1);
  assert.equal(combos.reward.min, 50);
  assert.equal(combos.localization.min, 30);
  assert.equal(view.totalMin, 1180);
  assert.equal(view.localizationMin, 930);
});

test("id-id unchanged recommendations earn nothing in editor delta", () => {
  const filled = recommendationsHtml();
  const view = editorViewFor(indonesianPage(filled), indonesianPage(filled));
  assert.equal(view.modules.length, 0, `unchanged editor modules: ${JSON.stringify(view.modules)}`);
  assert.equal(view.totalMin, 0);
  assert.equal(view.localizationMin, 0);
});
