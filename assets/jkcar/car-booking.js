/*
 * JK Car - "Book this car" box on a car page.
 * The visitor picks pick-up / drop-off places and dates; we show the price, check that this car is free
 * for those dates and then open the booking onboarding page with the quote.
 *
 * Needs: booking-search.js (form + place search), config.js (optional Supabase).
 * Mount: <div class="jk-book-card" data-car-id=".." data-car-name=".." data-car-price=".."><div data-book-host></div></div>
 * Availability sources are the same as the "available cars" page: blocks.json + Supabase RPC.
 */
(function () {
  "use strict";

  var card = document.querySelector(".jk-book-card");
  if (!card || !window.JKCarSearch) return;

  // the translations load asynchronously: mount the form once they are ready (otherwise labels show raw keys)
  var SRC = document.currentScript.src;
  function boot() {

  var BASE = new URL("./", SRC); // .../assets/jkcar/
  var ROOT = new URL("../../", BASE);
  var CFG = window.JKCAR_CONFIG || {};

  var car = {
    id: card.getAttribute("data-car-id"),
    name: card.getAttribute("data-car-name"),
    price: parseFloat(card.getAttribute("data-car-price")) || 0
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function daysBetween(a, b) {
    var x = JKCarSearch.parseYmd(a), y = JKCarSearch.parseYmd(b);
    return Math.max(1, Math.round((y - x) / 86400000) + 1); // both days count (same rule as the search page)
  }

  /* ---------- availability of THIS car ---------- */
  function manualBusy(from, to) {
    return fetch(new URL("blocks.json", BASE).href, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (list) {
        return (list || []).some(function (b) { return String(b.carId) === String(car.id) && b.from <= to && b.to >= from; });
      })
      .catch(function () { return false; });
  }
  function supabaseBusy(from, to) {
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) return Promise.resolve({ busy: false, checked: false });
    var url = CFG.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/" + (CFG.availabilityRpc || "get_unavailable_car_ids");
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: CFG.supabaseAnonKey, Authorization: "Bearer " + CFG.supabaseAnonKey },
      body: JSON.stringify({ p_pickup: from, p_return: to })
    })
      .then(function (r) { if (!r.ok) throw new Error("rpc " + r.status); return r.json(); })
      .then(function (rows) {
        return { busy: (rows || []).some(function (x) { return String(x.car_id) === String(car.id); }), checked: true };
      })
      .catch(function () { return { busy: false, checked: false }; });
  }
  var cache = {};
  function availability(from, to) {
    var key = from + "|" + to;
    if (!cache[key]) {
      cache[key] = Promise.all([manualBusy(from, to), supabaseBusy(from, to)]).then(function (r) {
        return { busy: r[0] || r[1].busy, checked: r[1].checked };
      });
    }
    return cache[key];
  }

  /* ---------- the box ---------- */
  var host = card.querySelector("[data-book-host]");
  var inst = JKCarSearch.mount(host, {
    compact: true,
    card: true,
    submitLabel: "Book this car",
    onSubmit: submit
  });
  var form = inst.form;

  var quote = document.createElement("div");
  quote.className = "jk-quote";
  quote.setAttribute("aria-live", "polite");
  quote.hidden = true;
  form.appendChild(quote);
  var errEl = form.querySelector(".jk-error");

  // dates / places chosen earlier on the search page
  var q = new URLSearchParams(location.search);
  if (q.get("pickupDate") && q.get("returnDate")) {
    inst.fill({
      pickup: q.get("pickup") || "",
      ret: q.get("return") || "",
      pickupDate: q.get("pickupDate"),
      pickupTime: q.get("pickupTime") || "10:00",
      returnDate: q.get("returnDate"),
      returnTime: q.get("returnTime") || "10:00"
    });
  }

  function current() {
    var f = form.elements;
    return { from: f.pickupDate.value, to: f.returnDate.value, pt: f.pickupTime.value, rt: f.returnTime.value };
  }

  var token = 0;
  function refresh() {
    var c = current();
    var a = JKCarSearch.parseYmd(c.from), b = JKCarSearch.parseYmd(c.to);
    var mine = ++token;
    if (!a || !b || b < a) { quote.hidden = true; return; }
    var days = daysBetween(c.from, c.to);
    var total = days * car.price;
    quote.hidden = false;
    quote.className = "jk-quote";
    quote.innerHTML =
      '<div class="jk-quote-row"><span>' + days + (days === 1 ? " day" : " days") + " &times; " + car.price + ' DT</span><b>' + total + ' DT total</b></div>' +
      '<div class="jk-quote-status">Checking availability&hellip;</div>';
    availability(c.from, c.to).then(function (r) {
      if (mine !== token) return;
      var st = quote.querySelector(".jk-quote-status");
      if (r.busy) {
        quote.classList.add("is-busy");
        st.textContent = car.name + " is already booked for these dates. Try other dates.";
      } else {
        quote.classList.add("is-free");
        st.textContent = r.checked ? car.name + " is available for these dates." : "We will confirm availability when you send your request.";
      }
    });
  }
  form.addEventListener("change", refresh);
  form.addEventListener("input", function (e) { if (e.target.type === "date") refresh(); });
  refresh();

  function submit(_target, params) {
    var c = current();
    availability(c.from, c.to).then(function (r) {
      if (r.busy) {
        errEl.hidden = true; // the red availability line under the form already says it
        refresh();
        quote.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      var days = daysBetween(c.from, c.to);
      if (days < (window.JKCarSearch && JKCarSearch.minDays ? JKCarSearch.minDays : 2)) {
        errEl.hidden = false;
        errEl.textContent = "The minimum rental is 2 days.";
        return;
      }
      var total = days * car.price;
      var q = new URLSearchParams({
        type: "car",
        carId: String(car.id),
        carName: car.name,
        carImage: card.getAttribute("data-car-image") || "",
        price: String(car.price),
        pickup: params.get("pickup"),
        "return": params.get("return"),
        pickupDate: c.from,
        pickupTime: c.pt,
        returnDate: c.to,
        returnTime: c.rt,
        days: String(days),
        totalPrice: String(total)
      });
      if (params.get("pickupGeo")) q.set("pickupGeo", params.get("pickupGeo"));
      if (params.get("returnGeo")) q.set("returnGeo", params.get("returnGeo"));
      var bookingUrl = new URL("booking/", ROOT).href;
      location.href = (window.JKCAR && window.JKCAR.pageUrl ? window.JKCAR.pageUrl(bookingUrl) : bookingUrl) + "?" + q.toString();
    });
  }

  }
  function go() { if (window.JKCAR && window.JKCAR.whenReady) window.JKCAR.whenReady(boot); else boot(); }
  // the car page fills the box (id, name, price) from Supabase first
  if (card.hasAttribute("data-await-car") && !window.JKCAR_CAR) document.addEventListener("jkcar:car-ready", go, { once: true });
  else go();
})();
