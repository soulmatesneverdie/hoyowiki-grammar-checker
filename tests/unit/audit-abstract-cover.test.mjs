import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "13952";
const COVER_URL =
  "https://act-upload.hoyoverse.com/event-ugc-hoyowiki/2026/12/19/345834498/7da4cc34d5ee36dd0afe13b0f8243de3_3444999766140567475.png";

function abstractPage(headerImgUrl) {
  return {
    id: ENTRY_ID,
    name: "Tessiguscio chimerico",
    desc: "<p>Un aberrante mostro chimerico frutto della bioalchimia.</p>",
    icon_url: "https://example.com/icon.png",
    header_img_url: headerImgUrl,
    version: "2",
    menu_name: "Nemici e mostri",
    filter_values: {
      enemy_and_monster_type: {
        values: ["Bestie mistiche"],
        value_types: [
          { id: "1394", value: "Bestie mistiche", mi18n_key: "filter_1394", icon: "", enum_string: "" }
        ]
      }
    },
    modules: []
  };
}

function auditViewFor(newPage, oldPage) {
  const { core } = coreWindow("it-it");
  const rules = rulesFor(core, {});
  const englishPage = {
    id: ENTRY_ID,
    name: "Chimeric Shellspinner",
    desc: "<p>An aberrant chimeric monster.</p>",
    version: "2",
    menu_name: "Enemies and Monsters",
    modules: []
  };
  const english = core.englishReference(englishPage);
  const pages = [newPage, english.page];
  const env = {
    rules,
    english,
    lang: "it-it",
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
      auditId: "test-it-abstract-cover",
      entryId: ENTRY_ID,
      lang: "it-it",
      newPage,
      oldPage,
      audit: {
        audit_scores: {
          self_score: {
            module_scores: [
              {
                module_id: "0",
                score: { type: "AddNewContent", score: "10", min_score: "0", max_score: "0" }
              }
            ]
          }
        }
      },
      scores: [
        {
          module_id: "0",
          module_name: "Abstract",
          default_scores: [
            { type: "FirstTimeEditing", score: "0", min_score: "10", max_score: "10" },
            { type: "ErrorCorrection", score: "0", min_score: "10", max_score: "10" },
            { type: "UnpublishedContent", score: "0", min_score: "50", max_score: "100" },
            { type: "Non", score: "0", min_score: "0", max_score: "0" },
            { type: "AddNewContent", score: "0", min_score: "10", max_score: "10" }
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

test("it-it added Abstract cover alone scores 10 in audit diff", () => {
  const view = auditViewFor(abstractPage(COVER_URL), abstractPage(""));
  const abstract = view.rows.find((row) => String(row.id) === "0");
  assert.ok(abstract, "abstract module row must exist");
  assert.equal(abstract.suggested, 10);
  assert.equal(abstract.localization, 10);
  assert.equal(abstract.editRows?.length, 1);
  assert.equal(abstract.editRows[0].rule?.id, "edit-top-section-10");
  assert.equal(
    view.rows.reduce((total, row) => total + (Number(row.suggested) || 0), 0),
    10
  );
});

test("it-it unchanged Abstract cover scores 0 in audit diff", () => {
  const view = auditViewFor(abstractPage(""), abstractPage(""));
  const abstract = view.rows.find((row) => String(row.id) === "0");
  assert.equal(abstract.suggested, 0);
});
