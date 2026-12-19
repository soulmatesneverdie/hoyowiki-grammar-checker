import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";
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

function auditViewFor(newPage, oldPage) {
  const { core } = coreWindow("ko-kr");
  const rules = rulesFor(core, {});
  const englishPage = {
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
  const english = core.englishReference(englishPage);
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
  assert.equal(additional.editRows[0].rule?.sections?.[0], "Additional Information");
  assert.equal(additional.editRows[0].quantity, 5);
  assert.equal(additional.suggested, 150);
  assert.equal(additional.localization, 100);

  assert.equal(
    view.rows.reduce((total, row) => total + (Number(row.suggested) || 0), 0),
    180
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
});
