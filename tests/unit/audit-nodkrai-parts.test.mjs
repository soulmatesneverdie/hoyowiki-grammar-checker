import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "7623";

const ROWS = [
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Nod-Krai",
    name: "Nod-Krai (A Dance of Snowy Tides and Hoarfrost Groves)",
    notes: "",
    entry_id: 7623,
    reward: 1400,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Nod-Krai",
    name: "Nod-Krai (Elegy of Dust and Lamplight)",
    notes: "",
    entry_id: 7623,
    reward: 1100,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Nod-Krai",
    name: "Nod-Krai (The Last Lantern of the North)",
    notes: "",
    entry_id: 7623,
    reward: 700,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Nod-Krai",
    name: "Nod-Krai (Shores of the Frozen Sea)",
    notes: "",
    entry_id: 7623,
    reward: 1000,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Nod-Krai",
    name: "Nod-Krai (Children of the Moonlit Grove)",
    notes: "",
    entry_id: 7623,
    reward: 700,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Nod-Krai",
    name: "Nod-Krai (The Road Through Hoarfrost)",
    notes: "",
    entry_id: 7623,
    reward: 1000,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Nod-Krai",
    name: "Nod-Krai (Whispers Under the Ice)",
    notes: "",
    entry_id: 7623,
    reward: 950,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Nod-Krai",
    name: "Nod-Krai (Homeward Through the Snow)",
    notes: "",
    entry_id: 7623,
    reward: 600,
    additional: null
  }
];

function partTable(title, text) {
  return `<table><tbody><tr><td><h1>${title}</h1></td></tr> <tr><td><p>${text}</p></td></tr></tbody></table>`;
}

function partsHtml(parts) {
  return parts.map(([title, text]) => partTable(title, text)).join("\n");
}

const EN_PARTS = [
  [
    "A Dance of Snowy Tides and Hoarfrost Groves",
    "Snow tides roll across the groves while travellers follow the frozen river north. Frost covers every branch and the road disappears under fresh powder."
  ],
  [
    "Elegy of Dust and Lamplight",
    "Dust settles over an old lantern beside the ruined road. A traveller lights the flame and continues toward home."
  ],
  [
    "The Last Lantern of the North",
    "One lantern still burns beside the northern road. Keepers tend its flame through every storm of the long winter."
  ],
  [
    "Shores of the Frozen Sea",
    "Ice meets the black water along the silent shores. Fishing boats wait locked in the harbour until spring."
  ],
  [
    "Children of the Moonlit Grove",
    "Children gather berries in the grove under the moon. Their songs carry between the hoarfrosted trees all evening."
  ],
  [
    "The Road Through Hoarfrost",
    "The road winds through fields covered in hoarfrost. Caravans move slowly toward the lights of the distant town."
  ],
  [
    "Whispers Under the Ice",
    "Voices seem to whisper beneath the thick river ice. Old stories say the frozen water remembers every winter."
  ],
  [
    "Homeward Through the Snow",
    "Snow falls softly as the travellers turn homeward. Warm windows glow ahead beyond the white fields."
  ]
];

const RU_DANCE_TEXT =
  "Морозный ветер через тёмный лес гонит снег к берегу озера. Ночью над холмами всходит луна и серебрит глубокий тихий снег.";
const RU_ELEGY_TEXT =
  "Пыль веков легла на старый фонарь у заброшенной дальней дороги. Странник зажёг огонь и продолжил путь к родному тёплому дому.";
const RU_DANCE_PART = ["Танец вьюги в сизой чаще", RU_DANCE_TEXT];
const RU_ELEGY_PART = ["Элегия пыли и света фонаря", RU_ELEGY_TEXT];

const ES_DANCE_PART = [
  "Danza de las mareas nevadas y las arboledas escarchadas",
  "El viento helado empuja la nieve a través del bosque oscuro hacia la orilla del lago. La luna se alza sobre las colinas y platea la nieve profunda."
];

const PT_DANCE_PART = [
  "Dança da Neve e da Floresta",
  "O vento gelado empurra a neve através da floresta escura até à margem do lago. A lua nasce sobre as colinas e prateia a neve profunda."
];

const OVERVIEW_EN_HTML =
  "<h1>Locations</h1><p>Nasha Town, Lempo Isle and other places of Nod-Krai are listed here for navigation.</p>";
const OVERVIEW_RU_HTML =
  "<h1>Локации</h1><p>Город Наша, остров Лемпо и другие места Нод-Края перечислены здесь для навигации.</p>";
const OVERVIEW_PT_HTML =
  "<h1>Locais</h1><p>Cidade de Nasha, Ilha de Lempo e outros lugares de Nod-Krai estão listados aqui para navegação.</p>";

function apiModule(id, name, html) {
  return {
    id,
    name,
    components: [{ component_id: "customize", data: JSON.stringify({ data: html }) }]
  };
}

function apiPage(name, menuName, modules, desc = "<p>Description.</p>") {
  return {
    id: ENTRY_ID,
    name,
    desc,
    version: "2",
    menu_name: menuName,
    modules
  };
}

function englishPage() {
  return apiPage("Nod-Krai", "Definitions", [
    apiModule("72", "Overview", OVERVIEW_EN_HTML),
    apiModule("95", "Archon Quests", partsHtml(EN_PARTS))
  ]);
}

function ruPage(archonParts) {
  return apiPage("Нод-Край", "Определения", [
    apiModule("72", "Обзор", OVERVIEW_RU_HTML),
    apiModule("95", "Задания Архонтов", partsHtml(archonParts))
  ]);
}

function emptyPage(name, menuName) {
  return {
    id: ENTRY_ID,
    name,
    desc: "",
    version: "2",
    menu_name: menuName,
    modules: []
  };
}

function scoreConfig(moduleId, moduleName) {
  return {
    module_id: moduleId,
    module_name: moduleName,
    default_scores: [
      { type: "FirstTimeEditing", score: "0", min_score: "20", max_score: "500" },
      { type: "ErrorCorrection", score: "0", min_score: "10", max_score: "10" },
      { type: "UnpublishedContent", score: "0", min_score: "50", max_score: "100" },
      { type: "Non", score: "0", min_score: "0", max_score: "0" },
      { type: "AddNewContent", score: "0", min_score: "10", max_score: "500" }
    ]
  };
}

const SCORES_72_95 = [scoreConfig("72", "Overview"), scoreConfig("95", "Archon Quests")];

function auditFor({ lang, newPage, oldPage, scores, englishSource = null }) {
  const { core } = coreWindow(lang);
  const rules = rulesFor(core, {
    translationChecklist: { by_entry: { [ENTRY_ID]: ROWS } }
  });
  const english = englishSource ? core.englishReference(englishSource) : null;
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
  return core.auditView({
    env,
    data: {
      auditId: `test-nodkrai-${lang}`,
      entryId: ENTRY_ID,
      lang,
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores
    },
    english,
    englishKey: english ? ENTRY_ID : "",
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    compare: "diff"
  });
}

function loreRuleIdsIn(view, moduleId = null) {
  return view.rows
    .filter((row) => moduleId == null || String(row.id) === String(moduleId))
    .flatMap((row) => (row.editRows || []).map((item) => item.rule && item.rule.id).filter(Boolean));
}

test("subareas lore kind only comes from the module own title", () => {
  const { core } = coreWindow("en-us");
  assert.equal(
    core.moduleLoreKind(
      {
        module: {
          titleEn: "Overview",
          title: "Overview",
          subsections: [{ level: 1, title: "Locations" }]
        }
      },
      "Definitions"
    ),
    ""
  );
  assert.equal(
    core.moduleLoreKind(
      {
        module: {
          title: "Additional Information",
          subsections: [{ level: 1, title: "Locations" }]
        }
      },
      "Definitions"
    ),
    ""
  );
  assert.equal(
    core.moduleLoreKind({ module: { title: "Locations", subsections: [] } }, "Definitions"),
    "subareas"
  );
  assert.equal(
    core.moduleLoreKind({ module: { title: "Areas", subsections: [] } }, "Nations"),
    "subareas"
  );
});

test("en-us Nod-Krai Archon Quests first fill pays all eight parts and Overview steals nothing", () => {
  const view = auditFor({
    lang: "en-us",
    newPage: englishPage(),
    oldPage: emptyPage("Nod-Krai", "Definitions"),
    scores: SCORES_72_95
  });
  const archon = view.rows.find((row) => String(row.id) === "95");
  assert.ok(archon, "Archon Quests module row must exist");
  assert.equal(archon.suggested, 7450);
  assert.ok(
    !loreRuleIdsIn(view).includes("checklist-lore-subareas"),
    `no module may use checklist-lore-subareas, got ${loreRuleIdsIn(view).join(", ")}`
  );
  const overview = view.rows.find((row) => String(row.id) === "72");
  assert.ok(overview, "Overview module row must exist");
  assert.ok(
    !loreRuleIdsIn(view, "72").some((id) => String(id).startsWith("checklist-lore-")),
    `Overview must not get a lore row, got ${loreRuleIdsIn(view, "72").join(", ")}`
  );
});

test("ru-ru Nod-Krai Archon Quests first fill pays only the two published parts", () => {
  const view = auditFor({
    lang: "ru-ru",
    newPage: ruPage([RU_DANCE_PART, RU_ELEGY_PART]),
    oldPage: emptyPage("Нод-Край", "Определения"),
    scores: SCORES_72_95,
    englishSource: englishPage()
  });
  const archon = view.rows.find((row) => String(row.id) === "95");
  assert.ok(archon, "Archon Quests module row must exist");
  assert.equal(archon.suggested, 2500);
  assert.ok(
    !loreRuleIdsIn(view, "72").some((id) => String(id).startsWith("checklist-lore-")),
    `Overview must not get a lore row, got ${loreRuleIdsIn(view, "72").join(", ")}`
  );
});

test("es-es Nod-Krai Archon Quests first fill pays only the published part", () => {
  const newPage = apiPage("Nod-Krai", "Definiciones", [
    apiModule("73", "Misiones de Arconte", partsHtml([ES_DANCE_PART]))
  ]);
  const view = auditFor({
    lang: "es-es",
    newPage,
    oldPage: emptyPage("Nod-Krai", "Definiciones"),
    scores: [scoreConfig("73", "Archon Quests")],
    englishSource: englishPage()
  });
  const archon = view.rows.find((row) => String(row.id) === "73");
  assert.ok(archon, "Archon Quests module row must exist");
  assert.equal(archon.suggested, 1400);
});

test("pt-pt Nod-Krai Archon Quests first fill pays only the published part", () => {
  const newPage = apiPage("Nod-Krai", "Definições", [
    apiModule("72", "Visão Geral", OVERVIEW_PT_HTML),
    apiModule("95", "Missões do Arconte", partsHtml([PT_DANCE_PART]))
  ]);
  const view = auditFor({
    lang: "pt-pt",
    newPage,
    oldPage: emptyPage("Nod-Krai", "Definições"),
    scores: SCORES_72_95,
    englishSource: englishPage()
  });
  const archon = view.rows.find((row) => String(row.id) === "95");
  assert.ok(archon, "Archon Quests module row must exist");
  assert.equal(archon.suggested, 1400);
  assert.ok(
    !loreRuleIdsIn(view, "72").some((id) => String(id).startsWith("checklist-lore-")),
    `Overview must not get a lore row, got ${loreRuleIdsIn(view, "72").join(", ")}`
  );
});

test("ru-ru Nod-Krai Archon Quests diff shares the matched sum by added words", () => {
  const view = auditFor({
    lang: "ru-ru",
    newPage: ruPage([RU_DANCE_PART, RU_ELEGY_PART]),
    oldPage: ruPage([RU_DANCE_PART]),
    scores: SCORES_72_95,
    englishSource: englishPage()
  });
  const archon = view.rows.find((row) => String(row.id) === "95");
  assert.ok(archon, "Archon Quests module row must exist");
  assert.equal(archon.suggested, 1250);
});
