import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow, rulesFor } from "../helpers/core-node.mjs";

const ENTRY_ID = "3798";

function entryCell(name, epid) {
  return `<td><p><custom-entry name="${name}" epid="${epid}"></custom-entry></p></td>`;
}
function linkedTable(rows) {
  return `<table><tbody>${rows}</tbody></table>`;
}
function rowOf(names, start) {
  return `<tr>${names.map((name, index) => entryCell(name, start + index)).join("")}</tr>`;
}
function nationsPage(html) {
  return {
    id: ENTRY_ID,
    name: "Liyue",
    desc: "<p>Description.</p>",
    version: "2",
    menu_name: "Nations",
    modules: [
      {
        id: "77",
        name: "Additional Information",
        components: [
          { component_id: "customize", data: JSON.stringify({ data: html }) }
        ]
      }
    ]
  };
}

const OLD_HTML =
  `<h2>Overview</h2>${linkedTable(rowOf(["A"], 1))}` +
  `<h3>Archon Quests</h3>${linkedTable(rowOf(["G"], 2))}`;
const NEW_HTML =
  `<h2>Overview</h2>${linkedTable(rowOf(["A"], 1))}` +
  `<h3>Archon Quests</h3>${linkedTable(rowOf(["G"], 2) + rowOf(["J"], 3))}`;

test("moduleLoreKind only scans the module title and top-level subsections", () => {
  const { core } = coreWindow("en-us");
  assert.equal(
    core.moduleLoreKind(
      {
        module: {
          title: "Additional Information",
          subsections: [
            { level: 2, title: "Overview" },
            { level: 3, title: "Archon Quests" }
          ]
        }
      },
      "Nations"
    ),
    ""
  );
  assert.equal(
    core.moduleLoreKind(
      {
        module: {
          title: "Additional Information",
          subsections: [{ level: 2, title: "Archon Quests" }]
        }
      },
      "Nations"
    ),
    "archon"
  );
  assert.equal(
    core.moduleLoreKind(
      {
        module: {
          title: "Lore",
          subsections: [{ level: 2, title: "Lore" }]
        }
      },
      "Character Archive"
    ),
    "lore"
  );
});

test("nested Archon Quests heading does not drop an Additional Information container in audit diff", () => {
  const { core } = coreWindow("en-us");
  const rules = rulesFor(core, {});
  const newPage = nationsPage(NEW_HTML);
  const oldPage = nationsPage(OLD_HTML);
  const env = {
    rules,
    english: null,
    lang: "en-us",
    placeName: core.placeNameState([newPage], () => false, false),
    filterIds: core.filterIdsOf([newPage]),
    variant: {},
    tier: {},
    translation: {},
    ascendReuse: {},
    sectionChoices: Object.create(null)
  };
  const view = core.auditView({
    env,
    data: {
      auditId: "test-additional-information-nested-archon",
      entryId: ENTRY_ID,
      lang: "en-us",
      newPage,
      oldPage,
      audit: { audit_scores: {} },
      scores: [
        {
          module_id: "77",
          module_name: "Additional Information",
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
    checklist: core.checklistScope(rules.checklist[ENTRY_ID] || null),
    compare: "diff"
  });
  const row = view.rows.find((item) => String(item.id) === "77");
  assert.ok(row, "Additional Information module row must exist");
  assert.equal(row.suggested, 20, `suggested must be the added linked row, got ${row.suggested}`);
  assert.equal(row.type, "AddNewContent");
});
