import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor, scoreArticleView } from "../helpers/core-node.mjs";
import { textualResearchData } from "../helpers/page-api.mjs";

const ENTRY_ID = "4023";

const voiceLine = (index) => ({
  title: `첫 만남 ${index}`,
  desc: `<p>대사 ${index}입니다.</p>`,
  audios: [{ name: "한국어", url: `https://example.com/voice-${index}.mp3` }]
});

function characterPage(voiceCount, records, voiceDesc = null) {
  const voices = Array.from({ length: voiceCount }, (_, index) => {
    const line = voiceLine(index + 1);
    if (voiceDesc) line.desc = `<p>${voiceDesc}</p>`;
    return line;
  });
  return {
    id: ENTRY_ID,
    name: "느비예트",
    desc: "<p>설명입니다.</p>",
    version: "2",
    menu_name: "캐릭터 도감",
    modules: [
      {
        id: "7",
        name: "음성",
        components: [{ component_id: "voice", data: JSON.stringify({ list: voices }) }]
      },
      {
        id: "27",
        name: "더 알아보기",
        components: [{ component_id: "textual_research", data: textualResearchData(records) }]
      }
    ]
  };
}

function englishCharacterPage() {
  return {
    id: ENTRY_ID,
    name: "Neuvillette",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Character Archive",
    modules: [
      {
        id: "7",
        name: "Voice-Over",
        components: [{ component_id: "voice", data: JSON.stringify({ list: [] }) }]
      },
      {
        id: "27",
        name: "Additional Information",
        components: [{ component_id: "textual_research", data: JSON.stringify({ list: [] }) }]
      }
    ]
  };
}

function auditViewFor(newPage, oldPage) {
  const { core } = coreWindow("ko-kr");
  const rules = rulesFor(core, {});
  const english = core.englishReference(englishCharacterPage());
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
  const scores = ["7", "27"].map((module_id) => ({
    module_id,
    module_name: module_id === "7" ? "음성" : "더 알아보기",
    default_scores: [
      { type: "FirstTimeEditing", score: "0", min_score: "20", max_score: "500" },
      { type: "ErrorCorrection", score: "0", min_score: "10", max_score: "10" },
      { type: "UnpublishedContent", score: "0", min_score: "50", max_score: "100" },
      { type: "Non", score: "0", min_score: "0", max_score: "0" },
      { type: "AddNewContent", score: "0", min_score: "10", max_score: "500" }
    ]
  }));
  return core.auditView({
    env,
    data: {
      auditId: "test-ko-character-voice-additional",
      entryId: ENTRY_ID,
      lang: "ko-kr",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores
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
  const english = core.englishReference(englishCharacterPage());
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

test("ko-kr Character Archive added voice line and textual records score per added element", () => {
  const records = (count) =>
    Array.from({ length: count }, (_, index) => [
      `[생일] 편지(${2023 + index})`,
      `편지 설명 ${index + 1}입니다.`
    ]);
  const view = auditViewFor(characterPage(3, records(7)), characterPage(2, records(2)));

  const voice = view.rows.find((row) => String(row.id) === "7");
  assert.ok(voice, "voice module row must exist");
  assert.equal(voice.editRows?.length, 1);
  assert.equal(voice.editRows[0].rule?.sections?.[0], "Voice-Over");
  assert.equal(voice.editRows[0].quantity, 1);
  assert.equal(voice.suggested, 30);
  assert.equal(voice.localization, 30);

  const additional = view.rows.find((row) => String(row.id) === "27");
  assert.ok(additional, "additional information module row must exist");
  assert.equal(additional.editRows?.length, 1);
  assert.equal(additional.editRows[0].rule?.id, "media-module");
  assert.equal(additional.editRows[0].rule?.sections?.[0], "Media");
  assert.equal(additional.editRows[0].quantity, 5);
  assert.equal(additional.editRows[0].reward.min, 250);
  assert.equal(additional.editRows[0].reward.max, 250);
  assert.equal(additional.editRows[0].localization.min, 200);
  assert.equal(additional.editRows[0].localization.max, 200);
  assert.equal(additional.suggested, 250);
  assert.equal(additional.localization, 200);
  assert.equal(additional.scoringModule?.birthdayEntries, 7);
  assert.equal(additional.scoringModule?.additionalEntries, 7);

  assert.equal(
    view.rows.reduce((total, row) => total + (Number(row.suggested) || 0), 0),
    280
  );
  assert.ok(
    !(view.warnings || []).some((warning) => warning.includes("더 알아보기")),
    `additional information must be recognised: ${(view.warnings || []).join("; ")}`
  );
});

test("ko-kr Character Archive rewritten voice line without added elements stays base edit", () => {
  const rewritten = characterPage(2, [["[생일] 편지(2023)", "새 설명입니다."]], "새로운 대사입니다.");
  const original = characterPage(2, [["[생일] 편지(2023)", "기존 설명입니다."]]);
  const view = auditViewFor(rewritten, original);

  const voice = view.rows.find((row) => String(row.id) === "7");
  assert.equal(voice.suggested, 10);
  assert.equal(voice.editRows?.[0]?.rule?.id, "base-edit");

  const additional = view.rows.find((row) => String(row.id) === "27");
  assert.equal(additional.suggested, 10);
  assert.equal(additional.editRows?.[0]?.rule?.id, "base-edit");
});

test("ko-kr Character Archive added non-birthday textual records still pay 30 each", () => {
  const before = [
    ["첫 번째 기록", "첫 설명입니다."],
    ["두 번째 기록", "두 설명입니다."]
  ];
  const after = [
    ...before,
    ["생일 편지", "날짜 없는 설명입니다."],
    ["편지(2026)", "표시 없는 설명입니다."]
  ];
  const view = auditViewFor(characterPage(2, after), characterPage(2, before));

  const additional = view.rows.find((row) => String(row.id) === "27");
  assert.equal(additional.editRows?.length, 1);
  assert.equal(additional.editRows[0].rule?.id, "additional-information-added");
  assert.equal(additional.editRows[0].rule?.sections?.[0], "Additional Information");
  assert.equal(additional.editRows[0].quantity, 2);
  assert.equal(additional.editRows[0].reward.min, 60);
  assert.equal(additional.editRows[0].reward.max, 60);
  assert.equal(additional.editRows[0].localization.min, 40);
  assert.equal(additional.editRows[0].localization.max, 40);
  assert.equal(additional.suggested, 60);
  assert.equal(additional.localization, 40);
  assert.equal(additional.scoringModule?.birthdayEntries, 0);
});

test("ko-kr Character Archive mixed added records pay media for birthday entries and 30 for the rest", () => {
  const before = [
    ["[생일] 편지(2023)", "첫 편지 설명입니다."],
    ["[생일] 편지(2024)", "둘째 편지 설명입니다."]
  ];
  const after = [
    ...before,
    ["[생일] 편지(2025)", "셋째 편지 설명입니다."],
    ["[생일] SNS 및 일러스트 1(2026)", "넷째 설명입니다."],
    ["공지(2026)", "다섯째 설명입니다."]
  ];
  const view = auditViewFor(characterPage(2, after), characterPage(2, before));

  const additional = view.rows.find((row) => String(row.id) === "27");
  assert.equal(additional.editRows?.length, 2);
  const media = additional.editRows.find((row) => row.rule?.id === "media-module");
  const other = additional.editRows.find((row) => row.rule?.id === "additional-information-added");
  assert.ok(media, "birthday part must pay the media row");
  assert.ok(other, "non-birthday part must pay the additional information row");
  assert.equal(media.quantity, 2);
  assert.equal(media.reward.min, 100);
  assert.equal(media.reward.max, 100);
  assert.equal(media.localization.min, 80);
  assert.equal(media.localization.max, 80);
  assert.equal(other.quantity, 1);
  assert.equal(other.reward.min, 30);
  assert.equal(other.reward.max, 30);
  assert.equal(other.localization.min, 20);
  assert.equal(other.localization.max, 20);
  assert.equal(additional.suggested, 130);
  assert.equal(additional.localization, 100);
});

test("ko-kr Character Archive record rewritten from non-birthday to birthday without added entries stays base edit", () => {
  const before = characterPage(2, [["편지(2023)", "기존 설명입니다."]]);
  const after = characterPage(2, [["[생일] 편지(2023)", "새 설명입니다."]]);
  const view = auditViewFor(after, before);

  const additional = view.rows.find((row) => String(row.id) === "27");
  assert.equal(additional.editRows?.length, 1);
  assert.equal(additional.editRows[0].rule?.id, "base-edit");
  assert.equal(additional.suggested, 10);
});

test("birthday entry detector requires a year and a birthday marker", () => {
  const { core } = coreWindow("en-us");
  const contentFor = (titles) =>
    core.extractContent({
      components: [
        {
          component_id: "textual_research",
          data: textualResearchData(titles.map((title) => [title, "설명입니다."]))
        }
      ]
    });

  const ko = contentFor(["[생일] 편지(2023)", "[생일] 편지", "편지(2024)", "SNS 및 일러스트 1(2024)"]);
  assert.equal(ko.additionalEntries, 4);
  assert.equal(ko.birthdayEntries, 1);

  const en = contentFor(["[Birthday] Letter (2023)", "Birthday message", "Letter (2023)"]);
  assert.equal(en.additionalEntries, 3);
  assert.equal(en.birthdayEntries, 1);

  const it = contentFor([
    "2025 [casella di posta speciale] 편지",
    "2025 [posta] 편지",
    "Casella di posta speciale"
  ]);
  assert.equal(it.additionalEntries, 3);
  assert.equal(it.birthdayEntries, 1);

  const markers = [
    "birthday",
    "생일",
    "生日",
    "誕生日",
    "pesan ulang tahun",
    "วันเกิด",
    "casella di posta speciale",
    "день рождения",
    "geburtstag",
    "anniversaire",
    "cumpleaños",
    "aniversário",
    "sinh nhật",
    "doğum günü"
  ];
  const all = contentFor(markers.map((marker, index) => `${marker} (${2023 + index})`));
  assert.equal(all.additionalEntries, markers.length);
  assert.equal(all.birthdayEntries, markers.length);
});

test("ko-kr Character Archive first-fill birthday records pay the media row", () => {
  const records = Array.from({ length: 4 }, (_, index) => [
    `[생일] 편지(${2023 + index})`,
    `편지 설명 ${index + 1}입니다.`
  ]);
  const { snapshot } = scoreArticleView({
    id: ENTRY_ID,
    lang: "ko-kr",
    apis: {
      "ko-kr": { data: { page: characterPage(0, records) } },
      "en-us": { data: { page: englishCharacterPage() } }
    }
  });

  const mediaRows = snapshot.rows.filter((row) => row.ruleId === "media-module");
  assert.equal(mediaRows.length, 1);
  assert.equal(mediaRows[0].module, "더 알아보기");
  assert.equal(mediaRows[0].name, "Media");
  assert.equal(mediaRows[0].qty, 4);
  assert.equal(mediaRows[0].min, 200);
  assert.equal(mediaRows[0].max, 200);
  assert.equal(mediaRows[0].locMin, 160);
  assert.equal(mediaRows[0].locMax, 160);
  assert.equal(snapshot.rows.filter((row) => row.ruleId === "additional-information-added").length, 0);
});

test("ko-kr Character Archive editor delta pays media for added birthday records", () => {
  const records = (count) =>
    Array.from({ length: count }, (_, index) => [
      `[생일] 편지(${2023 + index})`,
      `편지 설명 ${index + 1}입니다.`
    ]);
  const view = editorViewFor(characterPage(3, records(7)), characterPage(2, records(2)));

  const additional = view.modules.find((item) => String(item.module.id) === "27");
  assert.ok(additional, "additional information module must be present in editor delta");
  assert.equal(additional.rows.length, 1);
  assert.equal(additional.rows[0].rule?.id, "media-module");
  assert.equal(additional.rows[0].quantity, 5);
  assert.equal(additional.rows[0].reward.min, 250);
  assert.equal(additional.rows[0].reward.max, 250);
  assert.equal(additional.rows[0].localization.min, 200);
  assert.equal(additional.rows[0].localization.max, 200);
  assert.equal(view.totalMin, 280);
  assert.equal(view.localizationMin, 230);
});
