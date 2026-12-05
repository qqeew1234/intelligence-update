import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { formatPricePerMillion } from "./collectors";

interface OpenRouterFixture {
  data: Array<{
    id: string;
    pricing?: { prompt?: string; completion?: string };
  }>;
}

const fixture = JSON.parse(
  readFileSync(new URL("../../tests/fixtures/openrouter-models.json", import.meta.url), "utf8")
) as OpenRouterFixture;

test("OpenRouter sentinel pricing is shown as dynamic instead of a negative dollar amount", () => {
  const flint = fixture.data.find((model) => model.id === "~recursive/flint-latest");
  assert.ok(flint);
  assert.equal(formatPricePerMillion(flint!.pricing?.prompt), "Dynamic (auto-routed)");
  assert.equal(formatPricePerMillion(flint!.pricing?.completion), "Dynamic (auto-routed)");
});

test("zero pricing is free and regular pricing is formatted per million tokens", () => {
  const free = fixture.data.find((model) => model.id === "openai/gpt-5-mini");
  const paid = fixture.data.find((model) => model.id === "example/paid-model");
  assert.equal(formatPricePerMillion(free?.pricing?.prompt), "Free ($0)");
  assert.equal(formatPricePerMillion(paid?.pricing?.prompt), "$2.00/1M");
  assert.equal(formatPricePerMillion(paid?.pricing?.completion), "$8.00/1M");
});

test("missing or invalid pricing falls back to TBD", () => {
  assert.equal(formatPricePerMillion(undefined), "TBD");
  assert.equal(formatPricePerMillion(null), "TBD");
  assert.equal(formatPricePerMillion(""), "TBD");
  assert.equal(formatPricePerMillion("not-a-number"), "TBD");
});

test("numeric zero is treated as free rather than missing", () => {
  assert.equal(formatPricePerMillion(0), "Free ($0)");
  assert.equal(formatPricePerMillion("0"), "Free ($0)");
});
