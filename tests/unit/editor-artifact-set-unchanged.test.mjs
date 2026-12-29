import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "13915";

const PIECES = {
  flower_of_life: {
    title: "Цветок благосклонности",
    position: "Цветок жизни",
    desc: "Неувядающий цветок, символ процветания.",
    icon_url: "https://example.com/flower.png"
  },
  sands_of_eon: {
    title: "Перо принятия судьбы",
    position: "Перо смерти",
    desc: "Это неувядающее перо олицетворяет верность небесам.",
    icon_url: "https://example.com/feather.png"
  }
};

function reversedPayload(payload) {
  const out = {};
  for (const key of Object.keys(payload).reverse()) {
    const piece = payload[key];
    const reversedPiece = {};
    for (const field of Object.keys(piece).reverse()) reversedPiece[field] = piece[field];
    out[key] = reversedPiece;
  }
  return out;
}

function artifactPage(payload) {
  return {
    id: ENTRY_ID,
    name: "Эпохальное пришествие",
    desc: "",
    version: "1",
    menu_name: "Артефакты",
    modules: [
      {
        id: "15",
        name: "Комплект",
        components: [{ component_id: "artifact_list", data: JSON.stringify(payload) }]
      }
    ]
  };
}

function scoreEditor(draftPage, basePage) {
  const { core } = coreWindow("ru-ru");
  const rules = rulesFor(core, {});
  const analysis = core.articleAnalysis({
    entryId: ENTRY_ID,
    page: draftPage,
    english: null,
    caps: rules.caps,
    pageMenu: draftPage.menu_name || "",
    breadcrumbMenu: () => ""
  });
  const env = {
    rules,
    english: null,
    lang: "ru-ru",
    placeName: core.placeNameState([draftPage], () => false, true),
    filterIds: core.filterIdsOf([draftPage]),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  return core.editorView({
    env,
    analysis,
    draftPage,
    basePage,
    staff: {},
    english: null,
    checklist: null,
    specialLore: false
  });
}

test("unchanged artifact Set with reordered payload keys earns nothing in editor delta", () => {
  const published = artifactPage(PIECES);
  const draft = artifactPage(reversedPayload(PIECES));
  const view = scoreEditor(draft, published);
  const setModule = view.modules.find((item) => String(item.module.id) === "15");
  const setRows = setModule ? setModule.rows : [];
  assert.equal(setRows.length, 0, `unchanged Set must have no reward rows: ${JSON.stringify(setRows)}`);
  assert.equal(view.totalMin, 0, `unchanged Set must pay 0 in editor delta, got ${view.totalMin}`);
});

test("unchanged artifact Set with tiptap-wrapped descriptions earns nothing in editor delta", () => {
  const published = artifactPage(PIECES);
  const draftPieces = structuredClone(PIECES);
  for (const piece of Object.values(draftPieces)) {
    piece.desc = `<p>${piece.desc}</p>`;
  }
  const draft = artifactPage(reversedPayload(draftPieces));
  const view = scoreEditor(draft, published);
  const setModule = view.modules.find((item) => String(item.module.id) === "15");
  const setRows = setModule ? setModule.rows : [];
  assert.equal(setRows.length, 0, `tiptap-wrapped Set must have no reward rows: ${JSON.stringify(setRows)}`);
  assert.equal(view.totalMin, 0, `tiptap-wrapped Set must pay 0 in editor delta, got ${view.totalMin}`);
});

test("unchanged artifact Set with padded string values earns nothing in editor delta", () => {
  const published = artifactPage(PIECES);
  const padded = structuredClone(PIECES);
  for (const piece of Object.values(padded)) {
    piece.title = `  ${piece.title} `;
    piece.position = ` ${piece.position}  `;
    piece.desc = `  ${piece.desc} \n`;
  }
  const draft = artifactPage(padded);
  const view = scoreEditor(draft, published);
  const setModule = view.modules.find((item) => String(item.module.id) === "15");
  const setRows = setModule ? setModule.rows : [];
  assert.equal(setRows.length, 0, `padded Set must have no reward rows: ${JSON.stringify(setRows)}`);
  assert.equal(view.totalMin, 0, `padded Set must pay 0 in editor delta, got ${view.totalMin}`);
});

test("changed artifact Set description still earns the base edit reward", () => {
  const published = artifactPage(PIECES);
  const changed = structuredClone(PIECES);
  changed.flower_of_life.desc = "Совсем другое описание цветка.";
  const draft = artifactPage(changed);
  const view = scoreEditor(draft, published);
  const setModule = view.modules.find((item) => String(item.module.id) === "15");
  assert.ok(setModule, "Set module must be present");
  assert.equal(setModule.rows.length, 1, `changed Set must have one reward row: ${JSON.stringify(setModule.rows)}`);
  assert.equal(setModule.rows[0].rule.id, "base-edit");
  assert.equal(setModule.rows[0].reward.min, 10);
  assert.equal(view.totalMin, 10);
});
