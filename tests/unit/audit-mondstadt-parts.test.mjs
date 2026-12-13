import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ROWS_BY_ENTRY = {
  "3796": [
    {
      sheet: "Lore",
      kind: "lore",
      scope: "module",
      group: "Mondstadt",
      name: "Mondstadt Archon Quests 1, 2, 3",
      notes: "Archon Quests",
      entry_id: 3796,
      reward: 1000,
      additional: null
    },
    {
      sheet: "Lore",
      kind: "lore",
      scope: "module",
      group: "Mondstadt",
      name: "Mondstadt Archon Quest Paralogism",
      notes: "Archon Quests",
      entry_id: 3796,
      reward: 1400,
      additional: null
    }
  ],
  "3797": [
    {
      sheet: "Lore",
      kind: "lore",
      scope: "module",
      group: "Liyue",
      name: "Liyue Archon Quests 1, 2, 3",
      notes: "Archon Quests - Google Docs",
      entry_id: 3797,
      reward: 1160,
      additional: null
    }
  ]
};

function partTable(title, text) {
  return `<table><tbody><tr><td><h1>${title}</h1></td></tr> <tr><td><p>${text}</p></td></tr></tbody></table>`;
}

function partsHtml(parts) {
  return parts.map(([title, text]) => partTable(title, text)).join("\n");
}

const EN_MONDS_PARTS = [
  [
    "The Outlander Who Caught the Wind",
    "A traveller arrives in Mondstadt and catches the wind over Starfell Lake. The city of freedom opens its gates to the stranger."
  ],
  [
    "For a Tomorrow Without Tears",
    "Tears fall as the travellers leave the cathedral behind. They promise themselves a tomorrow without tears for Mondstadt."
  ],
  [
    "Song of the Dragon and Freedom",
    "A dragon circles the towers while the wind carries its song. Freedom returns to the city when the storm finally breaks."
  ],
  [
    "Paralogism",
    "A false logic threatens the city from within its own halls. The travellers expose the paralogism before dawn."
  ]
];

const RU_MONDS_PARTS = [
  [
    "Чужеземец поймавший ветер",
    "Путешественник прибывает в Мондштадт и ловит ветер над озером. Город свободы открывает ворота страннику."
  ],
  [
    "Горькие слёзы",
    "Слёзы падают, когда путешественники покидают собор. Они обещают себе завтра без горьких слёз для Мондштадта."
  ],
  [
    "Песнь о драконьей свободе",
    "Дракон кружит над башнями, пока ветер несёт его песню. Свобода возвращается в город, когда буря наконец стихает."
  ],
  [
    "Паралогизм",
    "Ложная логика угрожает городу изнутри его собственных залов. Путешественники разоблачают паралогизм до рассвета."
  ]
];

const ES_MONDS_PARTS = [
  [
    "El forastero que atrapó el viento",
    "Un viajero llega a Mondstadt y atrapa el viento sobre el Lago Estrellado. La ciudad de la libertad abre sus puertas al forastero."
  ],
  [
    "Por un mañana sin lágrimas",
    "Las lágrimas caen cuando los viajeros dejan atrás la catedral. Se prometen un mañana sin lágrimas para Mondstadt."
  ],
  [
    "Canción del dragón y la libertad",
    "Un dragón rodea las torres mientras el viento lleva su canción. La libertad vuelve a la ciudad cuando la tormenta cesa."
  ],
  [
    "Paralogismo",
    "Una lógica falsa amenaza a la ciudad desde sus propios salones. Los viajeros exponen el paralogismo antes del amanecer."
  ]
];

const ZH_MONDS_PARTS = [
  [
    "捕风的异乡人",
    "旅行者来到蒙德，在星落湖上捕风。自由之城向这位异乡人敞开了大门，微风吹过湖面。"
  ],
  [
    "为了没有眼泪的明天",
    "当旅行者离开大教堂时，眼泪落下。他们为蒙德许下了一个没有眼泪的明天的愿望。"
  ],
  [
    "巨龙与自由之歌",
    "巨龙在高塔之上盘旋，风将它的歌声传遍城市。暴风终于平息时，自由回到了蒙德。"
  ]
];

const EN_LIYUE_PARTS = [
  [
    "Of the Land Amidst Monoliths",
    "Stone monoliths rise from the land around Liyue Harbor. Travellers follow the old roads between the rocky peaks."
  ],
  [
    "Farewell, Archaic Lord",
    "The city gathers to bid farewell to its archaic lord. Bells toll over the harbor as the procession moves on."
  ],
  [
    "A New Star Approaches",
    "A new star approaches over the mountains of Liyue. Its light falls across the harbor and the watching crowds."
  ]
];

const RU_LIYUE_PARTS = [
  [
    "Загадочная земля тысячи камней",
    "Каменные монолиты поднимаются из земли вокруг гавани Ли Юэ. Путешественники идут старыми дорогами между скалистыми вершинами."
  ],
  [
    "Прощайте, древний лорд",
    "Город собирается проститься со своим древним лордом. Колокола звонят над гаванью, когда процессия движется дальше."
  ],
  [
    "Приближение новой звезды",
    "Новая звезда приближается над горами Ли Юэ. Её свет падает на гавань и на наблюдающие толпы."
  ]
];

const PT_MANGA_PARTS = [
  [
    "Prólogo: Canções do Vento",
    "Depois de Barbatos fundar a sua amada cidade de Mondstadt, ele a deixou ao cuidado dos seus primeiros habitantes e seguiu o seu caminho pelo mundo."
  ],
  [
    "As Aventuras do Viajante",
    "As aventuras do viajante continuam pelas ruas de Mondstadt enquanto o vento sopra sobre o lago e as colinas verdes da região."
  ]
];

const OVERVIEW_EN_3796_HTML =
  "<h1>Locations</h1><p>Mondstadt City, Springvale and other places of Mondstadt are listed here for navigation.</p>";
const OVERVIEW_RU_3796_HTML =
  "<h1>Локации</h1><p>Город Мондштадт, Спрингвейл и другие места Мондштадта перечислены здесь для навигации.</p>";
const OVERVIEW_ES_3796_HTML =
  "<h1>Ubicación</h1><p>La Ciudad de Mondstadt, Springvale y otros lugares de Mondstadt se enumeran aquí para navegar.</p>";
const OVERVIEW_PT_3796_HTML =
  "<h1>Locais</h1><p>A Cidade de Mondstadt, Springvale e outros lugares de Mondstadt estão listados aqui para navegação.</p>";
const OVERVIEW_EN_3797_HTML =
  "<h1>Locations</h1><p>Liyue Harbor, Guyun Stone Forest and other places of Liyue are listed here for navigation.</p>";
const OVERVIEW_RU_3797_HTML =
  "<h1>Локации</h1><p>Гавань Ли Юэ, каменный лес Гуюнь и другие места Ли Юэ перечислены здесь для навигации.</p>";

function apiModule(id, name, html) {
  return {
    id,
    name,
    components: [{ component_id: "customize", data: JSON.stringify({ data: html }) }]
  };
}

function apiPage(entryId, name, menuName, modules, desc = "<p>Description.</p>") {
  return {
    id: entryId,
    name,
    desc,
    version: "2",
    menu_name: menuName,
    modules
  };
}

function englishPage3796() {
  return apiPage("3796", "Mondstadt", "Nations", [
    apiModule("76", "Overview", OVERVIEW_EN_3796_HTML),
    apiModule("87", "Archon Quests", partsHtml(EN_MONDS_PARTS))
  ]);
}

function englishPage3797() {
  return apiPage("3797", "Liyue", "Nations", [
    apiModule("76", "Overview", OVERVIEW_EN_3797_HTML),
    apiModule("87", "Archon Quests", partsHtml(EN_LIYUE_PARTS))
  ]);
}

function emptyPage(entryId, name, menuName) {
  return {
    id: entryId,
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

function auditFor({ entryId, lang, newPage, oldPage, scores, englishSource = null }) {
  const { core } = coreWindow(lang);
  const rules = rulesFor(core, {
    translationChecklist: { by_entry: ROWS_BY_ENTRY }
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
      auditId: `test-mondstadt-${entryId}-${lang}`,
      entryId,
      lang,
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores
    },
    english,
    englishKey: english ? entryId : "",
    checklist: core.checklistScope(rules.checklist[entryId] || null),
    compare: "diff"
  });
}

function rowById(view, moduleId) {
  const row = view.rows.find((item) => String(item.id) === String(moduleId));
  assert.ok(row, `module ${moduleId} row must exist`);
  return row;
}

function loreRuleIdsIn(view, moduleId = null) {
  return view.rows
    .filter((row) => moduleId == null || String(row.id) === String(moduleId))
    .flatMap((row) => (row.editRows || []).map((item) => item.rule && item.rule.id).filter(Boolean));
}

function assertNoLoreRow(view, moduleId) {
  assert.ok(
    !loreRuleIdsIn(view, moduleId).some((id) => String(id).startsWith("checklist-lore-")),
    `module ${moduleId} must not get a lore row, got ${loreRuleIdsIn(view, moduleId).join(", ")}`
  );
}

test("en-us Mondstadt Archon Quests first fill pays acts 1-3 and Paralogism", () => {
  const view = auditFor({
    entryId: "3796",
    lang: "en-us",
    newPage: englishPage3796(),
    oldPage: emptyPage("3796", "Mondstadt", "Nations"),
    scores: [scoreConfig("76", "Overview"), scoreConfig("87", "Archon Quests")]
  });
  const archon = rowById(view, "87");
  assert.equal(archon.suggested, 2400);
  assert.equal(archon.editRows?.[0]?.rule?.id, "checklist-lore-archon");
  assertNoLoreRow(view, "76");
});

test("ru-ru Mondstadt Archon Quests first fill pays acts 1-3 and Paralogism", () => {
  const newPage = apiPage("3796", "Мондштадт", "Нации", [
    apiModule("76", "Обзор", OVERVIEW_RU_3796_HTML),
    apiModule("87", "Задания Архонтов", partsHtml(RU_MONDS_PARTS))
  ]);
  const view = auditFor({
    entryId: "3796",
    lang: "ru-ru",
    newPage,
    oldPage: emptyPage("3796", "Мондштадт", "Нации"),
    scores: [scoreConfig("76", "Overview"), scoreConfig("87", "Archon Quests")],
    englishSource: englishPage3796()
  });
  const archon = rowById(view, "87");
  assert.equal(archon.suggested, 2400);
  assert.equal(archon.editRows?.[0]?.rule?.id, "checklist-lore-archon");
  assertNoLoreRow(view, "76");
});

test("es-es Mondstadt Archon Quests first fill pays acts 1-3 and Paralogismo", () => {
  const newPage = apiPage("3796", "Mondstadt", "Naciones", [
    apiModule("76", "Vista Previa", OVERVIEW_ES_3796_HTML),
    apiModule("77", "Misiones de Arconte", partsHtml(ES_MONDS_PARTS))
  ]);
  const view = auditFor({
    entryId: "3796",
    lang: "es-es",
    newPage,
    oldPage: emptyPage("3796", "Mondstadt", "Naciones"),
    scores: [scoreConfig("76", "Overview"), scoreConfig("77", "Archon Quests")],
    englishSource: englishPage3796()
  });
  const archon = rowById(view, "77");
  assert.equal(archon.suggested, 2400);
  assert.equal(archon.editRows?.[0]?.rule?.id, "checklist-lore-archon");
  assertNoLoreRow(view, "76");
});

test("zh-cn Mondstadt Archon Quests first fill pays only acts 1-3", () => {
  const newPage = apiPage("3796", "蒙德", "国度", [
    apiModule("77", "魔神任务", partsHtml(ZH_MONDS_PARTS))
  ]);
  const view = auditFor({
    entryId: "3796",
    lang: "zh-cn",
    newPage,
    oldPage: emptyPage("3796", "蒙德", "国度"),
    scores: [scoreConfig("77", "Archon Quests")],
    englishSource: englishPage3796()
  });
  const archon = rowById(view, "77");
  assert.equal(archon.suggested, 1000);
  assert.equal(archon.editRows?.[0]?.rule?.id, "checklist-lore-archon");
});

test("pt-pt Mondstadt Mangá module is Media and does not get an Archon lore row", () => {
  const { core } = coreWindow("pt-pt");
  assert.equal(core.moduleEnglishTitle("Mangá", "customize", "Archon Quests"), "Media");
  assert.equal(
    core.moduleEnglishTitle("Mangá de Genshin Impact", "customize", "Archon Quests"),
    "Media"
  );
  const newPage = apiPage("3796", "Mondstadt", "Nação", [
    apiModule("76", "Visão Geral", OVERVIEW_PT_3796_HTML),
    apiModule("87", "Mangá", partsHtml(PT_MANGA_PARTS))
  ]);
  const view = auditFor({
    entryId: "3796",
    lang: "pt-pt",
    newPage,
    oldPage: emptyPage("3796", "Mondstadt", "Nação"),
    scores: [scoreConfig("76", "Overview"), scoreConfig("87", "Archon Quests")],
    englishSource: englishPage3796()
  });
  const manga = rowById(view, "87");
  assert.equal(core.moduleLoreKind({ module: manga.scoringModule }, "Nations"), "");
  assert.ok(
    (manga.editRows || []).some((item) => item.rule?.id === "media-module"),
    `Mangá module must be scored as media, got ${(manga.editRows || []).map((item) => item.rule?.id).join(", ")}`
  );
  assert.equal(manga.suggested, 100);
  assertNoLoreRow(view, "87");
  assertNoLoreRow(view, "76");
});

test("en-us Liyue Archon Quests first fill pays acts 1-3", () => {
  const view = auditFor({
    entryId: "3797",
    lang: "en-us",
    newPage: englishPage3797(),
    oldPage: emptyPage("3797", "Liyue", "Nations"),
    scores: [scoreConfig("76", "Overview"), scoreConfig("87", "Archon Quests")]
  });
  const archon = rowById(view, "87");
  assert.equal(archon.suggested, 1160);
  assert.equal(archon.editRows?.[0]?.rule?.id, "checklist-lore-archon");
  assertNoLoreRow(view, "76");
});

test("ru-ru Liyue Archon Quests first fill pays acts 1-3", () => {
  const newPage = apiPage("3797", "Ли Юэ", "Нации", [
    apiModule("76", "Обзор", OVERVIEW_RU_3797_HTML),
    apiModule("87", "Задания Архонтов", partsHtml(RU_LIYUE_PARTS))
  ]);
  const view = auditFor({
    entryId: "3797",
    lang: "ru-ru",
    newPage,
    oldPage: emptyPage("3797", "Ли Юэ", "Нации"),
    scores: [scoreConfig("76", "Overview"), scoreConfig("87", "Archon Quests")],
    englishSource: englishPage3797()
  });
  const archon = rowById(view, "87");
  assert.equal(archon.suggested, 1160);
  assert.equal(archon.editRows?.[0]?.rule?.id, "checklist-lore-archon");
  assertNoLoreRow(view, "76");
});
