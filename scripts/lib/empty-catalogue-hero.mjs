/** Accessible fallback for an empty, verified catalogue. */
export function renderEmptyCatalogueHero(url) {
  return `<section class="premium-hero portal-hero reveal catalogue-paused" aria-label="Angebotslotse - Angebote und Vergleiche">
    <div class="hero-redesign-copy">
      <span class="hero-kicker">DEALS · PREISE · VERGLEICHE</span>
      <h1 class="hero-animate hero-delay-2">Angebote finden.<br><em>Preise vergleichen.</em></h1>
      <span class="catalogue-state">Produktbestand wird geprüft</span>
      <p>Zurzeit liegen keine aktuell verifizierten Produktangebote vor. Abgelaufene oder ungeprüfte Preise werden nicht als aktuelle Deals angezeigt.</p>
      <div class="portal-hero-actions">
        <a class="button primary" href="${url("/status.html")}">Aktualisierungsstatus ansehen</a>
        <a class="button ghost" href="${url("/vergleichen.html")}">Tarife vergleichen</a>
      </div>
      <ul class="catalogue-next-links" aria-label="Weitere Bereiche">
        <li><a href="${url("/merkliste.html")}">Meine Merkliste</a></li>
        <li><a href="${url("/methodik.html")}">So prüfen wir Deals</a></li>
      </ul>
    </div>
    <aside class="hero-brand-panel portal-brand-panel">
      <div class="hero-visual-status"><strong>DATENPRÜFUNG</strong><small>Wir zeigen keine ungeprüften Deals</small></div>
      <div class="hero-visual-brand"><div class="hero-logo-stage"><img src="${url("/joel-logo.svg?v=4")}" alt="" width="320" height="320" decoding="async"></div><strong>Angebotslotse</strong><span>Joel271997 / J0JOEL · Gute Angebote. Klar eingeordnet.</span></div>
    </aside>
  </section>`;
}
