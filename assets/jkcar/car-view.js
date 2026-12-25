/*
 * JK Car - car page.
 * Production HTML is server-rendered (see lib/car-render.js). This script keeps the
 * booking box, related-car refresh, and Webflow slider startup working after that HTML arrives.
 * If a page is opened without server-rendered car data, it still loads the car from Supabase.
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
      "<h2>" + esc(message) + '</h2><p><a href="' + esc(window.JKCAR && window.JKCAR.pageUrl ? window.JKCAR.pageUrl("/car/") : "/car/") + '">See all our cars</a></p></div></div>';
  }

  /** "You may also like": the two cars that follow this one in the fleet order */
  function renderRelated(car) {
    var host = q("related");
    var section = document.querySelector("[data-car-related-section]");
    if (!host || !section) return Promise.resolve();
    if (host.children.length) {
      section.hidden = false;
      return Promise.resolve();
    }
    return F.load().then(function (cars) {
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

  function finish(car) {
    root.style.visibility = "visible";
    window.JKCAR_CAR = car;
    F.localize();
    document.dispatchEvent(new CustomEvent("jkcar:car-ready", { detail: car }));
  }

  function render(car) {
    document.title = car.name + " rental in Hammamet | JK Car";
    var desc = car.description || car.name;
    setMeta('meta[name="description"]', desc);
    setMeta('meta[property="og:description"]', desc);
    setMeta('meta[name="twitter:description"]', desc);
    setMeta('meta[property="og:title"]', car.name + " rental in Hammamet | JK Car");
    setMeta('meta[name="twitter:title"]', car.name + " rental in Hammamet | JK Car");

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
      card.removeAttribute("data-await-car");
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
    } else if (!gal.children.length) {
      gal.innerHTML = car.gallery.map(function (p, i) {
        return '<div class="jkcar-gallery-slide w-slide"><div class="jkcar-gallery-frame"><img src="' + esc(F.asset(p)) + '" loading="' + (i ? "lazy" : "eager") +
          '" alt="' + esc(car.name) + " - photo " + (i + 1) + '" class="jkcar-gallery-image"/></div></div>';
      }).join("");
    }

    return renderRelated(car).then(function () { finish(car); });
  }

  var slug = slugFromUrl();
  var ssrSlug = document.documentElement.getAttribute("data-car-ssr");
  if (window.JKCAR_CAR && ssrSlug && ssrSlug === slug) {
    renderRelated(window.JKCAR_CAR).then(function () { finish(window.JKCAR_CAR); }).then(F.release, F.release);
    return;
  }

  if (!slug) { notFound("Car not found"); F.release(); return; }

  F.bySlug(slug).then(function (car) {
    if (!car) notFound("Car not found"); else return render(car);
  }).catch(function (e) {
    console.error("[JK Car] could not load the car", e);
    notFound("We could not load this car. Please refresh the page.");
  }).then(F.release, F.release);
})();
