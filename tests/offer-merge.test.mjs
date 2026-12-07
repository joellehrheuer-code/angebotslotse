import test from "node:test";
import assert from "node:assert/strict";
import { mergeOfferInventory } from "../scripts/lib/offer-merge.mjs";

const offer = (id, source = "awin", title = id) => ({
  id, source, title, endDate: null, firstSeen: "2026-01-01T00:00:00.000Z", lastSeen: "2026-09-01T00:00:00.000Z",
  isStale: false, staleReason: null
});

test("preserves offers when a source is disabled and marks them stale", () => {
  const result = mergeOfferInventory({
    freshOffers: [offer("direct-1", "direct")],
    oldOffers: [offer("awin-1"), offer("direct-1", "direct")],
    sources: [
      { name: "awin", state: "ok", rows: [] },
      { name: "awin-enhanced-feeds", state: "disabled", rows: [] },
      { name: "direct", state: "ok", rows: [{}] }
    ],
    now: "2026-09-15T12:00:00.000Z",
    maxOffers: 10
  });
  const preserved = result.find(row => row.id === "awin-1");
  assert.ok(preserved);
  assert.equal(preserved.isStale, true);
  assert.equal(preserved.staleReason, "source-awin+awin-enhanced-feeds-disabled");
  assert.equal(result.find(row => row.id === "direct-1").isStale, false);
});

test("keeps prior fresh offers publishable when only one grouped sub-source errors", () => {
  const result = mergeOfferInventory({
    freshOffers: [offer("awin-live"), offer("direct-1", "direct")],
    oldOffers: [offer("awin-live"), offer("awin-protected"), offer("direct-1", "direct")],
    sources: [
      { name: "awin", state: "ok", rows: [{}] },
      { name: "awin-enhanced-feeds", state: "error", rows: [], error: "timeout" },
      { name: "awin-product-feeds", state: "disabled", rows: [] },
      { name: "direct", state: "ok", rows: [{}] }
    ],
    now: "2026-09-15T12:00:00.000Z",
    maxOffers: 10
  });
  const preserved = result.find(row => row.id === "awin-protected");
  assert.ok(preserved);
  assert.equal(preserved.isStale, false);
  assert.equal(preserved.staleReason, null);
  assert.equal(preserved.protectionReason, "partial-source-error");
});

test("trips a circuit breaker on a suspiciously small successful response", () => {
  const oldOffers = Array.from({ length: 10 }, (_, index) => offer(`awin-${index}`));
  const result = mergeOfferInventory({
    freshOffers: [offer("awin-0")],
    oldOffers,
    sources: [{ name: "awin", state: "ok", rows: [{}] }],
    now: "2026-09-15T12:00:00.000Z",
    maxOffers: 20,
    circuitBreakerRatio: 0.5
  });
  assert.equal(result.length, 10);
  assert.equal(result.filter(row => row.isStale).length, 9);
});

test("does not preserve an expired offer when a sibling source is disabled", () => {
  const expired = { ...offer("awin-expired"), endDate: "2026-09-14T23:59:59.000Z" };
  const result = mergeOfferInventory({
    freshOffers: [],
    oldOffers: [expired],
    sources: [
      { name: "awin", state: "ok", rows: [] },
      { name: "awin-enhanced-feeds", state: "disabled", rows: [] }
    ],
    now: "2026-09-15T12:00:00.000Z",
    maxOffers: 10
  });
  assert.deepEqual(result, []);
});

test("does not preserve an expired offer when a sibling source errors", () => {
  const expired = { ...offer("awin-expired"), endDate: "2026-09-14T23:59:59.000Z" };
  const result = mergeOfferInventory({
    freshOffers: [],
    oldOffers: [expired],
    sources: [
      { name: "awin", state: "ok", rows: [] },
      { name: "awin-enhanced-feeds", state: "error", rows: [], error: "timeout" }
    ],
    now: "2026-09-15T12:00:00.000Z",
    maxOffers: 10
  });
  assert.deepEqual(result, []);
});

test("does not preserve an expired source when its inventory is healthy", () => {
  const result = mergeOfferInventory({
    freshOffers: [offer("awin-new")],
    oldOffers: [offer("awin-old")],
    sources: [{ name: "awin", state: "ok", rows: [{}] }],
    maxOffers: 10
  });
  assert.deepEqual(result.map(row => row.id), ["awin-new"]);
});

test("fresh offers take precedence over stale retained inventory at the catalogue limit", () => {
  const result = mergeOfferInventory({
    freshOffers: [offer("direct-new", "direct")],
    oldOffers: [offer("awin-old-1"), offer("awin-old-2")],
    sources: [{ name: "awin", state: "error", rows: [] }, { name: "direct", state: "ok", rows: [{}] }],
    now: "2026-09-15T12:00:00.000Z",
    maxOffers: 1
  });
  assert.deepEqual(result.map(row => row.id), ["direct-new"]);
  assert.equal(result[0].isStale, false);
});
