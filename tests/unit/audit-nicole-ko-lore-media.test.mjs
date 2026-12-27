import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor, scoreArticleView } from "../helpers/core-node.mjs";

const ENTRY_ID = "10622";

function textualPage(records) {
  return {
    id: ENTRY_ID,
    name: "니콜",
    desc: "<p>설명입니다.</p>",
    version: "2",
    menu_name: "캐릭터 도감",
    modules: [
      {
        id: "27",
        name: "더 알아보기",
        components: [
          {
            component_id: "textual_research",
            data: JSON.stringify({
              list: records.map((record) => ({
                title: record.title,
                desc: record.desc,
                ...(record.img ? { img: record.img } : {})
              }))
            })
          }
        ]
      }
    ]
  };
}

function englishTextualPage() {
  return {
    id: ENTRY_ID,
    name: "Nicole",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Character Archive",
    modules: [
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
  const english = core.englishReference(englishTextualPage());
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
      auditId: "test-nicole-ko-lore-media-additional",
      entryId: ENTRY_ID,
      lang: "ko-kr",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "27",
          module_name: "더 알아보기",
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

const publishedRecords = [
  { title: "니콜의 조그만 깜짝 선물", desc: "<p>제목: 니콜의 조그만 깜짝 선물입니다.</p>" },
  { title: "[생일] 편지(2026)", desc: "<p>편지 설명입니다.</p>" }
];

const addedMediaRecords = [
  {
    title: "새 일러스트 기록(2026)",
    desc: '<p>일러스트 설명입니다.</p><custom-post posts="999001"></custom-post>',
    img: "https://example.com/illust.png"
  },
  {
    title: "새 달력 월페이퍼(2026)",
    desc: "<p>월페이퍼 설명입니다.</p><p>https://genshin.hoyoverse.com/ko/news/detail/165919</p>",
    img: "https://example.com/wallpaper.png"
  }
];

test("ko-kr Nicole Additional records with image and link pay the media rate", () => {
  const view = auditViewFor(
    textualPage([...publishedRecords, ...addedMediaRecords]),
    textualPage(publishedRecords)
  );
  const additional = view.rows.find((row) => String(row.id) === "27");
  assert.ok(additional, "additional information module row must exist");
  assert.equal(additional.editRows?.length, 1);
  assert.equal(additional.editRows[0].rule?.id, "media-module");
  assert.equal(additional.editRows[0].quantity, 2);
  assert.equal(additional.editRows[0].reward.min, 100);
  assert.equal(additional.editRows[0].reward.max, 100);
  assert.equal(additional.editRows[0].localization.min, 80);
  assert.equal(additional.editRows[0].localization.max, 80);
  assert.equal(additional.suggested, 100);
  assert.equal(additional.localization, 80);
  assert.equal(additional.scoringModule?.additionalEntries, 4);
  assert.equal(additional.scoringModule?.additionalMediaEntries, 3);
});

test("ko-kr Nicole Additional image without link and link without image pay 30 each", () => {
  const view = auditViewFor(
    textualPage([
      ...publishedRecords,
      {
        title: "이미지만 있는 기록",
        desc: "<p>링크 없는 설명입니다.</p>",
        img: "https://example.com/only-image.png"
      },
      {
        title: "링크만 있는 기록",
        desc: '<p>링크 설명입니다.</p><custom-post posts="999002"></custom-post>'
      }
    ]),
    textualPage(publishedRecords)
  );
  const additional = view.rows.find((row) => String(row.id) === "27");
  assert.ok(additional, "additional information module row must exist");
  assert.equal(additional.editRows?.length, 1);
  assert.equal(additional.editRows[0].rule?.id, "additional-information-added");
  assert.equal(additional.editRows[0].quantity, 2);
  assert.equal(additional.editRows[0].reward.min, 60);
  assert.equal(additional.editRows[0].reward.max, 60);
  assert.equal(additional.editRows[0].localization.min, 40);
  assert.equal(additional.editRows[0].localization.max, 40);
  assert.equal(additional.suggested, 60);
  assert.equal(additional.scoringModule?.additionalMediaEntries, 1);
});

test("ko-kr Nicole Additional birthday record without image or link keeps the media rate", () => {
  const view = auditViewFor(
    textualPage([...publishedRecords, { title: "[생일] 편지(2027)", desc: "<p>새 편지입니다.</p>" }]),
    textualPage(publishedRecords)
  );
  const additional = view.rows.find((row) => String(row.id) === "27");
  assert.ok(additional, "additional information module row must exist");
  assert.equal(additional.editRows?.length, 1);
  assert.equal(additional.editRows[0].rule?.id, "media-module");
  assert.equal(additional.editRows[0].quantity, 1);
  assert.equal(additional.editRows[0].reward.min, 50);
  assert.equal(additional.editRows[0].localization.min, 40);
  assert.equal(additional.scoringModule?.birthdayEntries, 2);
  assert.equal(additional.scoringModule?.additionalMediaEntries, 2);
});

test("ko-kr Nicole published Additional records count birthday and image-link records once", () => {
  const { core } = coreWindow("ko-kr");
  const content = core.extractContent({
    components: [
      {
        component_id: "textual_research",
        data: JSON.stringify({
          list: [
            { title: "니콜의 조그만 깜짝 선물", desc: "<p>설명입니다.</p>" },
            { title: "[생일] 편지(2026)", desc: "<p>편지입니다.</p>" },
            {
              title: "[생일] SNS 및 일러스트(2026)",
              desc: "<p>일러스트입니다.</p><p>https://www.hoyolab.com/article/123</p>",
              img: "https://example.com/birthday.png"
            },
            {
              title: "[달력 월페이퍼] 원신 9월 달력 월페이퍼(2026)",
              desc: "<p>월페이퍼입니다.</p><p>https://genshin.hoyoverse.com/ko/news/detail/165919</p>",
              img: "https://example.com/calendar.png"
            }
          ]
        })
      }
    ]
  });
  assert.equal(content.additionalEntries, 4);
  assert.equal(content.birthdayEntries, 2);
  assert.equal(content.additionalMediaEntries, 3);
});

function lorePage(html) {
  return {
    id: ENTRY_ID,
    name: "니콜",
    desc: "<p>설명입니다.</p>",
    version: "2",
    menu_name: "캐릭터 도감",
    modules: [
      {
        id: "35",
        name: "배경",
        components: [{ component_id: "customize", data: JSON.stringify({ data: html }) }]
      }
    ]
  };
}

function englishLorePage() {
  return {
    id: ENTRY_ID,
    name: "Nicole",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Character Archive",
    modules: [
      {
        id: "35",
        name: "Lore",
        components: [{ component_id: "customize", data: JSON.stringify({ data: "" }) }]
      }
    ]
  };
}

function scoreWhole(html) {
  return scoreArticleView({
    id: ENTRY_ID,
    lang: "ko-kr",
    apis: {
      "ko-kr": { data: { page: lorePage(html) } },
      "en-us": { data: { page: englishLorePage() } }
    }
  }).snapshot;
}

const goldName = (text) =>
  `<p><strong><span style="color: rgb(255, 214, 128)">${text}</span></strong></p><p>관계 설명 문장입니다.</p>`;

test("ko-kr Nicole heading-named relationships count beside gold paragraph names", () => {
  const html =
    `<h1>인물 관계</h1>` +
    `<h3>개요</h3><p>개요 설명 문장입니다.</p>` +
    goldName("니콜: 앨리스에 대해·만남") +
    goldName("니콜: 두린에 대해") +
    goldName("니콜: 페이몬에 대해") +
    `<h3>캐릭터 음성</h3>` +
    `<h3>니콜: 캐릭터 스토리5</h3><p>스토리 설명 문장입니다.</p>` +
    `<h3>니콜: 「경계 통행권」</h3><p>통행권 설명 문장입니다.</p>`;
  const snapshot = scoreWhole(html);
  const row = snapshot.rows.find((item) => item.ruleId === "char-relationship");
  assert.ok(row, `relationship row expected: ${JSON.stringify(snapshot.rows)}`);
  assert.equal(row.qty, 5);
  assert.equal(row.min, 200);
  assert.equal(row.max, 200);
  assert.equal(row.locMin, 100);
  assert.equal(row.locMax, 100);
});
