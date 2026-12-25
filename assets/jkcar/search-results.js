/*
 * JK Car - "available cars" results page.
 * Reads the search from the URL, removes cars that are booked in that period, lists the rest.
 *
 * Availability sources (merged):
 *   1. assets/jkcar/blocks.json   manual blocks  [{ "carId": "1", "from": "2026-12-20", "to": "2026-12-25", "note": "service" }]
 *   2. Supabase RPC               get_unavailable_car_ids(p_pickup, p_return)   (see supabase/supabase_availability.sql)
 *                                 enabled when supabaseUrl + supabaseAnonKey are set in config.js
 * Date rule: a car is busy if a booking overlaps [pickupDate, returnDate] (both days inclusive).
 */
(function () {
  "use strict";

  var BASE = new URL("./", document.currentScript.src); // .../assets/jkcar/
  var ROOT = new URL("../../", BASE);
  var CFG = window.JKCAR_CONFIG || {};
  var ICON_DIR = "assets/cdn_prod_website-files_com/66dc179a1d6aa88848a4efac/";
  var ICONS = {
    seat: ICON_DIR + "6750396b4ddf4c46d50f6cc4_car-seat.svg",
    gearbox: ICON_DIR + "6750396bcc42b344a21c720d_gearbox.svg",
    luggage: ICON_DIR + "6750396bef54164e709fd920_luggage.svg"
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function rootUrl(p) {
    var href = new URL(p, ROOT).href;
    return window.JKCAR && window.JKCAR.pageUrl ? window.JKCAR.pageUrl(href) : href;
  }
  function fmtDate(ymd, time) {
    var d = JKCarSearch.parseYmd(ymd);
    if (!d) return ymd;
    var s = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    return time ? s + ", " + time : s;
  }
  function getJson(url) {
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(url + " " + r.status);
      return r.json();
    });
  }

  function readParams() {
    var q = new URLSearchParams(location.search);
    var p = {
      pickup: q.get("pickup") || "",
      ret: q.get("return") || q.get("pickup") || "",
      pickupDate: q.get("pickupDate") || "",
      pickupTime: q.get("pickupTime") || "10:00",
      returnDate: q.get("returnDate") || "",
      returnTime: q.get("returnTime") || "10:00"
    };
    p.days = (JKCarSearch.parseYmd(p.pickupDate) && JKCarSearch.parseYmd(p.returnDate))
      ? daysBetween(p.pickupDate, p.returnDate)
      : 0;
    p.valid = !!(p.pickup && p.days >= (JKCarSearch.minDays || 2));
    return p;
  }

  function daysBetween(a, b) {
    var x = JKCarSearch.parseYmd(a), y = JKCarSearch.parseYmd(b);
    return Math.max(1, Math.round((y - x) / 86400000) + 1); // both days count (same rule as the React app)
  }

  /* ---- availability ---- */
  function manualBlocks(p) {
    return getJson(new URL("blocks.json", BASE).href)
      .then(function (list) {
        var ids = {};
        (list || []).forEach(function (b) {
          if (b.from <= p.returnDate && b.to >= p.pickupDate) ids[String(b.carId)] = "Not available for these dates";
        });
        return ids;
      })
      .catch(function () { return {}; });
  }

  function supabaseBookings(p) {
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) {
      console.warn("[JK Car] Supabase is not configured (assets/jkcar/config.js): bookings are not checked.");
      return Promise.resolve({ ids: {}, checked: false });
    }
    var url = CFG.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/" + (CFG.availabilityRpc || "get_unavailable_car_ids");
    return fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: CFG.supabaseAnonKey,
        Authorization: "Bearer " + CFG.supabaseAnonKey
      },
      body: JSON.stringify({ p_pickup: p.pickupDate, p_return: p.returnDate })
    })
      .then(function (r) {
        if (!r.ok) throw new Error("rpc " + r.status);
        return r.json();
      })
      .then(function (rows) {
        var ids = {};
        (rows || []).forEach(function (row) { ids[String(row.car_id)] = "Booked for these dates"; });
        return { ids: ids, checked: true };
      })
      .catch(function (e) {
        console.warn("[JK Car] Could not check bookings:", e);
        return { ids: {}, checked: false, failed: true };
      });
  }

  function t(key, vars) { return window.JKCAR && window.JKCAR.t ? window.JKCAR.t(key, vars) : key; }
  function money(n) { return window.JKCAR && window.JKCAR.money ? window.JKCAR.money(n) : (n + " DT"); }

  /* ---- rendering ---- */
  function cardHtml(car, p, days, busyReason) {
    // keep the chosen places and dates so the car page opens its booking box already filled
    var href = window.JKCAR_FLEET.href(car, p.valid ? location.search : "");
    var luggage = car.luggage + " " + t("fleet.bags");
    var total = car.price * days;
    var daysLabel = days === 1 ? t("fleet.days", { n: days }) : t("fleet.days_plural", { n: days });
    var inner =
      (busyReason ? '<span class="jk-badge">' + esc(busyReason) + "</span>" : "") +
      '<div class="car-image-wrap"><img src="' + window.JKCAR_FLEET.asset(car.image) + '" loading="lazy" alt="' + esc(car.name) + '" class="car-image"/></div>' +
      "<div>" +
        '<div class="car-title-wrap"><h2 class="car-title">' + esc(car.name) + '</h2><div class="car-price-wrap"><div class="car-rent-price" data-tnd="' + car.price + '">' + money(car.price) + '</div><div class="car-rent-text">' + esc(t("money.perDay")) + "</div></div></div>" +
        '<div class="car-divider"></div>' +
        '<div class="grid-car-meta">' +
          '<div class="car-meta-item"><img src="' + rootUrl(ICONS.seat) + '" alt="" class="car-meta-icon"/><div><div class="text-small">' + esc(t("fleet.seat")) + '</div><div class="car-meta-value">' + car.seats + "</div></div></div>" +
          '<div class="car-meta-item"><img src="' + rootUrl(ICONS.gearbox) + '" alt="" class="car-meta-icon"/><div><div class="text-small">' + esc(t("fleet.gearbox")) + '</div><div class="car-meta-value">' + esc(car.transmission) + "</div></div></div>" +
          '<div class="car-meta-item"><img src="' + rootUrl(ICONS.luggage) + '" alt="" class="car-meta-icon"/><div><div class="text-small">' + esc(t("fleet.luggage")) + '</div><div class="car-meta-value">' + luggage + "</div></div></div>" +
        "</div>" +
        '<div class="jk-car-total"><span>' + esc(daysLabel) + '</span><b>' + esc(t("fleet.total", { amount: money(total) })) + "</b></div>" +
      "</div>";
    return '<div role="listitem" class="w-dyn-item"><a href="' + href + '" class="car-item w-inline-block' + (busyReason ? " jk-car--unavailable" : "") + '"' + (busyReason ? ' aria-disabled="true" tabindex="-1"' : "") + ">" + inner + "</a></div>";
  }

  function run() {
    var host = document.querySelector("[data-jkcar-search]");
    var meta = document.getElementById("jk-results-meta");
    var grid = document.getElementById("jk-results");
    var more = document.getElementById("jk-results-more");
    var p = readParams();

    if (host && host.jkcarSearch) {
      host.jkcarSearch.fill({
        pickup: p.pickup, ret: p.ret,
        pickupDate: p.pickupDate, pickupTime: p.pickupTime,
        returnDate: p.returnDate, returnTime: p.returnTime
      });
    }

    if (!p.valid) {
      var shortRental = p.pickup && p.days > 0 && p.days < (JKCarSearch.minDays || 2);
      meta.innerHTML = shortRental
        ? "<h2>Find your car</h2><p>The minimum rental is 2 days. Choose a longer period to see which cars are available.</p>"
        : "<h2>Find your car</h2><p>Choose a pick-up place and your dates to see which cars are available.</p>";
      grid.innerHTML = "";
      return;
    }

    var days = daysBetween(p.pickupDate, p.returnDate);
    var sameLoc = p.ret.toLowerCase() === p.pickup.toLowerCase();
    document.title = "Available cars | JK Car";

    grid.innerHTML = '<div class="jk-skeleton"></div><div class="jk-skeleton"></div><div class="jk-skeleton"></div>';
    meta.innerHTML = "<h2>Checking availability…</h2>";

    Promise.all([window.JKCAR_FLEET.load(), manualBlocks(p), supabaseBookings(p)])
      .then(function (res) {
        var fleet = res[0], manual = res[1], sb = res[2];
        var busy = {};
        Object.keys(manual).forEach(function (k) { busy[k] = manual[k]; });
        Object.keys(sb.ids).forEach(function (k) { busy[k] = sb.ids[k]; });

        var free = fleet.filter(function (c) { return !busy[c.id]; }).sort(function (a, b) { return a.price - b.price; });
        var taken = fleet.filter(function (c) { return busy[c.id]; });

        meta.innerHTML =
          "<h2>" + free.length + (free.length === 1 ? " car" : " cars") + " available</h2>" +
          "<p>" + esc(fmtDate(p.pickupDate, p.pickupTime)) + " &rarr; " + esc(fmtDate(p.returnDate, p.returnTime)) + " &middot; " + days + (days === 1 ? " day" : " days") + "<br>" +
          "Pick-up: " + esc(p.pickup) + (sameLoc ? "" : " &middot; Return: " + esc(p.ret)) + "</p>";

        var html = "";
        if (sb.failed) {
          html += '<p class="jk-notice">We could not confirm live availability right now. Showing the full fleet; we will confirm your car when you book.</p>';
        }
        if (free.length) {
          html += free.map(function (c) { return cardHtml(c, p, days, ""); }).join("");
        } else {
          html += '<div class="jk-empty"><h3>No cars available for these dates</h3><p>Try different dates or times, or <a href="' + rootUrl("contact/") + '">contact us</a> and we will find a solution.</p></div>';
        }
        grid.innerHTML = html;
        // notice/empty must not sit inside the 3-column grid: move them out
        var out = grid.querySelectorAll(".jk-notice, .jk-empty");
        for (var i = out.length - 1; i >= 0; i--) grid.parentNode.insertBefore(out[i], grid);

        if (more) {
          more.innerHTML = taken.length
            ? '<h3 class="jk-subhead">Not available for these dates</h3><div role="list" class="grid-car">' + taken.map(function (c) { return cardHtml(c, p, days, busy[c.id]); }).join("") + "</div>"
            : "";
        }
      })
      .catch(function (e) {
        console.error(e);
        meta.innerHTML = "<h2>Something went wrong</h2><p>We could not load the fleet. Please refresh the page.</p>";
        grid.innerHTML = "";
      });
  }

  function start() {
    var host = document.querySelector("[data-jkcar-search]");
    if (host && !host.jkcarSearch) {
      document.addEventListener("jkcar:search-ready", run, { once: true });
    } else {
      run();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  document.addEventListener("jkcar:locale", function () { run(); });
})();
