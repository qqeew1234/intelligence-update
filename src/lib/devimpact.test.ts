import test from "node:test";
import assert from "node:assert/strict";
import { isGenericDevImpact } from "./devimpact";

test("isGenericDevImpact flags the legacy boilerplate templates", () => {
  assert.equal(
    isGenericDevImpact("Check model specifications, pricing, or API documentation updates."),
    true
  );
  assert.equal(
    isGenericDevImpact("Review OpenAI News release notes for SDK, CLI, or workflow changes."),
    true
  );
  assert.equal(
    isGenericDevImpact(
      "Review NVIDIA Blog release notes for driver, kernel, or inference runtime compatibility."
    ),
    true
  );
});

test("isGenericDevImpact keeps real developer notes", () => {
  assert.equal(
    isGenericDevImpact("Breaking: the responses API now rejects deprecated fields."),
    false
  );
  assert.equal(isGenericDevImpact(undefined), false);
  assert.equal(isGenericDevImpact(""), false);
});