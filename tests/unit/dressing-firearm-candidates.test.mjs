import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "990001";

function viewFor(menu, modules, desc = "<p>Test description text.</p>") {
  const { core, pageDocument } = coreWindow("en-us");
  const rules = rulesFor(core, {});
  const page = {
    id: ENTRY_ID,
    name: "Test Entry",
    desc,
    version: "2",
    menu_name: menu,
    modules
  };
  const document = pageDocument("", "Test Entry");
  const pages = [page];
  const env = {
    rules,
    english: null,
    lang: "en-us",
    placeName: core.placeNameState(
      pages,
      () => core.documentShowsPlaceNameFilter(document),
      true
    ),
    filterIds: core.filterIdsOf(pages),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  const analysis = core.articleAnalysis({
    entryId: ENTRY_ID,
    page,
    english: null,
    caps: rules.caps,
    pageMenu: menu,
    breadcrumbMenu: () => ""
  });
  const view = core.articleView({
    env,
    analysis,
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    pages
  });
  const snapshot = core.articleViewSnapshot(view, env.translation);
  return { analysis, view, snapshot };
}

function simpleModule() {
  return [
    {
      id: "1",
      name: "Description",
      components: [
        {
          component_id: "customize",
          data: JSON.stringify({ data: "<p>Some simple text content.</p>" })
        }
      ]
    }
  ];
}

function assertNoRatesWarning(view, menu) {
  assert.ok(
    !(view.warnings || []).some((warning) => /no rates|нет ставок/i.test(warning)),
    `${menu} must not warn about missing rates: ${(view.warnings || []).join("; ")}`
  );
}

test("live Dressing and Firearm menus resolve candidates without a no-rates warning", () => {
  for (const menu of [
    "Namecard",
    "Outfit",
    "Radiant Phantasm",
    "Score Theme",
    "Prime Ice Construct Appearance",
    "Firearm"
  ]) {
    const { analysis, view } = viewFor(menu, simpleModule());
    assert.equal(analysis.menu, menu);
    assertNoRatesWarning(view, menu);
  }
});

test("Russian Dressing menu names translate to the live English subcategory names", () => {
  const { core } = coreWindow("en-us");
  assert.equal(core.translateMenu("Воздушный планер"), "Wind Gliders");
  assert.equal(core.translateMenu("Костюм"), "Outfit");
  assert.equal(core.translateMenu("Именные карты"), "Namecard");
  assert.equal(core.translateMenu("Сияющий фантазм"), "Radiant Phantasm");
  assert.equal(
    core.translateMenu("Секреты актёрского мастерства"),
    "Thespian Tricks"
  );
  assert.equal(core.translateMenu("Рамка аватара"), "Avatar Frames");
  assert.equal(core.translateMenu("Тема партитуры"), "Score Theme");
  assert.equal(core.translateMenu("Гардероб"), "Character Outfits");
  assert.equal(
    core.translateMenu("Облик создания вечного льда"),
    "Prime Ice Construct Appearance"
  );
});

test("Namecard Attributes module scores the dressing-group icons-description+attributes rule", () => {
  const { view, snapshot } = viewFor("Namecard", [
    {
      id: "10002",
      name: "Attributes",
      components: [
        {
          component_id: "baseInfo",
          data: JSON.stringify({
            list: [{ key: "Name", value: ["Test Namecard"], id: "baseInfo1" }]
          })
        }
      ]
    }
  ]);
  assertNoRatesWarning(view, "Namecard");
  assert.deepEqual(
    [...snapshot.rows].map((row) => [
      row.module,
      row.included,
      row.name,
      row.ruleId,
      row.qty,
      row.min,
      row.max,
      row.locMin,
      row.locMax
    ]),
    [
      [
        "Abstract",
        true,
        "Icons & Description / Attributes",
        "2.2/dressing-group/icons-description+attributes",
        1,
        10,
        10,
        10,
        10
      ],
      [
        "Attributes",
        true,
        "Icons & Description / Attributes",
        "2.2/dressing-group/icons-description+attributes",
        1,
        10,
        10,
        10,
        10
      ]
    ]
  );
  assert.deepEqual(
    [snapshot.totals.orig.min, snapshot.totals.orig.max, snapshot.totals.loc.min, snapshot.totals.loc.max],
    [20, 20, 20, 20]
  );
});

test("Firearm customization module scores via the firearm section table", () => {
  const { view, snapshot } = viewFor("Firearm", [
    {
      id: "10164",
      name: "Firearm Customization",
      components: [
        {
          component_id: "customize",
          data: JSON.stringify({ data: "<p>Module and effect text.</p>" })
        }
      ]
    }
  ]);
  assertNoRatesWarning(view, "Firearm");
  assert.deepEqual(
    [...snapshot.rows].map((row) => [
      row.module,
      row.included,
      row.name,
      row.ruleId,
      row.qty,
      row.min,
      row.max,
      row.locMin,
      row.locMax
    ]),
    [
      ["Abstract", true, "Icons & Description", "firearm/icons-description", 1, 10, 10, 10, 10],
      [
        "Firearm Customization",
        true,
        "Firearm Customization",
        "firearm/firearm-customization",
        1,
        50,
        50,
        40,
        40
      ]
    ]
  );
  assert.deepEqual(
    [snapshot.totals.orig.min, snapshot.totals.orig.max, snapshot.totals.loc.min, snapshot.totals.loc.max],
    [60, 60, 50, 50]
  );
  assert.equal(
    snapshot.rows.some((row) => row.ruleId === "2.2/firearm/firearm-customization"),
    false
  );
});
