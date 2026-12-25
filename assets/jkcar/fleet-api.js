/*
 * JK Car - fleet from Supabase (table public.cars, see supabase/supabase_cars.sql).
 * Nothing about the cars is hard-coded in the pages: the car list, the home slider, the car page,
 * the "available cars" results and the back office all load their data through this file.
 *
 *   JKCAR_FLEET.load()            -> Promise<car[]>   active cars, ordered (public site)
 *   JKCAR_FLEET.load({all:true})  -> Promise<car[]>   every car, including hidden ones (back office)
 *   JKCAR_FLEET.bySlug(slug)      -> Promise<car|null>
 *   JKCAR_FLEET.cardHtml(car, o)  -> the same car card markup used by the Webflow design
 *   JKCAR_FLEET.href(car, search) -> link to the car page
 *   JKCAR_FLEET.localize()        -> re-run translation + currency on freshly rendered markup
 */
(function () {
  "use strict";

  var SRC = document.currentScript && document.currentScript.src;
  var BASE = new URL("./", SRC || location.href); // .../assets/jkcar/
  var ROOT = new URL("../../", BASE);
  var CFG = window.JKCAR_CONFIG || {};
  var ICON_DIR = "assets/cdn_prod_website-files_com/66dc179a1d6aa88848a4efac/";
  var ICONS = {
    seat: ICON_DIR + "6750396b4ddf4c46d50f6cc4_car-seat.svg",
    gearbox: ICON_DIR + "6750396bcc42b344a21c720d_gearbox.svg",
    luggage: ICON_DIR + "6750396bef54164e709fd920_luggage.svg",
    fuel: ICON_DIR + "6754096e1e18ed9ec4915791_fuel.svg",
    list: ICON_DIR + "67540ae437014405c0e5c837_list-icon.svg"
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /** site-relative path (assets/...) -> absolute URL; spaces are encoded once, never twice */
  function asset(p) {
    if (!p) return "";
    if (/^(https?:)?\/\//i.test(p)) return p;
    var path = String(p);
    try { path = encodeURI(decodeURI(path)); } catch (e) { /* keep as is */ }
    return new URL(path, ROOT).href;
  }

  function normalize(r) {
    return {
      id: String(r.id),
      slug: r.slug,
      name: r.name,
      brand: r.brand || "",
      model: r.model || "",
      year: r.year || null,
      description: r.description || "",
      price: Number(r.price) || 0,
      seats: Number(r.seats) || 0,
      transmission: r.transmission || "Manual",
      luggage: Number(r.luggage) || 0,
      fuel: r.fuel || "Petrol",
      image: r.image || "",
      features: r.features || [],
      gallery: r.gallery || [],
      active: r.active !== false,
      sort_order: r.sort_order || 0
    };
  }

  var memo = {};
  function load(opts) {
    var all = !!(opts && opts.all);
    var key = all ? "all" : "active";
    if (memo[key] && !(opts && opts.fresh)) return memo[key];
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) return Promise.reject(new Error("Supabase is not configured (assets/jkcar/config.js)"));
    var url = CFG.supabaseUrl.replace(/\/$/, "") + "/rest/v1/cars?select=*&order=sort_order.asc,name.asc" + (all ? "" : "&active=eq.true");
    memo[key] = fetch(url, { headers: { apikey: CFG.supabaseAnonKey, Authorization: "Bearer " + CFG.supabaseAnonKey }, cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("cars " + r.status);
        return r.json();
      })
      .then(function (rows) { return rows.map(normalize); })
      .catch(function (e) { delete memo[key]; throw e; });
    return memo[key];
  }

  function bySlug(slug) {
    return load().then(function (cars) {
      for (var i = 0; i < cars.length; i++) if (cars[i].slug === slug) return cars[i];
      return null;
    });
  }

  function href(car, search) {
    var extra = String(search || "").replace(/^\?/, "");
    var href = new URL("car/" + encodeURIComponent(car.slug) + "/", ROOT).href + (extra ? "?" + extra : "");
    return window.JKCAR && window.JKCAR.pageUrl ? window.JKCAR.pageUrl(href) : href;
  }

  /* one card of the car list / home slider (same markup as the Webflow design; no scroll-reveal state) */
  function cardHtml(car, o) {
    o = o || {};
    var h = o.heading || "h2";
    return '<a href="' + esc(href(car, o.search)) + '" class="car-item w-inline-block">' +
      '<div class="car-image-wrap"><img src="' + esc(asset(car.image)) + '" loading="' + (o.eager ? "eager" : "lazy") + '" alt="' + esc(car.name) + '" class="car-image"/></div>' +
      "<div>" +
        '<div class="car-title-wrap"><' + h + ' class="car-title">' + esc(car.name) + "</" + h + '><div class="car-price-wrap"><div class="car-rent-price" data-tnd="' + car.price + '">' + car.price + ' DT</div><div class="car-rent-text">/Per day</div></div></div>' +
        '<div class="car-divider"></div>' +
        '<div class="grid-car-meta">' +
          '<div class="car-meta-item"><img src="' + esc(asset(ICONS.seat)) + '" loading="lazy" alt="" class="car-meta-icon"/><div><div class="text-small">Seat</div><div class="car-meta-value">' + car.seats + "</div></div></div>" +
          '<div class="car-meta-item"><img src="' + esc(asset(ICONS.gearbox)) + '" loading="lazy" alt="" class="car-meta-icon"/><div><div class="text-small">Gearbox</div><div class="car-meta-value">' + esc(car.transmission) + "</div></div></div>" +
          '<div class="car-meta-item"><img src="' + esc(asset(ICONS.luggage)) + '" loading="lazy" alt="" class="car-meta-icon"/><div><div class="text-small">Luggage</div><div class="car-meta-value">' + car.luggage + " bags</div></div></div>" +
        "</div>" +
      "</div></a>";
  }

  /** translate + convert prices on freshly rendered markup (a no-op while the i18n layer is still booting: it will do it) */
  function localize() {
    if (window.JKCAR && window.JKCAR.ready && window.JKCAR.ready() && window.JKCAR.refreshLocale) window.JKCAR.refreshLocale();
  }

  /*
   * Webflow builds its sliders and scroll animations once, when the DOM is ready. The pages therefore hold jQuery's
   * "ready" (see the inline holdReady(true) before the Webflow scripts) until the cars are in the markup, so the
   * slider and the reveal animations work on the Supabase data exactly like on static content.
   */
  var released = false;
  function release() {
    if (released) return;
    released = true;
    if (window.jQuery && window.jQuery.holdReady) window.jQuery.holdReady(false);
  }
  setTimeout(release, 6000); // never keep the page frozen if Supabase is slow or down
  window.JKCAR_FLEET = {
    load: load,
    bySlug: bySlug,
    href: href,
    asset: asset,
    esc: esc,
    ICONS: ICONS,
    cardHtml: cardHtml,
    localize: localize,
    release: release
  };
})();
