import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "7744";
const MODULE_ID = "10088";

const CHECKLIST = {
  translationChecklist: {
    by_entry: {
      [ENTRY_ID]: [
        { dialogue: 100, entry_id: 7744, group: "", kind: "anecdote", name: "Fischl: Mage", notes: "Fischl: Mage", scope: "dialogue", sheet: "Anecdotes" },
        { dialogue: 130, entry_id: 7744, group: "", kind: "anecdote", name: "Fischl: Moment of Fate", notes: "Fischl: Moment of Fate", scope: "dialogue", sheet: "Anecdotes" },
        { dialogue: 220, entry_id: 7744, group: "", kind: "anecdote", name: "Fischl: Revisions", notes: "Fischl: Revisions", scope: "dialogue", sheet: "Anecdotes" }
      ]
    }
  }
};

const label = (text) => `<p><strong>${text}</strong></p>`;

const infoTable = () =>
  `<table><tbody>` +
  `<tr><td><p>Requisiti di sblocco</p></td><td><p>Grado Avventura pari o superiore a 28</p></td></tr>` +
  `<tr><td><p>Ricompense</p></td><td><p>Timbro del ricordo</p></td></tr>` +
  `<tr><td><p>Versione di rilascio</p></td><td><p>5.4</p></td></tr>` +
  `<tr><td><p>Personaggi</p></td><td><p>Fischl</p></td></tr>` +
  `</tbody></table>`;

const locationTable = () =>
  `<table><tbody><tr><td><p>Biblioteca di Mondstadt</p></td></tr></tbody></table>`;

const missionTable = () =>
  `<table><tbody><tr><td><p><strong>Descrizione missione:</strong> Fischl in visita alla biblioteca.</p></td></tr></tbody></table>`;

const transcriptTable = () =>
  `<table><tbody><tr><td><p>Fischl: Parliamo dei libri.</p><p>Oz: Come desiderate, Prinzessin.</p></td></tr></tbody></table>`;

const chronicleTable = (quest) =>
  `<table><tbody><tr><td><p>${quest} La Prinzessin Fischl e il suo fedele sodale Oz sono in visita alla biblioteca.</p><p>Un incontro fortuito tra vecchi amici.</p></td></tr></tbody></table>`;

const glossaryTable = () =>
  `<table><tbody><tr><td><p>Glossario</p></td><td><p>Testo originale della missione.</p></td></tr></tbody></table>`;

function questGroup(quest, { chronicleLabel = false, glossary = false } = {}) {
  return (
    label(quest) +
    infoTable() +
    label("Luogo di partenza") +
    locationTable() +
    label("Dialoghi") +
    missionTable() +
    transcriptTable() +
    (glossary ? glossaryTable() : "") +
    (chronicleLabel ? label("Registro delle Cronache") : "") +
    chronicleTable(quest)
  );
}

const MAIN_HTML =
  questGroup("Fischl: Revisioni") +
  `<div>${questGroup("Fischl: La maga")}</div>` +
  questGroup("Fischl: L'attimo fatale", { chronicleLabel: true, glossary: true });

const SINGLE_HTML = questGroup("Fischl: Revisioni");

function ttPage(html, { name = "Cronache aneddoto: Fischl", moduleName = "Registri di viaggio" } = {}) {
  return {
    id: ENTRY_ID,
    name,
    desc: "",
    version: "1",
    menu_name: "Storie di viaggiatori",
    modules: [
      {
        id: MODULE_ID,
        name: html ? moduleName : moduleName,
        components: [
          { component_id: "customize", data: JSON.stringify({ data: html }) }
        ]
      }
    ]
  };
}

function englishPage({ moduleName = "Anthology Chapter" } = {}) {
  return {
    id: ENTRY_ID,
    name: "Anecdote Chronicles: Fischl",
    desc: "",
    version: "1",
    menu_name: "Travelers' Tales",
    modules: [
      {
        id: MODULE_ID,
        name: moduleName,
        components: [{ component_id: "customize", data: JSON.stringify({ data: "" }) }]
      }
    ]
  };
}

const DEFAULT_SCORES = [
  { type: "FirstTimeEditing", score: "0", min_score: "20", max_score: "500" },
  { type: "ErrorCorrection", score: "0", min_score: "10", max_score: "10" },
  { type: "UnpublishedContent", score: "0", min_score: "50", max_score: "100" },
  { type: "Non", score: "0", min_score: "0", max_score: "0" },
  { type: "AddNewContent", score: "0", min_score: "10", max_score: "500" }
];

function setup({ moduleName, englishModuleName } = {}) {
  const { core } = coreWindow("it-it");
  const rules = rulesFor(core, CHECKLIST);
  const english = core.englishReference(englishPage({ moduleName: englishModuleName }));
  return { core, rules, english };
}

function envFor(core, rules, english, pages) {
  return {
    rules,
    english,
    lang: "it-it",
    placeName: core.placeNameState(pages, () => false, false),
    filterIds: core.filterIdsOf(pages),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
}

function auditViewFor(html, { compare = "diff", oldPage = null, moduleName, englishModuleName } = {}) {
  const { core, rules, english } = setup({ moduleName, englishModuleName });
  const newPage = ttPage(html, { moduleName });
  const old = oldPage || ttPage("", { moduleName });
  const pages = [newPage, english.page];
  const env = envFor(core, rules, english, pages);
  return core.auditView({
    env,
    data: {
      auditId: "test-tt-anthology-it",
      entryId: ENTRY_ID,
      lang: "it-it",
      newPage,
      oldPage: old,
      audit: { audit_scores: {} },
      scores: [
        { module_id: MODULE_ID, module_name: moduleName || "Registri di viaggio", default_scores: DEFAULT_SCORES }
      ]
    },
    english,
    englishKey: ENTRY_ID,
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    compare
  });
}

function editorViewFor(html, { moduleName, englishModuleName } = {}) {
  const { core, rules, english } = setup({ moduleName, englishModuleName });
  const newPage = ttPage(html, { moduleName });
  const oldPage = ttPage("", { moduleName });
  const analysis = core.articleAnalysis({
    entryId: ENTRY_ID,
    page: newPage,
    english,
    caps: rules.caps,
    pageMenu: newPage.menu_name || "",
    breadcrumbMenu: () => "",
    menuOverride: "Travelers' Tales"
  });
  const pages = [newPage, oldPage, english.page];
  const env = envFor(core, rules, english, pages);
  return core.editorView({
    env,
    analysis,
    draftPage: newPage,
    basePage: oldPage,
    staff: {},
    english,
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    specialLore: false
  });
}

function moduleRow(view) {
  return (view.rows || []).find((row) => String(row.id) === MODULE_ID);
}

function assertAnthologyRows(rows) {
  const byId = (id) => (rows || []).find((row) => row.rule?.id === id);
  const info = byId("tt-info");
  assert.ok(info, "tt-info row must exist");
  assert.equal(info.quantity, 3);
  assert.equal(info.reward.min, 150);
  assert.equal(info.reward.max, 150);
  assert.equal(info.localization.min, 90);
  assert.equal(info.localization.max, 90);

  const location = byId("tt-location");
  assert.ok(location, "tt-location row must exist");
  assert.equal(location.quantity, 3);
  assert.equal(location.reward.min, 60);
  assert.equal(location.reward.max, 60);
  assert.equal(location.localization.min, 30);
  assert.equal(location.localization.max, 30);

  const chronicle = byId("tt-chronicle");
  assert.ok(chronicle, "tt-chronicle row must exist");
  assert.equal(chronicle.quantity, 3);
  assert.equal(chronicle.reward.min, 60);
  assert.equal(chronicle.reward.max, 60);
  assert.equal(chronicle.localization.min, 60);
  assert.equal(chronicle.localization.max, 60);

  const dialogue = byId("checklist-dialogue");
  assert.ok(dialogue, "checklist-dialogue row must exist");
  assert.equal(dialogue.reward.min, 450);
  assert.equal(dialogue.reward.max, 450);
  assert.equal(dialogue.localization.min, 450);
  assert.equal(dialogue.localization.max, 450);

  assert.equal(rows.length, 4);
  assert.equal((rows || []).some((row) => row.rule?.id === "base-edit"), false);
}

test("it-it travelers tales anthology module 10088 scores 720 in audit diff", () => {
  const view = auditViewFor(MAIN_HTML);
  const row = moduleRow(view);
  assert.ok(row, "module 10088 row must exist");
  assert.equal(row.suggested, 720);
  assert.equal(row.localization, 630);
  assertAnthologyRows(row.editRows);
  assert.equal(
    (view.warnings || []).some((warning) => /dialogueNotApplied|не применена|not applied/i.test(String(warning))),
    false,
    JSON.stringify(view.warnings)
  );
  assert.equal(
    (view.warnings || []).some((warning) => /unrecognised|unrecognized|нераспознан/i.test(String(warning)) && /Registri/.test(String(warning))),
    false,
    JSON.stringify(view.warnings)
  );
  assert.equal((view.sectionFlags || []).filter((flag) => flag.module === "Registri di viaggio").length, 0);
});

test("it-it travelers tales anthology module 10088 scores 720 in editor view", () => {
  const view = editorViewFor(MAIN_HTML);
  const item = (view.modules || []).find((entry) => String(entry.module?.id) === MODULE_ID);
  assert.ok(item, "module 10088 must be present in editor view");
  assert.equal(item.min, 720);
  assert.equal(item.max, 720);
  assert.equal(item.locMin, 630);
  assert.equal(item.locMax, 630);
  assertAnthologyRows(item.rows);
  assert.equal(
    (view.warnings || []).some((warning) => /dialogueNotApplied|не применена|not applied/i.test(String(warning))),
    false,
    JSON.stringify(view.warnings)
  );
});

test("it-it travelers tales anthology module 10088 scores 720 on first fill", () => {
  const view = auditViewFor(MAIN_HTML, {
    compare: null,
    oldPage: {
      id: ENTRY_ID,
      name: "Cronache aneddoto: Fischl",
      desc: "",
      version: "0",
      menu_name: "Storie di viaggiatori",
      modules: []
    }
  });
  const row = moduleRow(view);
  assert.ok(row, "module 10088 row must exist");
  assert.equal(row.suggested, 720);
  assert.equal(row.localization, 630);
  assertAnthologyRows(row.editRows);
  assert.equal(
    (view.warnings || []).some((warning) => /dialogueNotApplied|не применена|not applied/i.test(String(warning))),
    false,
    JSON.stringify(view.warnings)
  );
});

test("single it-it quest group does not become an anthology from one dialogue label", () => {
  const view = auditViewFor(SINGLE_HTML, { moduleName: "Dettagli", englishModuleName: "" });
  const row = moduleRow(view);
  assert.ok(row, "module 10088 row must exist");
  const ids = (row.editRows || []).map((entry) => entry.rule?.id);
  assert.equal(ids.includes("tt-info"), false, JSON.stringify(ids));
  assert.equal(ids.includes("tt-location"), false, JSON.stringify(ids));
  assert.equal(ids.includes("tt-chronicle"), false, JSON.stringify(ids));
  assert.equal(ids.includes("checklist-dialogue"), false, JSON.stringify(ids));
  assert.equal(row.suggested, 10);
  assert.equal(row.localization, 10);
  assert.equal(
    (view.warnings || []).some((warning) => /dialogueNotApplied|не применена|not applied/i.test(String(warning))),
    true,
    JSON.stringify(view.warnings)
  );
});
