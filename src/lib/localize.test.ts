import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { localizeItem } from "./localize";
import type { UpdateItem } from "./types";

function makeItem(overrides: Partial<UpdateItem> = {}): UpdateItem {
  return {
    id: "item-1",
    track: "rumor",
    sourceId: "src",
    sourceName: "Source",
    vendor: "OpenAI",
    title: "English title",
    headline: "English headline",
    summary: ["English summary"],
    importance: "minor",
    audiences: ["general"],
    category: "research",
    url: "https://example.com",
    publishedAt: "2026-01-01T00:00:00Z",
    collectedAt: "2026-01-01T01:00:00Z",
    evaluatedBy: "rule",
    rumor: {
      credibility: "medium",
      credibilityScore: 50,
      evidenceBasis: "single_source",
      rumorType: "insider_report",
      claim: "English claim",
      impact: "English impact",
      evidenceSummary: "English evidence",
      caveat: "English caveat",
      evaluatedBy: "rule",
    },
    ...overrides,
  };
}

describe("localizeItem", () => {
  test("returns the original item for en", () => {
    const item = makeItem({ translations: { ko: { headline: "한국어 헤드라인" } } });
    assert.equal(localizeItem(item, "en"), item);
  });

  test("returns the original item when no ko translation exists", () => {
    const item = makeItem();
    assert.equal(localizeItem(item, "ko"), item);
  });

  test("substitutes usable ko fields and keeps English for the rest", () => {
    const item = makeItem({
      translations: {
        ko: {
          headline: "한국어 헤드라인",
          summary: ["한국어 요약"],
          claim: "한국어 주장",
        },
      },
    });
    const localized = localizeItem(item, "ko");
    assert.equal(localized.headline, "한국어 헤드라인");
    assert.deepEqual(localized.summary, ["한국어 요약"]);
    assert.equal(localized.title, "English title");
    assert.equal(localized.rumor?.claim, "한국어 주장");
    assert.equal(localized.rumor?.impact, "English impact");
    // Non-text fields are untouched.
    assert.equal(localized.vendor, "OpenAI");
    assert.equal(localized.id, "item-1");
  });

  test("treats whitespace-only strings and empty summaries as missing", () => {
    const item = makeItem({
      translations: {
        ko: { headline: "   ", summary: [], title: "" },
      },
    });
    const localized = localizeItem(item, "ko");
    assert.equal(localized.headline, "English headline");
    assert.deepEqual(localized.summary, ["English summary"]);
    assert.equal(localized.title, "English title");
  });

  test("treats a summary of blank lines as missing", () => {
    const item = makeItem({
      translations: { ko: { summary: ["", "  "] } },
    });
    assert.deepEqual(localizeItem(item, "ko").summary, ["English summary"]);
  });
});
