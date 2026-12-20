import assert from "node:assert/strict";
import test from "node:test";
import { scoreArticleView } from "../helpers/core-node.mjs";

function page(id, name, menu, modules) {
  return {
    id,
    name,
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: menu,
    modules: modules.map((module) => ({
      id: module.id,
      name: module.name,
      components: [
        { component_id: "customize", data: JSON.stringify({ data: module.html || "" }) }
      ]
    }))
  };
}

function score(id, lang, newPage, englishPage) {
  return scoreArticleView({
    id,
    lang,
    apis: {
      "en-us": { data: { page: englishPage } },
      [lang]: { data: { page: newPage } }
    }
  });
}

const gold = (text) =>
  `<p><strong><span style="color: rgb(255, 215, 128)">${text}</span></strong><br>Relation text.</p>`;

const relationshipHtml = (heading) =>
  `<table><tbody><tr><td><h1 style="text-align: center"><strong><span style="color: rgb(255, 255, 255)">${heading}</span></strong></h1></td></tr></tbody></table>` +
  gold("About One:") +
  gold("About Two:");

const englishLore = (id) =>
  page(id, "Test", "Character Archive", [
    { id: "35", name: "Lore", html: "" },
    { id: "34", name: "Weapon and Artifact Recommendations", html: "" }
  ]);

test("localized relationship headings count gold blocks without section flags", () => {
  const cases = [
    ["ko-kr", "캐릭터 도감", "배경", "35", "인물 관계"],
    ["th-th", "คู่มือตัวละคร", "เรื่องราว", "35", "ความสัมพันธ์ของตัวละคร"],
    ["vi-vn", "Thư Viện Nhân Vật", "Câu Chuyện", "34", "Giới Thiệu Nhân Vật"],
    ["id-id", "Arsip Karakter", "Kisah", "35", "Hubungan Karakter"]
  ];
  for (const [lang, menu, moduleTitle, moduleId, heading] of cases) {
    const newPage = page("3336", "Test", menu, [
      { id: moduleId, name: moduleTitle, html: relationshipHtml(heading) }
    ]);
    const { snapshot, view } = score("3336", lang, newPage, englishLore("3336"));
    const row = snapshot.rows.find((item) => item.ruleId === "char-relationship");
    assert.ok(row, `${lang} ${heading}: relationship row expected: ${JSON.stringify(snapshot.rows)}`);
    assert.equal(row.qty, 2, `${lang} ${heading}: quantity`);
    assert.equal(row.min, 80, `${lang} ${heading}: original points`);
    assert.equal(row.max, 80, `${lang} ${heading}: original max`);
    assert.equal(row.locMin, 40, `${lang} ${heading}: localization points`);
    assert.equal(row.locMax, 40, `${lang} ${heading}: localization max`);
    assert.equal((view.sectionFlags || []).length, 0, `${lang} ${heading}: no section flag`);
  }
});

test("vi quest entries split full and incomplete formats", () => {
  const html =
    `<h1 style="text-align: center"><strong><span style="color: rgb(255, 255, 255)">Nhiệm Vụ Truyền Thuyết</span></strong></h1><p></p>` +
    `<h3>Chương Đầy Đủ</h3><p></p><p></p><custom-image url="https://example.com/full.png"></custom-image>` +
    `<p>Đoạn mô tả nhiệm vụ đầy đủ với nội dung đủ dài để tính là văn bản mô tả.</p><p></p>` +
    `<p><strong>Nhân Vật:</strong></p><p></p><p><custom-entry name="Alhaitham" displaystyle="card" menuid=""></custom-entry></p><p></p>` +
    `<h3>Chương Thiếu</h3><p></p><p></p><custom-image url="https://example.com/incomplete.png"></custom-image>` +
    `<p><strong>Nhân Vật:</strong></p><p></p><p><custom-entry name="Alhaitham" displaystyle="card" menuid=""></custom-entry></p><p></p>`;
  const newPage = page("3336", "Test", "Thư Viện Nhân Vật", [
    { id: "34", name: "Câu Chuyện", html }
  ]);
  const { snapshot, view } = score("3336", "vi-vn", newPage, englishLore("3336"));
  const full = snapshot.rows.find((item) => item.ruleId === "char-quest-description");
  const incomplete = snapshot.rows.find(
    (item) => item.ruleId === "char-quest-description-incomplete"
  );
  assert.ok(full, `full quest row expected: ${JSON.stringify(snapshot.rows)}`);
  assert.equal(full.qty, 1);
  assert.equal(full.min, 80);
  assert.equal(full.max, 80);
  assert.equal(full.locMin, 60);
  assert.equal(full.locMax, 60);
  assert.ok(incomplete, `incomplete quest row expected: ${JSON.stringify(snapshot.rows)}`);
  assert.equal(incomplete.qty, 1);
  assert.equal(incomplete.min, 20);
  assert.equal(incomplete.max, 20);
  assert.equal(incomplete.locMin, 10);
  assert.equal(incomplete.locMax, 10);
  assert.equal((view.sectionFlags || []).length, 0);
});

test("ko media section counts one rich entry and one banner link entry", () => {
  const html =
    `<table><tbody><tr><td><h1 style="text-align: center"><strong><span style="color: rgb(255, 255, 255)">캐릭터 소개</span></strong></h1></td></tr></tbody></table>` +
    `<h3>소개 문단</h3><p>URL: https://www.hoyolab.com/article/14263691</p>` +
    `<h3><custom-image url="https://example.com/a.png"></custom-image><strong><span style="color: rgba(255,255,255,1)">소개 글</span></strong></h3>` +
    `<p><span style="color: rgba(255,224,75,1)">2026/11/07</span></p>` +
    `<p>본문 텍스트입니다. 미디어 소개글의 본문으로 충분히 긴 텍스트입니다.</p>` +
    `<custom-post posts="123"></custom-post><p></p>` +
    `<h3>배너 전용</h3><custom-post posts="111,222"></custom-post><p></p>`;
  const newPage = page("13836", "다니카", "캐릭터 도감", [
    { id: "35", name: "배경", html }
  ]);
  const english = page("13836", "Danica", "Character Archive", [
    { id: "35", name: "Lore", html: "" }
  ]);
  const { snapshot, view } = score("13836", "ko-kr", newPage, english);
  const row = snapshot.rows.find((item) => item.ruleId === "media-module");
  assert.ok(row, `media row expected: ${JSON.stringify(snapshot.rows)}`);
  assert.equal(row.qty, 3);
  assert.equal(row.min, 90);
  assert.equal(row.max, 90);
  assert.equal(row.locMin, 60);
  assert.equal(row.locMax, 60);
  assert.equal(row.name, "Media");
  assert.equal((view.sectionFlags || []).length, 0);
});

test("es weapon Gachapón Promocional subsection pays the banners rate", () => {
  const html =
    `<h3>Fuente</h3><h4>Gachapón Promocional</h4>` +
    `<table><tbody><tr><td><p>Banner.</p></td></tr></tbody></table>`;
  const newPage = page("2042", "Arma", "Armas", [
    { id: "39", name: "Propiedades", html }
  ]);
  const english = page("2042", "Weapon", "Weapons", [
    {
      id: "39",
      name: "Properties",
      html:
        `<h3>Source</h3><h4>Event Wish</h4>` +
        `<table><tbody><tr><td><p>Banner.</p></td></tr></tbody></table>`
    }
  ]);
  const { snapshot } = score("2042", "es-es", newPage, english);
  const row = snapshot.rows.find((item) => item.ruleId === "2.2/weapons/banners");
  assert.ok(row, `banners row expected: ${JSON.stringify(snapshot.rows)}`);
  assert.equal(row.qty, 1);
  assert.equal(row.min, 50);
  assert.equal(row.max, 50);
  assert.equal(row.locMin, 40);
  assert.equal(row.locMax, 40);
  assert.equal(row.name, "Banners");
});
