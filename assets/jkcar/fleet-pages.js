/*
 * JK Car - renders the car list (car/) and the home slider from Supabase.
 *   <div class="grid-car w-dyn-items" data-jk-fleet-grid>        car list page
 *   <div class="car-mask w-slider-mask" data-jk-fleet-slides>    home slider (one car per slide)
 * Needs config.js + fleet-api.js. Loaded BEFORE the Webflow scripts, while jQuery's ready is on hold
 * (see fleet-api.js), so Webflow initialises its slider on the rendered cars.
 */
(function () {
  "use strict";

  var F = window.JKCAR_FLEET;
  if (!F) return;
  var grid = document.querySelector("[data-jk-fleet-grid]");
  var slides = document.querySelector("[data-jk-fleet-slides]");
  if (grid && grid.getAttribute("data-jk-ssr")) grid = null;
  if (slides && slides.getAttribute("data-jk-ssr")) slides = null;
  if (!grid && !slides) { F.release(); return; }

  function fail(host, msg) {
    host.innerHTML = '<div class="jk-empty" style="grid-column:1/-1"><h3>' + F.esc(msg) + "</h3></div>";
  }

  F.load().then(function (cars) {
    if (grid && !grid.getAttribute("data-jk-ssr")) {
      if (!cars.length) fail(grid, "No cars available at the moment.");
      else grid.innerHTML = cars.map(function (c) {
        return '<div role="listitem" class="w-dyn-item">' + F.cardHtml(c, { heading: "h2", eager: true }) + "</div>";
      }).join("");
    }
    if (slides && !slides.getAttribute("data-jk-ssr")) {
      slides.innerHTML = cars.map(function (c) {
        return '<div class="car-slide w-slide"><div class="car-collection-list-wrapper w-dyn-list"><div role="list" class="car-collection-list w-dyn-items">' +
          '<div role="listitem" class="car-collection-item w-dyn-item">' + F.cardHtml(c, { heading: "h3", eager: true }) + "</div></div></div></div>";
      }).join("");
    }
    F.localize();
  }).catch(function (e) {
    console.error("[JK Car] could not load the cars", e);
    if (grid) fail(grid, "We could not load the cars. Please refresh the page.");
    if (slides) slides.innerHTML = "";
  }).then(F.release, F.release);
})();
