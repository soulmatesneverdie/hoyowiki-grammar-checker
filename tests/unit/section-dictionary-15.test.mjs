import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow } from "../helpers/core-node.mjs";

function canon(core, input) {
  return core.englishSectionName(input).toLowerCase();
}

test("achievements names from all 15 wiki languages map to one canonical value", () => {
  const cases = [
    ["en-us", "Achievements", "achievements"],
    ["ru-ru", "Достижения", "achievements"],
    ["zh-cn", "成就", "achievements"],
    ["zh-tw", "成就", "achievements"],
    ["ja-jp", "アチーブメント", "achievements"],
    ["ko-kr", "업적", "achievements"],
    ["es-es", "Logros", "achievements"],
    ["fr-fr", "Succès", "achievements"],
    ["de-de", "Erfolge", "achievements"],
    ["pt-pt", "Conquistas", "achievements"],
    ["id-id", "Prestasi", "achievements"],
    ["vi-vn", "Thành tựu", "achievements"],
    ["th-th", "ความสำเร็จ", "achievements"],
    ["tr-tr", "Başarım", "achievements"],
    ["it-it", "Obiettivi", "quest objectives"]
  ];
  for (const [lang, input, expected] of cases) {
    const { core } = coreWindow(lang);
    assert.equal(canon(core, input), expected, `${lang} ${input}`);
  }
});

test("localized section names map to canonical tutorial, guide, location and achievements values", () => {
  const { core } = coreWindow("en-us");
  const cases = [
    ["Обучение", "tutorial"],
    ["Anleitung", "tutorial"],
    ["チュートリアル", "tutorial"],
    ["Tutorial", "tutorial"],
    ["Руководство", "guide"],
    ["Guía", "guide"],
    ["Leitfaden", "guide"],
    ["ガイド", "guide"],
    ["Interactive Map", "interactive map"],
    ["Valiant Chronicles", "valiant chronicles"],
    ["Crônicas Valorosas", "valiant chronicles"],
    ["Местоположение", "location"],
    ["Интерактивная карта", "location"],
    ["Mapa Interativo", "location"],
    ["Localização", "location"],
    ["位置", "location"],
    ["Ubicación", "location"],
    ["Vị trí", "location"],
    ["Vị trí thoại", "dialogue location"],
    ["Анимации", "animations"],
    ["アニメーション", "animations"],
    ["Animationen", "animations"],
    ["Дополнительная информация", "additional information"],
    ["Información adicional", "additional information"],
    ["Weitere Informationen", "additional information"],
    ["Музыка", "music"],
    ["Ресурсы", "loot"],
    ["Получаемые ресурсы", "loot"],
    ["戦利品", "loot"],
    ["드롭", "loot"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(canon(core, input), expected, input);
  }
});

test("localized weapon section names map to canonical source, forging, related and recommended values", () => {
  const { core } = coreWindow("en-us");
  const cases = [
    ["Источник", "source"],
    ["Origem", "source"],
    ["Fuente", "source"],
    ["Obtención", "source"],
    ["Quelle", "source"],
    ["Sumber", "source"],
    ["Nguồn", "source"],
    ["Ковка", "forging"],
    ["Fabricação", "forging"],
    ["Forja", "forging"],
    ["Schmieden", "forging"],
    ["Связанное оружие", "related weapons"],
    ["Armas relacionadas", "related weapons"],
    ["Verwandte Waffen", "related weapons"],
    ["Рекомендуемые персонажи", "recommended characters"],
    ["Personagens recomendados", "recommended characters"],
    ["Empfohlene Charaktere", "recommended characters"]
  ];
  for (const [input, expected] of cases) {
    assert.equal(canon(core, input), expected, input);
  }
});

test("localized media and dialogue module names map to canonical Media and Dialogue", () => {
  const { core } = coreWindow("en-us");
  const mediaCases = ["Notícias", "Média", "Mídia", "Medien", "Medios", "メディア", "미디어", "媒体", "媒體", "มีเดีย", "Truyền Thông", "Medya"];
  for (const input of mediaCases) {
    assert.equal(core.englishSectionName(input), "Media", input);
    assert.equal(core.moduleEnglishTitle(input, "customize", ""), "Media", input);
  }
  const dialogueCases = [
    ["Dialogue", "Dialogue"],
    ["Dialogo", "Dialogue"],
    ["Dialoghi", "Dialogue"],
    ["Diálogo", "Dialogue"],
    ["Diálogos", "Dialogue"],
    ["Dialog", "Dialogue"],
    ["Dialoge", "Dialogue"],
    ["Диалог", "Dialogue"],
    ["Диалоги", "Dialogue"],
    ["Hội Thoại", "Dialogue"],
    ["대화", "Dialogue"],
    ["对话", "Dialogue"],
    ["對話", "Dialogue"],
    ["対話", "Dialogue"],
    ["会話", "Dialogue"],
    ["บทสนทนา", "Dialogue"]
  ];
  for (const [input, expected] of dialogueCases) {
    assert.equal(core.englishSectionName(input), expected, input);
    assert.equal(core.moduleEnglishTitle(input, "customize", ""), expected, input);
  }
});

test("module English titles use the same canonical values", () => {
  const { core } = coreWindow("en-us");
  assert.equal(core.moduleEnglishTitle("Достижения", "customize", ""), "Achievements");
  assert.equal(core.moduleEnglishTitle("Руководство", "customize", ""), "guide");
  assert.equal(core.moduleEnglishTitle("Crônicas Valorosas", "customize", ""), "valiant chronicles");
  assert.equal(core.moduleEnglishTitle("戦利品", "customize", ""), "Loot");
  assert.equal(core.moduleEnglishTitle("Anleitung", "customize", ""), "Tutorial");
});
