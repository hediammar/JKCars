/*
 * JK Car - car page (car/view/?slug=kia-rio, also reachable as /car/kia-rio/ through the rewrite in vercel.json).
 * One template page: everything about the car comes from Supabase (public.cars).
 * Needs config.js + fleet-api.js, loaded BEFORE the Webflow scripts while jQuery's ready is on hold (see fleet-api.js),
 * so the gallery slider and the animations are built on the rendered car. car-booking.js waits for "jkcar:car-ready".
 */
(function () {
  "use strict";

  var F = window.JKCAR_FLEET;
  var root = document.querySelector("[data-car-root]");
  if (!F || !root) return;

  var esc = F.esc;
  function q(name) { return document.querySelector('[data-car="' + name + '"]'); }

  function slugFromUrl() {
    var s = new URLSearchParams(location.search).get("slug");
    if (s) return s;
    var parts = location.pathname.replace(/\/index\.html$/, "").split("/").filter(Boolean);
    var last = parts[parts.length - 1];
    return last && last !== "view" ? decodeURIComponent(last) : "";
  }

  function setMeta(sel, text) {
    var m = document.querySelector(sel);
    if (m) m.setAttribute("content", text);
  }

  function notFound(message) {
    root.style.visibility = "visible";
    root.innerHTML = '<div class="w-layout-blockcontainer container w-container"><div class="jk-empty" style="text-align:center;padding:80px 0">' +
      "<h2>" + esc(message) + '</h2><p><a href="' + esc(new URL("../", location.href).href) + '">See all our cars</a></p></div></div>';
  }

  /** "You may also like": the two cars that follow this one in the fleet order */
  function renderRelated(car) {
    var host = q("related");
    var section = document.querySelector("[data-car-related-section]");
    if (!host || !section) return;
    F.load().then(function (cars) {
      var i = cars.map(function (c) { return c.id; }).indexOf(car.id);
      var others = [];
      for (var k = 1; k < cars.length && others.length < 2; k++) others.push(cars[(i + k) % cars.length]);
      if (!others.length) return;
      host.innerHTML = others.map(function (c) {
        return '<div role="listitem" class="w-dyn-item">' + F.cardHtml(c, { heading: "h3" }) + "</div>";
      }).join("");
      section.hidden = false;
      F.localize();
    }).catch(function () { /* the suggestions are optional */ });
  }

  function render(car) {
    document.title = car.name + " | JK Car";
    var desc = car.description || car.name;
    setMeta('meta[name="description"]', desc);
    setMeta('meta[property="og:description"]', desc);
    setMeta('meta[name="twitter:description"]', desc);
    setMeta('meta[property="og:title"]', car.name + " | JK Car");
    setMeta('meta[name="twitter:title"]', car.name + " | JK Car");

    var img = q("image");
    img.src = F.asset(car.image);
    img.alt = car.name;
    q("name").textContent = car.name;

    var info = [car.brand, car.model].filter(Boolean);
    var html = info.map(function (v) { return '<div class="car-category-text">' + esc(v) + "</div>"; }).join("");
    if (car.year) html += '<div class="car-category-text last-border-removed">' + car.year + "</div>";
    q("info").innerHTML = html;

    q("description").textContent = car.description;
    var price = q("price");
    price.setAttribute("data-tnd", car.price);
    price.textContent = car.price + " DT";

    var card = document.querySelector(".jk-book-card");
    if (card) {
      card.setAttribute("data-car-id", car.id);
      card.setAttribute("data-car-name", car.name);
      card.setAttribute("data-car-price", car.price);
      card.setAttribute("data-car-image", car.image);
    }

    q("seat").textContent = car.seats;
    q("gearbox").textContent = car.transmission;
    q("luggage").textContent = car.luggage + " bags";
    q("fuel").textContent = car.fuel;

    q("features").innerHTML = car.features.map(function (f) {
      return '<div class="car-feature-item"><img src="' + esc(F.asset(F.ICONS.list)) + '" loading="eager" alt="" class="car-feature-icon"/><div>' + esc(f) + "</div></div>";
    }).join("");

    var gal = q("gallery");
    var galSection = gal.closest(".vehicle-gallery-section");
    if (!car.gallery.length) {
      if (galSection) galSection.hidden = true;
    } else {
      gal.innerHTML = car.gallery.map(function (p, i) {
        return '<div class="jkcar-gallery-slide w-slide"><div class="jkcar-gallery-frame"><img src="' + esc(F.asset(p)) + '" loading="' + (i ? "lazy" : "eager") +
          '" alt="' + esc(car.name) + " - photo " + (i + 1) + '" class="jkcar-gallery-image"/></div></div>';
      }).join("");
    }

    renderRelated(car);

    root.style.visibility = "visible";
    window.JKCAR_CAR = car;
    F.localize();
    document.dispatchEvent(new CustomEvent("jkcar:car-ready", { detail: car }));
  }

  var slug = slugFromUrl();
  if (!slug) { notFound("Car not found"); F.release(); return; }

  F.bySlug(slug).then(function (car) {
    if (!car) notFound("Car not found"); else render(car);
  }).catch(function (e) {
    console.error("[JK Car] could not load the car", e);
    notFound("We could not load this car. Please refresh the page.");
  }).then(F.release, F.release);
})();
