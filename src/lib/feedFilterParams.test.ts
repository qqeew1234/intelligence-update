import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  parseFeedFilters,
  serializeFeedFilters,
  type FeedFilterState,
} from "./feedFilterParams";

const DEFAULTS: FeedFilterState = {
  track: "official",
  query: "",
  vendor: "all",
  audience: "all",
  majorOnly: false,
  subscribedOnly: false,
  includePrereleases: false,
  credibility: "all",
  rumorType: "all",
};

describe("parseFeedFilters", () => {
  test("returns defaults for an empty query", () => {
    assert.deepEqual(parseFeedFilters(new URLSearchParams(), "all"), DEFAULTS);
  });

  test("parses a full shared query", () => {
    const params = new URLSearchParams(
      "track=rumor&q=mlx&vendor=NVIDIA&major=1&subscribed=1&prerelease=1&credibility=high&rumorType=unreleased_leak"
    );
    assert.deepEqual(parseFeedFilters(params, "all"), {
      track: "rumor",
      query: "mlx",
      vendor: "NVIDIA",
      audience: "all",
      majorOnly: true,
      subscribedOnly: true,
      includePrereleases: true,
      credibility: "high",
      rumorType: "unreleased_leak",
    });
  });

  test("rejects invalid enum values", () => {
    const params = new URLSearchParams(
      "track=bogus&audience=admin&credibility=certain&rumorType=nope"
    );
    const parsed = parseFeedFilters(params, "all");
    assert.equal(parsed.track, "official");
    assert.equal(parsed.audience, "all");
    assert.equal(parsed.credibility, "all");
    assert.equal(parsed.rumorType, "all");
  });

  test("vendor hub page defaults to the route vendor and clamps foreign vendors", () => {
    assert.equal(parseFeedFilters(new URLSearchParams(), "OpenAI").vendor, "OpenAI");
    assert.equal(
      parseFeedFilters(new URLSearchParams("vendor=Anthropic"), "OpenAI").vendor,
      "OpenAI"
    );
    assert.equal(
      parseFeedFilters(new URLSearchParams("vendor=all"), "OpenAI").vendor,
      "all"
    );
  });
});

describe("serializeFeedFilters", () => {
  test("omits defaults so clean URLs stay clean", () => {
    assert.equal(serializeFeedFilters(DEFAULTS, "all").toString(), "");
    assert.equal(
      serializeFeedFilters({ ...DEFAULTS, vendor: "OpenAI" }, "OpenAI").toString(),
      ""
    );
  });

  test("round-trips non-default filters", () => {
    const filters: FeedFilterState = {
      track: "rumor",
      query: "hbm",
      vendor: "NVIDIA",
      audience: "developer",
      majorOnly: true,
      subscribedOnly: true,
      includePrereleases: true,
      credibility: "medium_plus",
      rumorType: "insider_report",
    };
    assert.deepEqual(
      parseFeedFilters(serializeFeedFilters(filters, "all"), "all"),
      filters
    );
  });

  test("keeps explicit vendor=all on hub pages", () => {
    const filters = { ...DEFAULTS, vendor: "all" };
    assert.equal(serializeFeedFilters(filters, "OpenAI").get("vendor"), "all");
    assert.deepEqual(
      parseFeedFilters(serializeFeedFilters(filters, "OpenAI"), "OpenAI"),
      filters
    );
  });
});
