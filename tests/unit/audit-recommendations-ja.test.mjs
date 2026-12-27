import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor, scoreArticleView } from "../helpers/core-node.mjs";

const ENTRY_ID = "13836";
const MODULE_TITLE = "装備おすすめ";

const entry = (name, epid, displaystyle = "card") =>
  `<custom-entry name="${name}" epid="${epid}" amount="0" displaystyle="${displaystyle}" menuid="2"></custom-entry>`;

const weaponRow = (name, epid, prefix = "") =>
  `<tr><td><p>${prefix}${entry(name, epid)}</p></td><td><p>${name} の説明です。</p></td></tr>`;

const setRow = (name, epid) =>
  `<tr><td><p>${entry(name, epid)}</p></td><td><p>セット効果の説明です。</p></td></tr>`;

function mainStatsTable() {
  return (
    "<table><tbody>" +
    "<tr><td><p>攻撃力</p></td><td><p>元素マスタリー</p></td><td><p>会心率</p></td></tr>" +
    "<tr><td><p>元素チャージ効率</p></td><td><p>会心ダメージボーナス</p></td><td><p>ダメージ%</p></td></tr>" +
    "</tbody></table>"
  );
}

function recommendationsHtml() {
  const weapons = [
    ["春の水", "2101"],
    ["狼の末路", "2102"],
    ["千烈の日輪", "2103"],
    ["「スーパーアルティメット覇王魔剣」", "2104"],
    ["タイダル・シャドー", "2105"]
  ];
  const weaponTables = weapons
    .map(([name, epid], index) => {
      const prefix = index === 0 ? entry("武器99", "2199", "text") : "";
      const duplicate =
        index === weapons.length - 1 ? weaponRow(weapons[0][0], weapons[0][1]) : "";
      return `<table><tbody>${weaponRow(name, epid, prefix)}${duplicate}</tbody></table>`;
    })
    .join("");

  const sets = [
    ["千岩牢固", "3101"],
    ["炉炎溶錬の心", "3102"]
  ];
  const setsTable = `<table><tbody>${sets.map(([name, epid]) => setRow(name, epid)).join("")}</tbody></table>`;

  return (
    "<h2>概論</h2>" +
    "<p>このキャラクターの天賦の使い方を戦闘での立ち回りとともに説明します。</p>" +
    "<h3>星電導反応</h3>" +
    "<p>星電導反応が発生する条件と、その効果を説明します。</p>" +
    "<h2>おすすめ武器</h2>" +
    weaponTables +
    "<h2>おすすめ聖遺物</h2>" +
    "<h3>ステータス</h3>" +
    mainStatsTable() +
    "<h3>4セット構成</h3>" +
    setsTable
  );
}

function japanesePage(html) {
  return {
    id: ENTRY_ID,
    name: "ダニカ",
    desc: "<p>説明です。</p>",
    version: "2",
    menu_name: "キャラクター図鑑",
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
    name: "Danica",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Character Archive",
    modules: [{ id: "34", name: "", components: [] }]
  };
}

function auditViewFor(newPage, oldPage) {
  const { core } = coreWindow("ja-jp");
  const rules = rulesFor(core, {});
  const english = core.englishReference(englishPage());
  const pages = [newPage, english.page];
  const env = {
    rules,
    english,
    lang: "ja-jp",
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
      auditId: "test-ja-recommendations",
      entryId: ENTRY_ID,
      lang: "ja-jp",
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
  const { core } = coreWindow("ja-jp");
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
    lang: "ja-jp",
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
  assert.ok(talent, `${label} talent row missing: ${JSON.stringify(rows)}`);
  assert.ok(weapons, `${label} weapon row missing: ${JSON.stringify(rows)}`);
  assert.ok(sets, `${label} artifact row missing: ${JSON.stringify(rows)}`);
  assert.equal(talent.quantity ?? talent.qty, 1);
  assert.equal(weapons.quantity ?? weapons.qty, 5);
  assert.equal(sets.quantity ?? sets.qty, 2);
  return { talent, weapons, sets };
}

test("ja-jp recommendations filled from an empty module score 430 original and 340 localization in audit diff", () => {
  const filled = recommendationsHtml();
  const view = auditViewFor(japanesePage(filled), japanesePage(""));
  const row = view.rows.find((item) => String(item.id) === "34");
  assert.ok(row, "recommendations module row must exist");
  assert.equal(row.nameEn, "Weapon and Artifact Recommendations");
  assert.equal(row.scoringModule?.titleEn, "Weapon and Artifact Recommendations");
  assert.equal(row.scoringModule?.recommendations?.talentOverview, true);
  assert.equal(row.scoringModule?.recommendations?.weapons.length, 5);
  assert.equal(row.scoringModule?.recommendations?.sets.length, 2);
  assert.equal(row.scoringModule?.recommendations?.combos.length, 0);
  assert.equal(row.editRows.length, 3, `recommendation rows only: ${JSON.stringify(row.editRows)}`);
  const { talent, weapons, sets } = assertRecommendationRows(row.editRows, "audit");
  assert.equal(talent.reward.min, 80);
  assert.equal(talent.reward.max, 80);
  assert.equal(talent.localization.min, 60);
  assert.equal(talent.localization.max, 60);
  assert.equal(weapons.reward.min, 250);
  assert.equal(weapons.reward.max, 250);
  assert.equal(weapons.localization.min, 200);
  assert.equal(weapons.localization.max, 200);
  assert.equal(sets.reward.min, 100);
  assert.equal(sets.reward.max, 100);
  assert.equal(sets.localization.min, 80);
  assert.equal(sets.localization.max, 80);
  assert.equal(row.suggested, 430);
  assert.equal(row.localization, 340);
  assert.ok(
    !row.editRows.some((item) => item.rule?.id === "base-edit"),
    `no base-edit row: ${JSON.stringify(row.editRows)}`
  );
  assert.ok(
    !(view.warnings || []).some((warning) => String(warning).includes(MODULE_TITLE)),
    `recommendations module must be recognised: ${(view.warnings || []).join("; ")}`
  );
});

test("ja-jp recommendations whole article scores the same 430 and 340", () => {
  const filled = recommendationsHtml();
  const { snapshot } = scoreArticleView({
    id: ENTRY_ID,
    lang: "ja-jp",
    apis: {
      "ja-jp": { data: { page: japanesePage(filled) } },
      "en-us": { data: { page: englishPage() } }
    }
  });
  const recommendationRows = snapshot.rows.filter((row) =>
    [
      "2.2/character-archive/talent-overview",
      "2.2/character-archive/weapon-recommendations",
      "2.2/character-archive/artifact-recommendations"
    ].includes(row.ruleId)
  );
  assert.equal(recommendationRows.length, 3, `whole article rows: ${JSON.stringify(snapshot.rows)}`);
  const { talent, weapons, sets } = assertRecommendationRows(recommendationRows, "article");
  assert.equal(talent.min, 80);
  assert.equal(talent.locMin, 60);
  assert.equal(weapons.min, 250);
  assert.equal(weapons.locMin, 200);
  assert.equal(sets.min, 100);
  assert.equal(sets.locMin, 80);
  assert.equal(recommendationRows.reduce((total, item) => total + item.min, 0), 430);
  assert.equal(recommendationRows.reduce((total, item) => total + item.locMin, 0), 340);
});

test("ja-jp recommendations filled from empty earn 430 in editor delta", () => {
  const filled = recommendationsHtml();
  const view = editorViewFor(japanesePage(filled), japanesePage(""));
  const item = view.modules.find((entryItem) => String(entryItem.module.id) === "34");
  assert.ok(item, `editor module must be present: ${JSON.stringify(view.modules)}`);
  assert.equal(item.rows.length, 3, `editor rows: ${JSON.stringify(item.rows)}`);
  assert.ok(
    !item.rows.some((row) => row.rule?.id === "base-edit"),
    `no base-edit row: ${JSON.stringify(item.rows)}`
  );
  const { talent, weapons, sets } = assertRecommendationRows(item.rows, "editor");
  assert.equal(talent.quantity, 1);
  assert.equal(talent.reward.min, 80);
  assert.equal(talent.localization.min, 60);
  assert.equal(weapons.quantity, 5);
  assert.equal(weapons.reward.min, 250);
  assert.equal(weapons.localization.min, 200);
  assert.equal(sets.quantity, 2);
  assert.equal(sets.reward.min, 100);
  assert.equal(sets.localization.min, 80);
  assert.equal(view.totalMin, 430);
  assert.equal(view.localizationMin, 340);
});

test("ja-jp unchanged recommendations earn nothing in editor delta", () => {
  const filled = recommendationsHtml();
  const view = editorViewFor(japanesePage(filled), japanesePage(filled));
  assert.equal(view.modules.length, 0, `unchanged editor modules: ${JSON.stringify(view.modules)}`);
  assert.equal(view.totalMin, 0);
  assert.equal(view.localizationMin, 0);
});
