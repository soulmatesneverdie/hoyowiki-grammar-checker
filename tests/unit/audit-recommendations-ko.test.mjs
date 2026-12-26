import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor, scoreArticleView } from "../helpers/core-node.mjs";

const ENTRY_ID = "13836";
const MODULE_TITLE = "추천 무기 및 성유물";

const entry = (name, epid, displaystyle = "card") =>
  `<custom-entry name="${name}" epid="${epid}" amount="0" displaystyle="${displaystyle}" menuid="2"></custom-entry>`;

function teamTable(members, description) {
  return (
    "<table><tbody>" +
    "<tr><td><p><strong>대표 캐릭터 조합</strong></p></td></tr>" +
    `<tr><td><p>${members.map((member) => entry(member.name, member.epid)).join("")}</p></td></tr>` +
    `<tr><td><p>${description}</p></td></tr>` +
    "</tbody></table>"
  );
}

const weaponRow = (name, epid, prefix = "") =>
  `<tr><td><p>${prefix}${entry(name, epid)}</p></td><td><p>${name} 설명입니다.</p></td></tr>`;

const setRow = (name, epid) =>
  `<tr><td><p>${entry(name, epid)}</p></td><td><p>세트 효과 설명입니다.</p></td></tr>`;

const comboRow = (first, second) =>
  `<tr><td><p>${entry(first.name, first.epid, first.displaystyle)}${entry(second.name, second.epid, second.displaystyle)}</p></td><td><p>2세트 조합 설명입니다.</p></td></tr>`;

function mainStatsTable() {
  return (
    "<table><tbody>" +
    "<tr>" +
    [3101, 3102, 3103]
      .map((epid) => `<td><p><custom-image url="https://example.com/stat-${epid}.png"></custom-image></p></td>`)
      .join("") +
    "</tr>" +
    "<tr><td><p>원소 마스터리</p></td><td><p>원소 마스터리</p></td><td><p>치명타 확률</p></td></tr>" +
    "</tbody></table>"
  );
}

function recommendationsHtml() {
  const teams = Array.from({ length: 6 }, (_, teamIndex) =>
    Array.from({ length: 4 }, (_, memberIndex) => {
      const number = teamIndex * 4 + memberIndex + 1;
      return {
        name: `캐릭터${String(number).padStart(2, "0")}`,
        epid: String(1000 + number)
      };
    })
  );
  const teamTables = [
    ...teams.map((members, index) =>
      teamTable(
        members,
        index === 0
          ? [
              ["대체01", "9001"],
              ["대체02", "9002"],
              ["대체03", "9003"]
            ]
              .map(([name, epid]) => entry(name, epid, "text"))
              .join("")
          : `팀 ${index + 1} 설명입니다.`
      )
    ),
    teamTable(teams[0], "중복 팀 설명입니다.")
  ].join("");

  const supporterWeapons = [
    ["무기01", "2101"],
    ["무기02", "2102"],
    ["무기03", "2103"],
    ["무기04", "2104"],
    ["무기05", "2105"]
  ];
  const mainWeapons = [
    ["무기01", "2101"],
    ["무기06", "2106"],
    ["무기07", "2107"],
    ["무기08", "2108"],
    ["무기09", "2109"]
  ];
  const weaponsTable = (weapons, firstPrefix = "") =>
    `<table><tbody>${weapons.map(([name, epid], index) => weaponRow(name, epid, index === 0 ? firstPrefix : "")).join("")}</tbody></table>`;

  const supporterSets = [
    ["성유물01", "3101"],
    ["성유물02", "3102"]
  ];
  const mainSets = [
    ["성유물03", "3103"],
    ["성유물04", "3104"]
  ];
  const setsTable = (sets) =>
    `<table><tbody>${sets.map(([name, epid]) => setRow(name, epid)).join("")}</tbody></table>`;
  const combo = [
    { name: "성유물05", epid: "3105" },
    { name: "성유물06", epid: "3106" }
  ];
  const comboTable = `<table><tbody>${comboRow(combo[0], combo[1])}</tbody></table>`;
  const mainCombo = [
    { name: "성유물03", epid: "3103" },
    { name: "성유물99", epid: "3199", displaystyle: "text" }
  ];
  const mainComboTable = `<table><tbody>${comboRow(mainCombo[0], mainCombo[1])}</tbody></table>`;

  return (
    teamTables +
    "<h2><strong>추천 무기 (서포터)</strong></h2>" +
    "<h3>★5 무기</h3>" +
    weaponsTable(supporterWeapons.slice(0, 3)) +
    "<h3>★4 무기</h3>" +
    weaponsTable(supporterWeapons.slice(3), entry("무기99", "2199", "text")) +
    "<h2><strong>추천 무기 (메인 딜러)</strong></h2>" +
    "<h3>★5 무기</h3>" +
    weaponsTable(mainWeapons.slice(0, 3)) +
    "<h3>★4 무기</h3>" +
    weaponsTable(mainWeapons.slice(3)) +
    "<h2><strong>추천 성유물 (서포터)</strong></h2>" +
    "<h3>주 옵션 구성</h3>" +
    mainStatsTable() +
    "<h3>4세트</h3>" +
    setsTable(supporterSets) +
    "<h3>2세트+2세트</h3>" +
    comboTable +
    "<h2><strong>추천 성유물 (메인 딜러)</strong></h2>" +
    "<h3>주 옵션 구성</h3>" +
    mainStatsTable() +
    "<h3>4세트</h3>" +
    setsTable(mainSets) +
    "<h3>2세트+2세트</h3>" +
    mainComboTable
  );
}

function koreanPage(html) {
  return {
    id: ENTRY_ID,
    name: "다니카",
    desc: "<p>설명입니다.</p>",
    version: "2",
    menu_name: "캐릭터 도감",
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
  const { core } = coreWindow("ko-kr");
  const rules = rulesFor(core, {});
  const english = core.englishReference(englishPage());
  const pages = [newPage, english.page];
  const env = {
    rules,
    english,
    lang: "ko-kr",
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
      auditId: "test-ko-recommendations",
      entryId: ENTRY_ID,
      lang: "ko-kr",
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
  const { core } = coreWindow("ko-kr");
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
    lang: "ko-kr",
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
  const weapons = byId("2.2/character-archive/weapon-recommendations");
  const sets = byId("2.2/character-archive/artifact-recommendations");
  const combos = byId("2.2/character-archive/artifact-recommendations-2-2-set");
  const teams = byId("2.2/character-archive/team-recommendations");
  assert.ok(weapons, `${label} weapon row missing: ${JSON.stringify(rows)}`);
  assert.ok(sets, `${label} artifact row missing: ${JSON.stringify(rows)}`);
  assert.ok(combos, `${label} 2+2 row missing: ${JSON.stringify(rows)}`);
  assert.ok(teams, `${label} team row missing: ${JSON.stringify(rows)}`);
  assert.equal(weapons.quantity ?? weapons.qty, 9);
  assert.equal(sets.quantity ?? sets.qty, 4);
  assert.equal(combos.quantity ?? combos.qty, 1);
  assert.equal(teams.quantity ?? teams.qty, 6);
  return { weapons, sets, combos, teams };
}

test("ko-kr recommendations filled from an empty module score 820 original and 610 localization in audit diff", () => {
  const filled = recommendationsHtml();
  const view = auditViewFor(koreanPage(filled), koreanPage(""));
  const row = view.rows.find((item) => String(item.id) === "34");
  assert.ok(row, "recommendations module row must exist");
  assert.equal(row.nameEn, "Weapon and Artifact Recommendations");
  assert.equal(row.scoringModule?.titleEn, "Weapon and Artifact Recommendations");
  assert.equal(row.scoringModule?.recommendations?.teams.length, 6);
  assert.equal(row.scoringModule?.recommendations?.weapons.length, 9);
  assert.equal(row.scoringModule?.recommendations?.sets.length, 4);
  assert.equal(row.scoringModule?.recommendations?.combos.length, 1);
  assert.equal(row.editRows.length, 4, `recommendation rows only: ${JSON.stringify(row.editRows)}`);
  const { weapons, sets, combos, teams } = assertRecommendationRows(row.editRows, "audit");
  assert.equal(weapons.reward.min, 450);
  assert.equal(weapons.reward.max, 450);
  assert.equal(weapons.localization.min, 360);
  assert.equal(weapons.localization.max, 360);
  assert.equal(sets.reward.min, 200);
  assert.equal(sets.reward.max, 200);
  assert.equal(sets.localization.min, 160);
  assert.equal(sets.localization.max, 160);
  assert.equal(combos.reward.min, 50);
  assert.equal(combos.reward.max, 50);
  assert.equal(combos.localization.min, 30);
  assert.equal(combos.localization.max, 30);
  assert.equal(teams.reward.min, 120);
  assert.equal(teams.reward.max, 120);
  assert.equal(teams.localization.min, 60);
  assert.equal(teams.localization.max, 60);
  assert.equal(row.suggested, 820);
  assert.equal(row.localization, 610);
  assert.ok(
    !row.editRows.some((item) => item.rule?.id === "base-edit"),
    `no base-edit row: ${JSON.stringify(row.editRows)}`
  );
  assert.ok(
    !(view.warnings || []).some((warning) => String(warning).includes(MODULE_TITLE)),
    `recommendations module must be recognised: ${(view.warnings || []).join("; ")}`
  );
});

test("ko-kr recommendations whole article scores the same 820 and 610", () => {
  const filled = recommendationsHtml();
  const { snapshot } = scoreArticleView({
    id: ENTRY_ID,
    lang: "ko-kr",
    apis: {
      "ko-kr": { data: { page: koreanPage(filled) } },
      "en-us": { data: { page: englishPage() } }
    }
  });
  const recommendationRows = snapshot.rows.filter((row) =>
    [
      "2.2/character-archive/weapon-recommendations",
      "2.2/character-archive/artifact-recommendations",
      "2.2/character-archive/artifact-recommendations-2-2-set",
      "2.2/character-archive/team-recommendations"
    ].includes(row.ruleId)
  );
  assert.equal(recommendationRows.length, 4, `whole article rows: ${JSON.stringify(snapshot.rows)}`);
  const { weapons, sets, combos, teams } = assertRecommendationRows(recommendationRows, "article");
  assert.equal(weapons.min, 450);
  assert.equal(weapons.locMin, 360);
  assert.equal(sets.min, 200);
  assert.equal(sets.locMin, 160);
  assert.equal(combos.min, 50);
  assert.equal(combos.locMin, 30);
  assert.equal(teams.min, 120);
  assert.equal(teams.locMin, 60);
  assert.equal(recommendationRows.reduce((total, item) => total + item.min, 0), 820);
  assert.equal(recommendationRows.reduce((total, item) => total + item.locMin, 0), 610);
});

test("ko-kr recommendations filled from empty earn 820 in editor delta", () => {
  const filled = recommendationsHtml();
  const view = editorViewFor(koreanPage(filled), koreanPage(""));
  const item = view.modules.find((entry) => String(entry.module.id) === "34");
  assert.ok(item, `editor module must be present: ${JSON.stringify(view.modules)}`);
  assert.equal(item.rows.length, 4, `editor rows: ${JSON.stringify(item.rows)}`);
  assert.ok(
    !item.rows.some((row) => row.rule?.id === "base-edit"),
    `no base-edit row: ${JSON.stringify(item.rows)}`
  );
  const { weapons, sets, combos, teams } = assertRecommendationRows(item.rows, "editor");
  assert.equal(weapons.quantity, 9);
  assert.equal(weapons.reward.min, 450);
  assert.equal(weapons.localization.min, 360);
  assert.equal(sets.quantity, 4);
  assert.equal(sets.reward.min, 200);
  assert.equal(sets.localization.min, 160);
  assert.equal(combos.quantity, 1);
  assert.equal(combos.reward.min, 50);
  assert.equal(combos.localization.min, 30);
  assert.equal(teams.quantity, 6);
  assert.equal(teams.reward.min, 120);
  assert.equal(teams.localization.min, 60);
  assert.equal(view.totalMin, 820);
  assert.equal(view.localizationMin, 610);
});

test("ko-kr unchanged recommendations earn nothing in editor delta", () => {
  const filled = recommendationsHtml();
  const view = editorViewFor(koreanPage(filled), koreanPage(filled));
  assert.equal(view.modules.length, 0, `unchanged editor modules: ${JSON.stringify(view.modules)}`);
  assert.equal(view.totalMin, 0);
  assert.equal(view.localizationMin, 0);
});
