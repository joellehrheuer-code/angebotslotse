import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { renderEmptyCatalogueHero } from "../scripts/lib/empty-catalogue-hero.mjs";

test("premium top grid retains the live offer renderer and all homepage modules", () => {
  const source = fs.readFileSync("scripts/build.mjs", "utf8");
  const home = source.match(/const homeBody=`([^\n]+)`;/)?.[1];
  assert.ok(home);
  assert.ok(home.indexOf('offerSection("aktuelle-deals"') < home.indexOf('${partnerCreativeSection}'));
  assert.ok(home.indexOf('${partnerCreativeSection}') < home.indexOf('${creatorModule}'));
  assert.ok(home.indexOf('${creatorModule}') < home.indexOf('${communityModule}'));
  for (const module of ["heroModule","partnerCreativeSection","categoriesModule","savingsTransparencyModule","dailyDealModule","compareHubModule","creatorModule","creatorVideoModule","projectModule","creatorMediaModule","creatorUpdatesModule","instantGamingModule","portalBentoModule","communityModule","testerModule","trustModule","newsletterModule","partnerSection"]) {
    assert.equal(home.split("\x24{"+module+"}").length-1, 1, module);
  }
  assert.match(source, /isTopGrid=id==="aktuelle-deals"/);
  assert.match(source, /premium-home-grid/);
  assert.match(source, /items\.slice\(0,limit\)\.map\(card\)/);
  assert.match(source, /market-empty-catalogue" id="aktuelle-deals"/);
  assert.match(source, /update\(await fs\.readFile\("public\/premium-storefront\.css"\)\)/);
  assert.match(source, /update\(await fs\.readFile\("public\/storefront-hero\.webp"\)\)/);
});
test("empty catalogue shows truthful links and clearly marked editorial imagery", () => {
 const home = renderEmptyCatalogueHero(path => "/angebotslotse"+path, {hasPartnerCreatives:true});
 assert.match(home, /href="\/angebotslotse\/#neue-partner"/);
 assert.match(home, /keine aktuell verifizierten Produktangebote/);
 assert.match(home, /Kategorieillustration · kein konkretes Angebot/);
 assert.match(home, /storefront-hero\.webp/);
 assert.doesNotMatch(home, /\d+\s?€|-\d+\s?%/);
 assert.match(renderEmptyCatalogueHero(path=>path), /href="\/#partner"/);
});
test("new style is isolated, responsive and respects three theme modes and reduced motion", () => {
 const css=fs.readFileSync("public/premium-storefront.css","utf8");
 assert.match(css,/body\.market-v64/);
 assert.match(css,/body\.market-home \.deal-rail\.premium-home-grid/);
 assert.match(css,/html\[data-theme="black"\]/);
 assert.match(css,/html\[data-theme="auto"\]/);
 assert.match(css,/prefers-color-scheme:dark/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.ok(fs.statSync("public/storefront-hero.webp").size < 300000);
});
