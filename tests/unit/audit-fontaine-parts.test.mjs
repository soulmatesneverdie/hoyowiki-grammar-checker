import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "3979";

const ROWS = [
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Fontaine",
    name: "Fontaine (Lore)",
    notes: "Fontaine",
    entry_id: 3979,
    reward: 3000,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Fontaine",
    name: "Fontaine (Government Structure)",
    notes: "Fontaine",
    entry_id: 3979,
    reward: 1200,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Fontaine",
    name: "Fontaine Archon Quest 1",
    notes: "Nostoi Region",
    entry_id: 3979,
    reward: 1000,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Fontaine",
    name: "Fontaine Archon Quest 2",
    notes: "Fontaine",
    entry_id: 3979,
    reward: 1000,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Fontaine",
    name: "Fontaine Archon Quest 3",
    notes: "Lore",
    entry_id: 3979,
    reward: 1000,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Fontaine",
    name: "Fontaine Archon Quest 4",
    notes: null,
    entry_id: 3979,
    reward: 1000,
    additional: null
  },
  {
    sheet: "Lore",
    kind: "lore",
    scope: "module",
    group: "Fontaine",
    name: "Fontaine Archon Quest 5",
    notes: null,
    entry_id: 3979,
    reward: 1000,
    additional: null
  }
];

function partTable(title, text) {
  return `<table><tbody><tr><td><h1>${title}</h1></td></tr> <tr><td><p>${text}</p></td></tr></tbody></table>`;
}

function partsHtml(parts) {
  return parts.map(([title, text]) => partTable(title, text)).join("\n");
}

const EN_LORE_PARTS = [
  [
    "The Ancient Era",
    "In ancient times the waters around Fontaine rose and fell with the seasons. The first courts were built beside the springs of the great lake."
  ],
  [
    "The Era of the Hydro Archon",
    "Under the Hydro Archon's rule the nation of justice grew prosperous. Its theatres and courts became known across all of Teyvat."
  ],
  [
    "The Modern Era",
    "Modern Fontaine keeps its old customs beside new machines. Steam and water now power the streets of the capital."
  ]
];

const EN_ACTS = [
  [
    "Prelude of the Chosen",
    "A traveller arrives at the Opera Epiclese as the curtain rises. The audience waits in silence for the performance to begin."
  ],
  [
    "The Water's Edge",
    "Beyond the city the roads follow the edge of still waters. Strange machinery hums beneath the surface of the lake."
  ],
  [
    "The City of Light",
    "Lights glitter along the boulevards of the capital at night. Every theatre in the city seems ready for a festival."
  ],
  [
    "The Falling Star",
    "A star falls over the rooftops and the crowd below gasps. Witnesses argue about what the omen could possibly mean."
  ],
  [
    "The Final Curtain",
    "At last the final curtain falls on the long performance. The actors take their bows before the silent hall."
  ]
];

const RU_LORE_PARTS = [
  [
    "Древняя эпоха",
    "В древние времена воды вокруг Фонтейна поднимались и опускались вместе со сменой времён года. Первые суды строили у источников великого озера."
  ],
  [
    "Эпоха Гидро Архонта",
    "При правлении Гидро Архонта нация справедливости процветала. Её театры и суды стали известны во всём Тейвате."
  ],
  [
    "Современная эпоха",
    "Современный Фонтейн сохраняет старые обычаи рядом с новыми машинами. Пар и вода теперь приводят в движение улицы столицы."
  ]
];

const RU_ACTS = [
  [
    "Прелюдия избранных",
    "Путешественник прибывает в Оперный театр к поднятию занавеса. Зрители ждут начала представления в тишине."
  ],
  [
    "У кромки воды",
    "За городом дороги идут вдоль кромки неподвижных вод. Странные машины гудят под поверхностью озера."
  ],
  [
    "Город света",
    "Ночью огни сверкают вдоль бульваров столицы. Каждый театр города кажется готовым к празднику."
  ],
  [
    "Падающая звезда",
    "Над крышами падает звезда, и толпа внизу ахает. Очевидцы спорят о том, что может значить это предзнаменование."
  ],
  [
    "Финальный занавес",
    "Наконец финальный занавес опускается после долгого представления. Актёры кланяются перед замершим залом."
  ]
];

const ES_ACTS = [
  [
    "Preludio de los elegidos",
    "Un viajero llega a la Ópera Epiclese cuando se levanta el telón. El público espera en silencio el comienzo de la función."
  ],
  [
    "La orilla del agua",
    "Más allá de la ciudad los caminos siguen la orilla de las aguas quietas. Extrañas máquinas zumban bajo la superficie del lago."
  ],
  [
    "La ciudad de la luz",
    "Las luces brillan a lo largo de los bulevares de la capital durante la noche. Todos los teatros de la ciudad parecen preparados para una fiesta."
  ],
  [
    "La estrella caediza",
    "Una estrella cae sobre los tejados y la multitud contiene el aliento. Los testigos discuten sobre el significado del presagio."
  ],
  [
    "El telón final",
    "Por fin cae el telón final tras la larga función. Los actores saludan ante la sala silenciosa."
  ]
];

const OVERVIEW_EN_HTML =
  "<h1>Locations</h1><p>Court of Fontaine, Erinnyes Forest and other places are listed here for navigation.</p>";
const OVERVIEW_RU_HTML =
  "<h1>Локации</h1><p>Двор Фонтейна, лес Эринниес и другие места перечислены здесь для навигации.</p>";
const OVERVIEW_ES_HTML =
  "<h1>Ubicación</h1><p>La Corte de Fontaine, el Bosque de Erinnyes y otros lugares se enumeran aquí para navegar.</p>";

const GOVERNMENT_EN_HTML =
  "<p>The Palais Mermonia houses the offices of Fontaine's government. Beneath the Hydro Archon's authority, its officials oversee the courts and daily administration of the nation.</p>";
const GOVERNMENT_RU_HTML =
  "<p>В Дворце Мермониа находятся учреждения правительства Фонтейна. Под властью Гидро Архонта чиновники дворца надзирают за судами и повседневным управлением нации.</p>";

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
  return apiPage("Fontaine", "Nations", [
    apiModule("76", "Overview", OVERVIEW_EN_HTML),
    apiModule("77", "Lore", partsHtml(EN_LORE_PARTS)),
    apiModule("86", "Government Structure", GOVERNMENT_EN_HTML),
    apiModule("87", "Archon Quests", partsHtml(EN_ACTS))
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

const SCORES_EN = [
  scoreConfig("76", "Overview"),
  scoreConfig("77", "Lore"),
  scoreConfig("86", "Government Structure"),
  scoreConfig("87", "Archon Quests")
];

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
      auditId: `test-fontaine-${lang}`,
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

test("en-us Fontaine first fill pays Lore, Government and all Archon acts", () => {
  const view = auditFor({
    lang: "en-us",
    newPage: englishPage(),
    oldPage: emptyPage("Fontaine", "Nations"),
    scores: SCORES_EN
  });
  assert.equal(rowById(view, "77").suggested, 3000);
  assert.equal(rowById(view, "86").suggested, 1200);
  const archon = rowById(view, "87");
  assert.equal(archon.suggested, 5000);
  assert.equal(archon.editRows?.[0]?.rule?.id, "checklist-lore-archon");
  assert.ok(
    !(archon.editRows || []).some((item) => item.rule?.id === "base-edit"),
    `Archon must not use base-edit fallback, got ${(archon.editRows || []).map((item) => item.rule?.id).join(", ")}`
  );
  assertNoLoreRow(view, "76");
});

test("ru-ru Fontaine first fill pays Lore, Government and all Archon acts", () => {
  const newPage = apiPage("Фонтейн", "Нации", [
    apiModule("76", "Обзор", OVERVIEW_RU_HTML),
    apiModule("77", "Лор", partsHtml(RU_LORE_PARTS)),
    apiModule("86", "Государственная организация", GOVERNMENT_RU_HTML),
    apiModule("87", "Задания Архонтов", partsHtml(RU_ACTS))
  ]);
  const view = auditFor({
    lang: "ru-ru",
    newPage,
    oldPage: emptyPage("Фонтейн", "Нации"),
    scores: SCORES_EN,
    englishSource: englishPage()
  });
  assert.equal(rowById(view, "77").suggested, 3000);
  assert.equal(rowById(view, "86").suggested, 1200);
  const archon = rowById(view, "87");
  assert.equal(archon.suggested, 5000);
  assert.equal(archon.editRows?.[0]?.rule?.id, "checklist-lore-archon");
  assertNoLoreRow(view, "76");
});

test("zh-cn Fontaine Archon Quests first fill pays only the first act", () => {
  const newPage = apiPage("枫丹", "国度", [
    apiModule("77", "", ""),
    apiModule("86", "", ""),
    apiModule(
      "87",
      "魔神任务",
      partsHtml([
        [
          "白露与黑潮的序诗",
          "旅行者来到歌剧院，正值幕布升起。观众在寂静中等待演出的开始，命运的序诗就此展开。"
        ]
      ])
    )
  ]);
  const view = auditFor({
    lang: "zh-cn",
    newPage,
    oldPage: emptyPage("枫丹", "国度"),
    scores: [scoreConfig("77", "Lore"), scoreConfig("86", "Government Structure"), scoreConfig("87", "Archon Quests")],
    englishSource: englishPage()
  });
  const archon = rowById(view, "87");
  assert.equal(archon.suggested, 1000);
  assert.equal(archon.editRows?.[0]?.rule?.id, "checklist-lore-archon");
});

test("ja-jp Fontaine Archon Quests in module 77 first fill pays the two published acts", () => {
  const newPage = apiPage("フォンテーヌ", "国家", [
    apiModule(
      "77",
      "魔神任務",
      partsHtml([
        [
          "1. 白露と黒潮の序詩",
          "旅人はオペラ座に到着し、幕が上がる。観客は静寂の中で公演の始まりを待っている。"
        ],
        [
          "2. 霧雨と深淵の輪舞",
          "旅は都の外へ続き、湖のほとりで霧が立ち込める。機械の音が水面の下で響いている。"
        ]
      ])
    )
  ]);
  const view = auditFor({
    lang: "ja-jp",
    newPage,
    oldPage: emptyPage("フォンテーヌ", "国家"),
    scores: [scoreConfig("77", "Archon Quests")],
    englishSource: englishPage()
  });
  const archon = rowById(view, "77");
  assert.equal(archon.suggested, 2000);
  assert.equal(archon.editRows?.[0]?.rule?.id, "checklist-lore-archon");
});

test("es-es Fontaine first fill pays all Archon acts and Overview steals nothing", () => {
  const newPage = apiPage("Fontaine", "Naciones", [
    apiModule("76", "Vista Previa", OVERVIEW_ES_HTML),
    apiModule("87", "Misiones de Arconte", partsHtml(ES_ACTS))
  ]);
  const view = auditFor({
    lang: "es-es",
    newPage,
    oldPage: emptyPage("Fontaine", "Naciones"),
    scores: [scoreConfig("76", "Overview"), scoreConfig("87", "Archon Quests")],
    englishSource: englishPage()
  });
  const archon = rowById(view, "87");
  assert.equal(archon.suggested, 5000);
  assert.equal(archon.editRows?.[0]?.rule?.id, "checklist-lore-archon");
  assertNoLoreRow(view, "76");
});
