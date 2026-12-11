import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "13747";

function auditEnemy({ lang, heading, englishHeading, moduleName, html, englishHtml }) {
  const { core } = coreWindow(lang);
  const rules = rulesFor(core, {});
  const page = (html, name) => ({
    id: ENTRY_ID,
    name: "Test Enemy",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Enemies and Monsters",
    modules: [
      {
        id: "37",
        name,
        components: [
          { component_id: "customize", data: JSON.stringify({ data: html }) }
        ]
      }
    ]
  });
  const table = "<table><tbody><tr><td><p>Text.</p></td></tr></tbody></table>";
  const newPage = page(html || `<h3>${heading}</h3>${table}`, moduleName);
  const oldPage = page("", "");
  const english = englishHtml
    ? core.englishReference(page(englishHtml, "Properties"))
    : englishHeading
      ? core.englishReference(page(`<h3>${englishHeading}</h3>${table}`, "Properties"))
      : null;
  const pages = [newPage, english && english.page].filter(Boolean);
  const env = {
    rules,
    english,
    lang,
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
      auditId: "test-enemy-sections-language",
      entryId: ENTRY_ID,
      lang,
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
    englishKey: english ? ENTRY_ID : "",
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    compare: "diff"
  });
  const row = view.rows.find((item) => String(item.id) === "37");
  assert.ok(row, "properties module row must exist");
  return { view, row };
}

test("it-it enemy Obiettivi scores as Achievements", () => {
  const { row } = auditEnemy({
    lang: "it-it",
    heading: "Obiettivi",
    englishHeading: "Achievements",
    moduleName: "Proprietà"
  });
  assert.equal(row.suggested, 20);
});

test("it-it enemy Zona sulla mappa scores as Location", () => {
  const { row } = auditEnemy({
    lang: "it-it",
    heading: "Zona sulla mappa",
    englishHeading: "Location",
    moduleName: "Proprietà"
  });
  assert.equal(row.suggested, 20);
});

test("ja-jp enemy achievements heading scores as Achievements", () => {
  const { row } = auditEnemy({
    lang: "ja-jp",
    heading: "アチーブメント",
    englishHeading: "Achievements",
    moduleName: "詳細"
  });
  assert.equal(row.suggested, 20);
});

test("ko-kr enemy Valiant Chronicles heading scores as Achievements", () => {
  const { row } = auditEnemy({
    lang: "ko-kr",
    heading: "「전설의 길」 목표",
    englishHeading: "Valiant Chronicles",
    moduleName: "상세"
  });
  assert.equal(row.suggested, 20);
});

test("unknown enemy heading falls back to the English reference heading", () => {
  const { view, row } = auditEnemy({
    lang: "it-it",
    heading: "Mistero",
    englishHeading: "Achievements",
    moduleName: "Proprietà"
  });
  assert.equal(row.suggested, 20);
  assert.equal(
    (view.sectionFlags || []).some(
      (flag) => flag.title === "Mistero" && flag.family === "Enemies and Monsters"
    ),
    false
  );
});

test("unknown enemy heading without an English reference is flagged", () => {
  const { view } = auditEnemy({
    lang: "it-it",
    heading: "Mistero",
    englishHeading: null,
    moduleName: "Proprietà"
  });
  const flag = (view.sectionFlags || []).find((item) => item.title === "Mistero");
  assert.ok(flag, "unrecognized section flag must exist");
  assert.equal(flag.family, "Enemies and Monsters");
  assert.equal(flag.module, "Proprietà");
});

test("English fallback aligns headings by level, not by total position", () => {
  const table = (text) => `<table><tbody><tr><td><p>${text}</p></td></tr></tbody></table>`;
  const localHtml =
    `<h1>Source</h1>${table("A")}` +
    `<h2>Carte interactive</h2>${table("B")}` +
    `<h3>Teyvat</h3>${table("C")}` +
    `<h1>Succès</h1>${table("D")}`;
  const englishHtml =
    `<h1>Location</h1>${table("A")}` +
    `<h3>Interactive Map</h3>${table("B")}` +
    `<h1>Tutorial</h1>${table("C")}` +
    `<h1>Achievements</h1>${table("D")}`;
  const { view, row } = auditEnemy({
    lang: "fr-fr",
    moduleName: "Propriétés",
    html: localHtml,
    englishHtml
  });
  assert.equal(row.suggested, 40);
  const flag = (view.sectionFlags || []).find((item) => item.title === "Source");
  assert.ok(flag, "the unmatched level-one heading must be flagged");
  assert.equal(flag.family, "Enemies and Monsters");
});
