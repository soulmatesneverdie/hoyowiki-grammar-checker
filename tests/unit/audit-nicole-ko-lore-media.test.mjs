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

const actBlock = (name, entryName, subquests) =>
  `<h3><strong>${name}</strong></h3>` +
  `<p><custom-entry name="${entryName}" menuid="28"></custom-entry></p>` +
  `<p>${name} 설명 문장입니다.</p>` +
  `<ol>${subquests.map((subquest) => `<li>${subquest}</li>`).join("")}</ol>`;

test("ko-kr Nicole shared intro image does not make the first quest act full", () => {
  const html =
    `<h1>관련 임무</h1><h2>마신 임무</h2>` +
    `<table><tbody>` +
    `<tr><td><p><custom-image url="https://example.com/shared.png"></custom-image></p>` +
    `<p>공월의 노래 소개 문단 텍스트입니다.</p></td></tr>` +
    `<tr><td>` +
    actBlock("공월의 노래 제5막", "달밤의 서사시", ["하위 임무 일", "하위 임무 이"]) +
    actBlock("제6막", "안단테", ["하위 임무 일", "하위 임무 이", "하위 임무 삼"]) +
    `</td></tr>` +
    `<tr><td>${actBlock("제7막", "세 번째 달", ["하위 임무 일"])}</td></tr>` +
    `<tr><td>${actBlock("제8막", "네 번째 달", ["하위 임무 일"])}` +
    `<p>주요 등장 인물</p><p><custom-entry name="니콜" menuid="2"></custom-entry></p></td></tr>` +
    `</tbody></table>`;
  const snapshot = scoreWhole(html);
  const full = snapshot.rows.find((item) => item.ruleId === "char-quest-description");
  assert.equal(full, undefined, `no full quest row expected: ${JSON.stringify(snapshot.rows)}`);
  const incomplete = snapshot.rows.find((item) => item.ruleId === "char-quest-description-incomplete");
  assert.ok(incomplete, `incomplete quest row expected: ${JSON.stringify(snapshot.rows)}`);
  assert.equal(incomplete.qty, 4);
  assert.equal(incomplete.min, 80);
  assert.equal(incomplete.max, 80);
  assert.equal(incomplete.locMin, 40);
  assert.equal(incomplete.locMax, 40);
});

test("ko-kr Alhaitham-shaped per-act images in the heading cell keep full quest entries", () => {
  const html =
    `<h1>관련 임무</h1><h2>마신 임무</h2>` +
    `<table><tbody>` +
    `<tr><td><p><custom-image url="https://example.com/act2.png"></custom-image></p>` +
    actBlock("제3장 제2막", "여명을 밝히는 천 송이 장미", []) +
    `</td></tr>` +
    `<tr><td><p><custom-image url="https://example.com/act3.png"></custom-image></p>` +
    actBlock("제3장 제3막", "미몽과 허상 그리고 기만", []) +
    actBlock("제3장 제4막", "적토의 왕과 세 순례자", []) +
    `</td></tr>` +
    `</tbody></table>`;
  const snapshot = scoreWhole(html);
  const full = snapshot.rows.find((item) => item.ruleId === "char-quest-description");
  assert.ok(full, `full quest row expected: ${JSON.stringify(snapshot.rows)}`);
  assert.equal(full.qty, 2);
  assert.equal(full.min, 160);
  assert.equal(full.max, 160);
  assert.equal(full.locMin, 120);
  assert.equal(full.locMax, 120);
  const incomplete = snapshot.rows.find((item) => item.ruleId === "char-quest-description-incomplete");
  assert.ok(incomplete, `incomplete quest row expected: ${JSON.stringify(snapshot.rows)}`);
  assert.equal(incomplete.qty, 1);
  assert.equal(incomplete.min, 20);
  assert.equal(incomplete.max, 20);
  assert.equal(incomplete.locMin, 10);
  assert.equal(incomplete.locMax, 10);
});

function auditLoreViewFor(newHtml, oldHtml) {
  const { core } = coreWindow("ko-kr");
  const rules = rulesFor(core, {});
  const english = core.englishReference(englishLorePage());
  const newPage = lorePage(newHtml);
  const oldPage = lorePage(oldHtml);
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
      auditId: "test-nicole-ko-lore-media-banners",
      entryId: ENTRY_ID,
      lang: "ko-kr",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "35",
          module_name: "배경",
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

const richEntry = (title, post) =>
  `<h3><custom-image url="https://example.com/${post}.png"></custom-image><strong>${title}</strong></h3>` +
  `<p>2026/01/07</p>` +
  `<p>미디어 소개글의 본문으로 충분히 긴 텍스트입니다.</p>` +
  `<custom-post posts="${post}"></custom-post>`;

const bannerSegment = (title, posts) =>
  `<h2>${title}</h2><table><tbody><tr><td><custom-post posts="${posts.join(",")}"></custom-post></td></tr></tbody></table>`;

const MEDIA_OLD =
  `<h1>캐릭터 소개</h1>` +
  richEntry("첫 번째 소개글", "101") +
  richEntry("두 번째 소개글", "102") +
  richEntry("세 번째 소개글", "103");

const MEDIA_NEW =
  `<h1>캐릭터 소개</h1>` +
  richEntry("첫 번째 소개글", "101") +
  richEntry("두 번째 소개글", "102") +
  richEntry("새 소개글", "104") +
  bannerSegment("버전 업데이트", ["103", "105", "106"]) +
  bannerSegment("이벤트", ["107", "108"]) +
  bannerSegment("기타", ["109"]);

test("ko-kr Nicole standalone banner segments pay gross on top of the net media delta", () => {
  const view = auditLoreViewFor(MEDIA_NEW, MEDIA_OLD);
  const lore = view.rows.find((row) => String(row.id) === "35");
  assert.ok(lore, "lore module row must exist");
  const media = (lore.editRows || []).find((row) => row.rule?.id === "media-module");
  assert.ok(media, `media edit row expected: ${JSON.stringify(lore.editRows)}`);
  assert.equal(media.reward.min, 240);
  assert.equal(media.reward.max, 240);
  assert.equal(media.localization.min, 120);
  assert.equal(media.localization.max, 120);
  assert.equal(media.quantity, 12);
  assert.equal(lore.suggested, 240);
  assert.equal(lore.localization, 120);
});

test("ko-kr Nicole whole media view keeps rich and link rates without the banner gross term", () => {
  const snapshot = scoreWhole(MEDIA_NEW);
  const row = snapshot.rows.find((item) => item.ruleId === "media-module");
  assert.ok(row, `media row expected: ${JSON.stringify(snapshot.rows)}`);
  assert.equal(row.qty, 9);
  assert.equal(row.min, 270);
  assert.equal(row.max, 270);
  assert.equal(row.locMin, 180);
  assert.equal(row.locMax, 180);
});

test("ko-kr Nicole unchanged banner block pays no gross term when other lore text changes", () => {
  const mediaHtml =
    `<h1>캐릭터 소개</h1>` +
    richEntry("첫 번째 소개글", "201") +
    bannerSegment("버전 업데이트", ["202", "203"]);
  const view = auditLoreViewFor(
    mediaHtml + `<h1>인물 관계</h1>` + goldName("니콜: 페이몬에 대해"),
    mediaHtml + `<h1>인물 관계</h1>` + goldName("니콜: 여행자에 대해")
  );
  const lore = view.rows.find((row) => String(row.id) === "35");
  assert.ok(lore, "lore module row must exist");
  const media = (lore.editRows || []).find((row) => row.rule?.id === "media-module");
  assert.equal(media, undefined, `no media gain expected: ${JSON.stringify(lore.editRows)}`);
  assert.equal(lore.suggested, 0);
});
