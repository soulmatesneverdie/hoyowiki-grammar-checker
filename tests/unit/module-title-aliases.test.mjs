import assert from "node:assert/strict";
import test from "node:test";
import { coreWindow } from "../helpers/core-node.mjs";

test("recognised local module titles are not overridden by English name by id", () => {
  const { core } = coreWindow("en-us");
  assert.equal(core.moduleEnglishTitle("Proprietà", "customize", "Additional Information"), "Properties");
  assert.equal(core.moduleEnglishTitle("属性", "customize", "Additional Information"), "Attributes");
  assert.equal(core.moduleEnglishTitle("Dialogo", "customize", "Additional Information"), "Dialogue");
  assert.equal(core.moduleEnglishTitle("Dialoghi", "customize", "Additional Information"), "Dialogue");
  assert.equal(core.moduleEnglishTitle("Подробнее", "customize", "Additional Information"), "Properties");
  assert.equal(core.moduleEnglishTitle("詳細", "customize", "Additional Information"), "Properties");
  assert.equal(core.moduleEnglishTitle("总览", "customize", "Overview"), "Overview");
  assert.equal(core.moduleEnglishTitle("Совершенно новое", "customize", "Overview"), "Overview");
  const reference = core.englishReference({
    id: "42",
    name: "Test",
    desc: "",
    version: "2",
    menu_name: "Nations",
    modules: [
      {
        id: "139",
        name: "Additional Information",
        components: [{ component_id: "customize", data: JSON.stringify({ data: "<p>Info</p>" }) }]
      }
    ]
  });
  const suppressed = core.englishReferenceForModule({ id: "139", title: "Proprietà" }, reference);
  assert.equal(suppressed.name, "");
  assert.equal(suppressed.markup, "");
});
