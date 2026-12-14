import test from "node:test";
import assert from "node:assert/strict";
import { renderEmptyCatalogueHero } from "../scripts/lib/empty-catalogue-hero.mjs";

test("empty inventory hero keeps a visible H1 and verified-only messaging", () => {
  const html = renderEmptyCatalogueHero(path => "/angebotslotse" + path);
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.match(html, /keine aktuell verifizierten Produktangebote/);
  assert.match(html, /href="\/angebotslotse\/status.html"/);
  assert.match(html, /href="\/angebotslotse\/vergleichen.html"/);
  assert.doesNotMatch(html, /LIVE DEAL RADAR/);
});

test("paused catalogue exposes status and useful existing navigation without placeholder deals", () => {
  const html = renderEmptyCatalogueHero(path => "/angebotslotse" + path);
  assert.match(html, /catalogue-paused/);
  assert.match(html, /class="catalogue-state"/);
  assert.match(html, /href="\/angebotslotse\/merkliste.html"/);
  assert.match(html, /href="\/angebotslotse\/methodik.html"/);
  assert.doesNotMatch(html, /hero-product-card|LIVE DEAL RADAR/);
});
