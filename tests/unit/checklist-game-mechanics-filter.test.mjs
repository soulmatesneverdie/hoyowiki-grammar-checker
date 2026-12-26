import assert from "node:assert/strict";
import test from "node:test";
import { scoreArticleView } from "../helpers/core-node.mjs";

const ENTRY_ID = "9999";

const CHECKLIST = {
  translationChecklist: {
    by_entry: {
      [ENTRY_ID]: [
        {
          sheet: "Game Mechanics",
          kind: "game_mechanics",
          scope: "article",
          group: "",
          name: "Test GM",
          entry_id: 9999,
          reward: 1100
        },
        {
          sheet: "Game Mechanics",
          kind: "game_mechanics",
          scope: "article",
          group: "",
          name: "Test GM (update)",
          entry_id: 9999,
          reward: 380
        }
      ]
    }
  }
};

function moduleOf(id, name, html) {
  return {
    id,
    name,
    components: [{ component_id: "customize", data: JSON.stringify({ data: html }) }]
  };
}

function page({ name, menu, desc, modules, filterIds }) {
  const result = {
    id: ENTRY_ID,
    name,
    desc,
    version: "2",
    menu_name: menu,
    menu_id: "14",
    modules
  };
  if (filterIds !== null) {
    result.filter_values = {
      tutorial_type: {
        key: null,
        value_types: filterIds.map((id) => ({ id, value: "x" })),
        values: []
      }
    };
  }
  return result;
}

function score(filterIds) {
  const russianModules = [
    moduleOf(
      "21",
      "Характеристики",
      "<h3>Свойства</h3><table><tbody><tr><td>Имя.</td><td>Значение.</td></tr></tbody></table>"
    ),
    moduleOf(
      "33",
      "Галерея",
      '<p>Gallery text.</p><custom-image url="https://example.com/a.png"></custom-image>'
    )
  ];
  const englishModules = [
    moduleOf(
      "21",
      "Attributes",
      "<h3>Properties</h3><table><tbody><tr><td>Name.</td><td>Value.</td></tr></tbody></table>"
    ),
    moduleOf("33", "Gallery", "")
  ];
  return scoreArticleView({
    id: ENTRY_ID,
    lang: "ru-ru",
    apis: {
      "ru-ru": {
        data: {
          page: page({
            name: "Тест",
            menu: "Обучение",
            desc: "<p>Описание.</p>",
            modules: russianModules,
            filterIds
          })
        }
      },
      "en-us": {
        data: {
          page: page({
            name: "Test GM",
            menu: "Tutorial",
            desc: "<p>Description.</p>",
            modules: englishModules,
            filterIds
          })
        }
      }
    },
    checklist: CHECKLIST
  });
}

const WHOLE_ARTICLE_ROW = {
  module: "Game Mechanics — вся статья",
  included: true,
  name: "Game Mechanics — вся статья",
  ruleId: "checklist-Game Mechanics",
  qty: 1,
  min: 1480,
  max: 1480,
  locMin: 1480,
  locMax: 1480
};

const WHOLE_ARTICLE_TOTALS = {
  orig: { min: 1480, max: 1480 },
  loc: { min: 1480, max: 1480 }
};

const MODULE_ROWS = [
  {
    module: "Abstract",
    included: true,
    name: "Icons & Description / Attributes",
    ruleId: "2.2/tutorial+offering/icons-description+attributes",
    qty: 1,
    min: 10,
    max: 10,
    locMin: 10,
    locMax: 10
  },
  {
    module: "Характеристики",
    included: true,
    name: "Icons & Description / Attributes",
    ruleId: "2.2/tutorial+offering/icons-description+attributes",
    qty: 1,
    min: 10,
    max: 10,
    locMin: 10,
    locMax: 10
  },
  {
    module: "Галерея",
    included: true,
    name: "Gallery",
    ruleId: "edit-gallery-10",
    qty: 1,
    min: 10,
    max: 10,
    locMin: 10,
    locMax: 10
  }
];

const plain = (value) => JSON.parse(JSON.stringify(value));

test("game mechanics checklist applies whole-article flat when filter 4166 is present", () => {
  const { view, snapshot } = score(["4166"]);
  assert.equal(view.wholeArticle, true);
  assert.deepEqual(plain(snapshot.rows), [WHOLE_ARTICLE_ROW]);
  assert.deepEqual(plain(snapshot.totals), WHOLE_ARTICLE_TOTALS);
});

test("game mechanics checklist does not apply whole-article flat without filter 4166", () => {
  const { view, snapshot } = score(["4001"]);
  assert.equal(view.wholeArticle, false);
  assert.equal(
    snapshot.rows.some(
      (row) => row.module === "checklist-Game Mechanics" || row.ruleId === "checklist-Game Mechanics"
    ),
    false
  );
  assert.deepEqual(plain(snapshot.rows), MODULE_ROWS);
  assert.deepEqual(plain(snapshot.totals), {
    orig: { min: 30, max: 30 },
    loc: { min: 30, max: 30 }
  });
  assert.deepEqual(plain(view.warnings), []);
});

test("game mechanics checklist applies whole-article flat with no filter signal", () => {
  const { view, snapshot } = score(null);
  assert.equal(view.wholeArticle, true);
  assert.deepEqual(plain(snapshot.rows), [WHOLE_ARTICLE_ROW]);
  assert.deepEqual(plain(snapshot.totals), WHOLE_ARTICLE_TOTALS);
});
