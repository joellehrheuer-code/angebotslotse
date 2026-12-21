import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("homepage deal rail uses only verified inventory, not hardcoded or invented offers",()=>{
  const build=fs.readFileSync("scripts/build.mjs","utf8");
  assert.ok(build.includes("const homeMixedUnique=selectSpotlightProducts(offers,12);"),"strict spotlight must remain unchanged");
  assert.ok(build.includes("const homepageMixed=diversifyOffers([...spotlightProducts,...homepage.dailyHighlights,...homepage.newest,...topDiscounts,...priceDrops,...offers]"),"fallback candidates must originate from actual verified offers");
  assert.ok(build.includes("const homeVerifiedRail=homeMixedUnique.length?homeMixedUnique:homepageMixed;"));
  assert.ok(build.includes('offerSection("aktuelle-deals","Aktuelle Top-Angebote","Aktuelle Produkte mit Originalbildern und bekannten Preisen.",homeVerifiedRail,12,"/suche.html")'));
  // Only the top anchor stays available as a truthful status message for an empty catalogue.
  const offerSection=build.slice(build.indexOf("const offerSection="),build.indexOf("const categoryGuides="));
  assert.match(offerSection,/if\(!items\.length\)return isTopGrid\?/);
  const emptyBranch=offerSection.slice(offerSection.indexOf("if(!items.length)"),offerSection.indexOf("return `<section class=\"deal-section"));
  assert.match(emptyBranch,/market-empty-catalogue/);
  assert.match(emptyBranch,/keine verifizierten Produktangebote/);
  assert.doesNotMatch(emptyBranch,/map\(card\)|deal-card|[0-9]+\s*€/);
  assert.match(offerSection,/items\.slice\(0,limit\)\.map\(card\)/);
});
