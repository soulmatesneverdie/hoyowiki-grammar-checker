import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "13830";

function ascendPage(list) {
  return {
    id: ENTRY_ID,
    name: "Anastasya",
    desc: "",
    version: "1",
    menu_name: "Character Archive",
    modules: [
      {
        id: "2",
        name: "Ascend",
        components: [{ component_id: "ascension", data: JSON.stringify({ list }) }]
      }
    ]
  };
}

function skeletonAscensionItem() {
  return {
    key: "Lv.20",
    combatList: [
      { key: "", values: ["Before Ascension", "After Ascension"] },
      { key: "Base HP", values: ["", ""] },
      { key: "Base ATK", values: ["", ""] }
    ],
    materials: [],
    id: "ascension1"
  };
}

function filledAscensionItem(key, hpValues, atkValues, amount) {
  return {
    key,
    combatList: [
      { key: "", values: ["Before Ascension", "After Ascension"] },
      { key: "Base HP", values: hpValues },
      { key: "Base ATK", values: atkValues }
    ],
    materials: [`$[{"ep_id":123,"amount":${amount}}]$`],
    id: `ascension-${key}`
  };
}

function filledAscensionItems() {
  return [
    filledAscensionItem("Lv.20", ["1000", "1200"], ["100", "120"], 3),
    filledAscensionItem("Lv.40", ["1200", "1500"], ["120", "150"], 5)
  ];
}

function scalingAttributes(dmgValues) {
  return [
    { key: "Level", values: ["Lv.1", "Lv.2", "Lv.15"] },
    { key: "DMG", values: dmgValues }
  ];
}

function talentItem(title, overrides = {}) {
  return {
    title,
    icon_url: "https://example.com/icon.png",
    desc: `<p>${title} description.</p>`,
    talent_img: "",
    talent_imgs: [],
    attributes: null,
    materials: null,
    points: [],
    id: `talent-${title}`,
    ...overrides
  };
}

function publishedTalents() {
  return [
    talentItem("Normal Attack"),
    talentItem("Elemental Skill"),
    talentItem("Passive One")
  ];
}

function talentsPage(list) {
  return {
    id: ENTRY_ID,
    name: "Anastasya",
    desc: "",
    version: "1",
    menu_name: "Character Archive",
    modules: [
      {
        id: "4",
        name: "Talents",
        components: [{ component_id: "talent", data: JSON.stringify({ list }) }]
      }
    ]
  };
}

function scoreEditor(draftPage, basePage) {
  const { core } = coreWindow("en-us");
  const rules = rulesFor(core, {});
  const analysis = core.articleAnalysis({
    entryId: ENTRY_ID,
    page: draftPage,
    english: null,
    caps: rules.caps,
    pageMenu: draftPage.menu_name || "",
    breadcrumbMenu: () => ""
  });
  const env = {
    rules,
    english: null,
    lang: "en-us",
    placeName: core.placeNameState([draftPage], () => false, true),
    filterIds: core.filterIdsOf([draftPage]),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  return core.editorView({
    env,
    analysis,
    draftPage,
    basePage,
    staff: {},
    english: null,
    checklist: null,
    specialLore: false
  });
}

function moduleRows(view, moduleId) {
  const item = view.modules.find((entry) => String(entry.module.id) === moduleId);
  return item ? item.rows : [];
}

test("filling an ascension skeleton pays the Ascend section row", () => {
  const published = ascendPage([skeletonAscensionItem()]);
  const draft = ascendPage(filledAscensionItems());
  const view = scoreEditor(draft, published);
  const rows = moduleRows(view, "2");
  assert.equal(rows.length, 1, `filled skeleton must have one reward row: ${JSON.stringify(rows)}`);
  assert.notEqual(rows[0].rule.id, "base-edit");
  assert.equal(rows[0].rule.id, "2.2/character-archive/ascend");
  assert.equal(rows[0].quantity, 1);
  assert.equal(rows[0].reward.min, 100);
  assert.equal(rows[0].reward.max, 100);
  assert.equal(rows[0].localization.min, 70);
  assert.equal(rows[0].localization.max, 70);
  assert.equal(view.totalMin, 100);
  assert.equal(view.localizationMin, 70);
});

test("unchanged ascension skeleton earns nothing in editor delta", () => {
  const published = ascendPage([skeletonAscensionItem()]);
  const draft = ascendPage([skeletonAscensionItem()]);
  const view = scoreEditor(draft, published);
  const rows = moduleRows(view, "2");
  assert.equal(rows.length, 0, `unchanged skeleton must have no reward rows: ${JSON.stringify(rows)}`);
  assert.equal(view.totalMin, 0, `unchanged skeleton must pay 0 in editor delta, got ${view.totalMin}`);
});

test("changed stat value in a filled ascension earns the base edit reward", () => {
  const published = ascendPage(filledAscensionItems());
  const changed = filledAscensionItems();
  changed[0].combatList[1].values = ["1000", "1250"];
  const draft = ascendPage(changed);
  const view = scoreEditor(draft, published);
  const rows = moduleRows(view, "2");
  assert.equal(rows.length, 1, `changed filled ascension must have one reward row: ${JSON.stringify(rows)}`);
  assert.equal(rows[0].rule.id, "base-edit");
  assert.equal(rows[0].quantity, 1);
  assert.equal(rows[0].reward.min, 10);
  assert.equal(rows[0].localization.min, 10);
  assert.equal(view.totalMin, 10);
});

test("adding talent scaling pays the flat talent scaling row", () => {
  const published = talentsPage(publishedTalents());
  const gained = publishedTalents();
  gained[0] = talentItem("Normal Attack", {
    attributes: scalingAttributes(["50%", "55%", "100%"]),
    materials: [`$[{"ep_id":456,"amount":2}]$`]
  });
  gained[1] = talentItem("Elemental Skill", {
    attributes: scalingAttributes(["80%", "90%", "150%"]),
    materials: [`$[{"ep_id":456,"amount":4}]$`]
  });
  const draft = talentsPage(gained);
  const view = scoreEditor(draft, published);
  const rows = moduleRows(view, "4");
  assert.equal(rows.length, 1, `gained talent scaling must have one reward row: ${JSON.stringify(rows)}`);
  assert.notEqual(rows[0].rule.id, "base-edit");
  assert.equal(rows[0].rule.id, "char-talent-scaling");
  assert.equal(rows[0].quantity, 1);
  assert.equal(rows[0].reward.min, 100);
  assert.equal(rows[0].reward.max, 100);
  assert.equal(rows[0].localization.min, 0);
  assert.equal(rows[0].localization.max, 0);
  assert.equal(view.totalMin, 100);
  assert.equal(view.localizationMin, 0);
});

test("talent description only change earns the base edit reward", () => {
  const published = talentsPage(publishedTalents());
  const changed = publishedTalents();
  changed[0] = talentItem("Normal Attack", { desc: "<p>Normal Attack rewritten description.</p>" });
  const draft = talentsPage(changed);
  const view = scoreEditor(draft, published);
  const rows = moduleRows(view, "4");
  assert.equal(rows.length, 1, `changed talent must have one reward row: ${JSON.stringify(rows)}`);
  assert.equal(rows[0].rule.id, "base-edit");
  assert.equal(rows[0].quantity, 1);
  assert.equal(rows[0].reward.min, 10);
  assert.equal(rows[0].localization.min, 10);
  assert.equal(view.totalMin, 10);
});

test("changed scaling value without gained talent scaling earns the base edit reward", () => {
  const withScaling = () => [
    talentItem("Normal Attack", {
      attributes: scalingAttributes(["50%", "55%", "100%"]),
      materials: [`$[{"ep_id":456,"amount":2}]$`]
    }),
    talentItem("Elemental Skill", {
      attributes: scalingAttributes(["80%", "90%", "150%"]),
      materials: [`$[{"ep_id":456,"amount":4}]$`]
    }),
    talentItem("Passive One")
  ];
  const published = talentsPage(withScaling());
  const changed = withScaling();
  changed[0] = talentItem("Normal Attack", {
    attributes: scalingAttributes(["50%", "55%", "101%"]),
    materials: [`$[{"ep_id":456,"amount":2}]$`]
  });
  const draft = talentsPage(changed);
  const view = scoreEditor(draft, published);
  const rows = moduleRows(view, "4");
  assert.equal(rows.length, 1, `changed scaling value must have one reward row: ${JSON.stringify(rows)}`);
  assert.equal(rows[0].rule.id, "base-edit");
  assert.equal(rows[0].quantity, 1);
  assert.equal(rows[0].reward.min, 10);
  assert.equal(rows[0].localization.min, 10);
  assert.equal(view.totalMin, 10);
});
