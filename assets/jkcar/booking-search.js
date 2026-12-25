/*
 * JK Car - booking search box (pick-up / return place + dates + times).
 *
 * Mount:  <div data-jkcar-search></div>
 * Places: OpenStreetMap data via Photon (photon.komoot.io), restricted to Tunisia
 *         (bounding box + country code TN), Nominatim (countrycodes=tn) as fallback.
 * Submit: goes to /search/?pickup=..&return=..&pickupDate=..&pickupTime=..&returnDate=..&returnTime=..
 *         (same parameter names as the React app).
 */
(function () {
  "use strict";

  var SCRIPT = document.currentScript && document.currentScript.src;
  var ROOT = new URL("../../", SCRIPT || location.href);
  var SEARCH_URL = new URL("search/", ROOT).href;
  var ARROW_SRC = new URL("assets/cdn_prod_website-files_com/66dc179a1d6aa88848a4efac/676682bf44c92e272152469e_arrow-01.svg", ROOT).href;

  // Tunisia bounding box: minLon,minLat,maxLon,maxLat
  var TN_BBOX = "7.5,30.2,11.7,37.6";
  var TN_BIAS = { lat: 35.0, lon: 9.8 };
  var MIN_DAYS = 2;

  var QUICK_PICKS = [
    { label: "Tunis-Carthage Airport", sub: "Tunis", type: "airport" },
    { label: "Enfidha-Hammamet Airport", sub: "Enfidha", type: "airport" },
    { label: "Monastir Airport", sub: "Monastir", type: "airport" },
    { label: "Hammamet", sub: "Nabeul", type: "city" },
    { label: "Sousse", sub: "Sousse", type: "city" },
    { label: "Tunis", sub: "Tunis", type: "city" },
    { label: "Djerba", sub: "Médenine", type: "city" },
    { label: "Sfax", sub: "Sfax", type: "city" }
  ];

  var ICONS = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    plane: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15.5v-1.7l-8-5V4.5a1.5 1.5 0 0 0-3 0v4.3l-8 5v1.7l8-2.2v4.2l-2 1.5v1.4l3.5-1 3.5 1v-1.4l-2-1.5v-4.2z" fill="currentColor"/></svg>',
    train: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 11h14M8 21l2-4m6 4-2-4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="14" r="1" fill="currentColor"/><circle cx="15" cy="14" r="1" fill="currentColor"/></svg>',
    locate: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
  };

  var uid = 0;

  /* ---------- helpers ---------- */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parseYmd(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function toDateTime(dateStr, timeStr) {
    var d = parseYmd(dateStr);
    if (!d) return null;
    var t = /^(\d{2}):(\d{2})$/.exec(timeStr || "");
    d.setHours(t ? +t[1] : 12, t ? +t[2] : 0, 0, 0);
    return d;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function timeOptions(selected) {
    var out = "";
    for (var h = 0; h < 24; h++) {
      for (var m = 0; m < 60; m += 30) {
        var v = pad(h) + ":" + pad(m);
        out += '<option value="' + v + '"' + (v === selected ? " selected" : "") + ">" + v + "</option>";
      }
    }
    return out;
  }

  /* ---------- place search (OpenStreetMap, Tunisia only) ---------- */
  function uniq(arr) {
    var seen = {};
    return arr.filter(function (x) {
      if (!x) return false;
      var k = String(x).toLowerCase();
      if (seen[k]) return false;
      seen[k] = 1;
      return true;
    });
  }

  function typeFromOsm(key, value) {
    if (key === "aeroway" || value === "aerodrome" || value === "airport") return "airport";
    if (key === "railway" || value === "station" || value === "bus_station" || value === "bus_stop") return "station";
    if (key === "place" && /^(city|town|village|municipality|island|suburb|hamlet|neighbourhood|quarter)$/.test(value || "")) return "city";
    return "place";
  }

  // roads that are not meaningful pick-up places
  var ROAD_VALUES = /^(motorway|motorway_link|motorway_junction|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|track|path|footway|cycleway|service|road|bus_stop|platform)$/;
  var ARABIC = /[\u0600-\u06FF]/;

  function fromPhoton(f) {
    var p = f.properties || {};
    if (String(p.countrycode || "").toUpperCase() !== "TN") return null;
    if (p.osm_key === "highway" && ROAD_VALUES.test(p.osm_value || "")) return null;
    if (p.osm_key === "place" && /^(country|state|region)$/.test(p.osm_value || "")) return null;
    var c = f.geometry && f.geometry.coordinates;
    var street = [p.housenumber, p.street].filter(Boolean).join(" ");
    var label = p.name || street || p.district || p.city || p.state;
    if (!label) return null;
    var area = uniq([street && street !== label ? street : "", p.district, p.city, p.state]).filter(function (x) {
      return x.toLowerCase() !== label.toLowerCase();
    });
    return {
      label: label,
      sub: area.join(", "),
      value: uniq([label, p.city || p.district, p.state]).join(", "),
      type: typeFromOsm(p.osm_key, p.osm_value),
      lat: c ? c[1] : null,
      lon: c ? c[0] : null,
      osm: (p.osm_type || "") + (p.osm_id || "")
    };
  }

  function fromNominatim(r) {
    var a = r.address || {};
    var city = a.city || a.town || a.village || a.municipality || a.county;
    var label = r.name || (r.display_name || "").split(",")[0];
    var area = uniq([a.road, city, a.state]).filter(function (x) {
      return x.toLowerCase() !== String(label).toLowerCase();
    });
    return {
      label: label,
      sub: area.join(", "),
      value: uniq([label, city, a.state]).join(", "),
      type: typeFromOsm(r.category, r.type),
      lat: parseFloat(r.lat),
      lon: parseFloat(r.lon),
      osm: (r.osm_type || "") + (r.osm_id || "")
    };
  }

  // One entry per place name: OSM often returns the city, its boundary and several
  // nodes for the same town (and homonymous villages), which looks like duplicates.
  function dedupe(list) {
    var seen = {};
    return list.filter(function (x) {
      var k = x.label.toLowerCase().replace(/\s+/g, " ").trim();
      if (seen[k]) return false;
      seen[k] = 1;
      return true;
    });
  }
  // Latin query -> hide Arabic-only names and Arabic fragments (airports/cities first)
  function tidy(list, q) {
    if (ARABIC.test(q)) return list;
    var out = list
      .filter(function (x) { return !ARABIC.test(x.label); })
      .map(function (x) {
        var sub = x.sub.split(", ").filter(function (s) { return !ARABIC.test(s); }).join(", ");
        var val = x.value.split(", ").filter(function (s) { return !ARABIC.test(s); }).join(", ");
        return Object.assign({}, x, { sub: sub, value: val || x.label });
      });
    var rank = { airport: 0, city: 1, place: 2, station: 3 };
    return out
      .map(function (x, i) { return { x: x, i: i }; })
      .sort(function (a, b) { return (rank[a.x.type] - rank[b.x.type]) || (a.i - b.i); })
      .map(function (o) { return o.x; });
  }

  function searchPlaces(q, signal) {
    var url =
      "https://photon.komoot.io/api/?q=" + encodeURIComponent(q) +
      "&limit=20&lang=en&bbox=" + TN_BBOX +
      "&lat=" + TN_BIAS.lat + "&lon=" + TN_BIAS.lon;
    return fetch(url, { signal: signal })
      .then(function (r) {
        if (!r.ok) throw new Error("photon " + r.status);
        return r.json();
      })
      .then(function (j) {
        return dedupe(tidy((j.features || []).map(fromPhoton).filter(Boolean), q)).slice(0, 7);
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") throw err;
        var nurl =
          "https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=7" +
          "&countrycodes=tn&accept-language=en&q=" + encodeURIComponent(q);
        return fetch(nurl, { signal: signal })
          .then(function (r) {
            if (!r.ok) throw new Error("nominatim " + r.status);
            return r.json();
          })
          .then(function (rows) { return dedupe(tidy(rows.map(fromNominatim), q)); });
      });
  }

  function reverseGeocode(lat, lon) {
    return fetch("https://photon.komoot.io/reverse?lang=en&lat=" + lat + "&lon=" + lon)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var f = (j.features || []).map(fromPhoton).filter(Boolean)[0];
        if (!f) throw new Error("outside-tunisia");
        f.lat = lat; f.lon = lon;
        return f;
      });
  }

  /* ---------- location combobox ---------- */
  function Combo(root, opts) {
    var self = this;
    this.input = root.querySelector("input");
    this.list = root.querySelector(".jk-suggest");
    this.clearBtn = root.querySelector(".jk-clear");
    this.items = [];
    this.active = -1;
    this.timer = null;
    this.ctrl = null;
    this.place = null; // chosen place object
    this.onChange = opts.onChange || function () {};

    var input = this.input;
    input.addEventListener("input", function () {
      self.place = null;
      self.syncClear();
      self.onChange();
      var q = input.value.trim();
      clearTimeout(self.timer);
      if (q.length < 2) { self.showQuick(); return; }
      self.showMessage("Searching in Tunisia…");
      self.timer = setTimeout(function () { self.query(q); }, 300);
    });
    input.addEventListener("focus", function () {
      if (!input.value.trim()) self.showQuick();
      else if (!self.place && self.items.length) self.open();
    });
    input.addEventListener("keydown", function (e) { self.onKey(e); });
    document.addEventListener("mousedown", function (e) {
      if (!root.contains(e.target)) self.close();
    });
    this.list.addEventListener("mousedown", function (e) { e.preventDefault(); });
    this.list.addEventListener("click", function (e) {
      var li = e.target.closest("[data-i]");
      if (li) self.choose(self.items[+li.getAttribute("data-i")]);
    });
    if (this.clearBtn) {
      this.clearBtn.addEventListener("click", function () {
        input.value = ""; self.place = null; self.syncClear(); self.onChange();
        input.focus(); self.showQuick();
      });
    }
    this.syncClear();
  }
  Combo.prototype.syncClear = function () {
    if (this.clearBtn) this.clearBtn.hidden = !this.input.value;
  };
  Combo.prototype.open = function () {
    this.list.hidden = false;
    this.input.setAttribute("aria-expanded", "true");
  };
  Combo.prototype.close = function () {
    this.list.hidden = true;
    this.input.setAttribute("aria-expanded", "false");
    this.input.removeAttribute("aria-activedescendant");
    this.active = -1;
  };
  Combo.prototype.showMessage = function (msg) {
    this.items = [];
    this.list.innerHTML = '<li class="jk-suggest-msg" role="presentation">' + esc(msg) + "</li>";
    this.open();
  };
  Combo.prototype.render = function (items, heading, withLocate) {
    var self = this;
    this.items = items;
    this.active = -1;
    var html = "";
    if (heading) html += '<li class="jk-suggest-head" role="presentation">' + esc(heading) + "</li>";
    if (withLocate && navigator.geolocation) {
      html += '<li class="jk-suggest-item jk-locate" role="option" data-locate="1" id="' + this.input.id + '-opt-loc"><span class="jk-ico">' + ICONS.locate + '</span><span class="jk-suggest-text"><b>Use my current location</b></span></li>';
    }
    items.forEach(function (it, i) {
      var icon = it.type === "airport" ? ICONS.plane : it.type === "station" ? ICONS.train : ICONS.pin;
      html += '<li class="jk-suggest-item" role="option" data-i="' + i + '" id="' + self.input.id + "-opt-" + i + '"><span class="jk-ico">' + icon + '</span><span class="jk-suggest-text"><b>' + esc(it.label) + "</b>" + (it.sub ? "<small>" + esc(it.sub) + "</small>" : "") + "</span></li>";
    });
    this.list.innerHTML = html;
    var loc = this.list.querySelector("[data-locate]");
    if (loc) loc.addEventListener("click", function () { self.locate(); });
    this.open();
  };
  Combo.prototype.showQuick = function () {
    this.render(QUICK_PICKS, "Popular in Tunisia", true);
  };
  Combo.prototype.query = function (q) {
    var self = this;
    if (this.ctrl) this.ctrl.abort();
    this.ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    searchPlaces(q, this.ctrl && this.ctrl.signal)
      .then(function (items) {
        if (self.input.value.trim() !== q) return;
        if (!items.length) self.showMessage("No places found in Tunisia for “" + q + "”");
        else self.render(items);
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") return;
        self.showMessage("Place search is unavailable right now. You can type the address manually.");
      });
  };
  Combo.prototype.locate = function () {
    var self = this;
    this.showMessage("Finding your position…");
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        reverseGeocode(pos.coords.latitude, pos.coords.longitude)
          .then(function (p) { self.choose(p); })
          .catch(function () { self.showMessage("Your position is outside Tunisia. Please search a place."); });
      },
      function () { self.showMessage("Location access was denied. Please search a place."); },
      { timeout: 8000 }
    );
  };
  Combo.prototype.choose = function (it) {
    if (!it) return;
    this.place = it;
    this.input.value = it.value || it.label;
    this.syncClear();
    this.close();
    this.onChange();
  };
  Combo.prototype.onKey = function (e) {
    var opts = this.list.querySelectorAll("[role=option]");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (this.list.hidden) { this.input.value.trim() ? this.open() : this.showQuick(); return; }
      if (!opts.length) return;
      this.active = e.key === "ArrowDown" ? (this.active + 1) % opts.length : (this.active - 1 + opts.length) % opts.length;
      for (var i = 0; i < opts.length; i++) opts[i].classList.toggle("is-active", i === this.active);
      this.input.setAttribute("aria-activedescendant", opts[this.active].id);
      opts[this.active].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      if (!this.list.hidden && this.active >= 0) {
        e.preventDefault();
        opts[this.active].click();
      }
    } else if (e.key === "Escape") {
      this.close();
    }
  };

  /* ---------- the form ---------- */
  function tt(key, vars) {
    return window.JKCAR && window.JKCAR.t ? window.JKCAR.t(key, vars) : key;
  }

  function mount(host, options) {
    options = options || {};
    var n = ++uid;
    var today = new Date();
    var defPickup = addDays(today, 1);
    var defReturn = addDays(defPickup, MIN_DAYS - 1);
    var submitLabel = options.submitLabel || tt("search.showCars");
    var placePh = tt("search.placeholder");

    host.classList.add("jk-search-host");
    host.innerHTML =
      '<form class="jk-search' + (options.compact ? " jk-search--compact" : "") + (options.card ? " jk-search--card" : "") + '" novalidate>' +
        '<div class="jk-row jk-row-places">' +
          '<div class="jk-field jk-field-place" data-role="pickup">' +
            '<label for="jk-pickup-' + n + '">' + esc(tt("search.pickup")) + "</label>" +
            '<div class="jk-input">' +
              '<span class="jk-ico jk-ico-lead">' + ICONS.pin + "</span>" +
              '<input id="jk-pickup-' + n + '" name="pickup" type="text" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="jk-pickup-list-' + n + '" placeholder="' + esc(placePh) + '" />' +
              '<button type="button" class="jk-clear" aria-label="Clear pick-up location" hidden>&times;</button>' +
            "</div>" +
            '<ul class="jk-suggest" id="jk-pickup-list-' + n + '" role="listbox" hidden></ul>' +
          "</div>" +
          '<div class="jk-field jk-field-place" data-role="return" hidden>' +
            '<label for="jk-return-' + n + '">' + esc(tt("search.return")) + "</label>" +
            '<div class="jk-input">' +
              '<span class="jk-ico jk-ico-lead">' + ICONS.pin + "</span>" +
              '<input id="jk-return-' + n + '" name="return" type="text" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="jk-return-list-' + n + '" placeholder="' + esc(placePh) + '" />' +
              '<button type="button" class="jk-clear" aria-label="Clear return location" hidden>&times;</button>' +
            "</div>" +
            '<ul class="jk-suggest" id="jk-return-list-' + n + '" role="listbox" hidden></ul>' +
          "</div>" +
        "</div>" +
        '<label class="jk-same"><input type="checkbox" name="same" checked /> <span>' + esc(tt("search.sameLocation")) + "</span></label>" +
        '<div class="jk-row jk-row-dates">' +
          '<div class="jk-field jk-field-when">' +
            '<label for="jk-pdate-' + n + '">' + esc(tt("search.pickupDate")) + "</label>" +
            '<div class="jk-when">' +
              '<div class="jk-input jk-input-date"><span class="jk-ico jk-ico-lead">' + ICONS.calendar + '</span><input id="jk-pdate-' + n + '" name="pickupDate" type="date" /></div>' +
              '<div class="jk-input jk-input-time"><span class="jk-ico jk-ico-lead">' + ICONS.clock + '</span><select name="pickupTime" aria-label="Pick-up time">' + timeOptions("10:00") + "</select></div>" +
            "</div>" +
          "</div>" +
          '<div class="jk-field jk-field-when">' +
            '<label for="jk-rdate-' + n + '">' + esc(tt("search.returnDate")) + "</label>" +
            '<div class="jk-when">' +
              '<div class="jk-input jk-input-date"><span class="jk-ico jk-ico-lead">' + ICONS.calendar + '</span><input id="jk-rdate-' + n + '" name="returnDate" type="date" /></div>' +
              '<div class="jk-input jk-input-time"><span class="jk-ico jk-ico-lead">' + ICONS.clock + '</span><select name="returnTime" aria-label="Return time">' + timeOptions("10:00") + "</select></div>" +
            "</div>" +
          "</div>" +
          '<button type="submit" class="jk-submit button-icon"><span class="button-icon-text-wrap"><span class="button-text-wrap" style="display:block;overflow:hidden;position:relative"><span class="button-icon-text one" style="display:block">' + esc(submitLabel) + '</span><span class="button-icon-text two" style="display:block">' + esc(submitLabel) + '</span></span></span><span class="button-icon-square"><img src="' + ARROW_SRC + '" alt="" class="button-icon-image"/><img src="' + ARROW_SRC + '" alt="" class="button-icon-hover-icon"/></span></button>' +
        "</div>" +
        '<p class="jk-error" role="alert" hidden></p>' +
        '<p class="jk-duration" aria-live="polite" hidden></p>' +
      "</form>";

    var form = host.querySelector("form");
    var same = form.elements.same;
    var pDate = form.elements.pickupDate, rDate = form.elements.returnDate;
    var pTime = form.elements.pickupTime, rTime = form.elements.returnTime;
    var errEl = form.querySelector(".jk-error");
    var durEl = form.querySelector(".jk-duration");
    var retField = form.querySelector('[data-role="return"]');

    var pickupCombo = new Combo(form.querySelector('[data-role="pickup"]'), { onChange: clearError });
    var returnCombo = new Combo(retField, { onChange: clearError });

    function minReturnYmd(pickupYmd) {
      var pickup = parseYmd(pickupYmd);
      return pickup ? ymd(addDays(pickup, MIN_DAYS - 1)) : ymd(today);
    }

    pDate.min = ymd(today);
    pDate.value = ymd(defPickup);
    rDate.min = minReturnYmd(pDate.value);
    rDate.value = ymd(defReturn);

    function showError(msg, field) {
      errEl.textContent = msg;
      errEl.hidden = false;
      if (field) { field.focus(); }
    }
    function clearError() { errEl.hidden = true; }

    function days() {
      var a = parseYmd(pDate.value), b = parseYmd(rDate.value);
      if (!a || !b) return 0;
      return Math.max(1, Math.round((b - a) / 86400000) + 1); // both days count (same rule as the React app)
    }
    function updateDuration() {
      var d = days();
      var s = toDateTime(pDate.value, pTime.value), e = toDateTime(rDate.value, rTime.value);
      if (!d || !s || !e || e <= s) { durEl.hidden = true; return; }
      var tt = window.JKCAR && window.JKCAR.t ? window.JKCAR.t : function (k, v) { return k; };
      durEl.textContent = d === 1 ? tt("search.period", { n: d }) : tt("search.period_plural", { n: d });
      durEl.hidden = false;
    }

    same.addEventListener("change", function () {
      retField.hidden = same.checked;
      clearError();
      if (!same.checked) form.elements.return.focus();
    });
    pDate.addEventListener("change", function () {
      rDate.min = minReturnYmd(pDate.value || ymd(today));
      if (pDate.value && (!rDate.value || rDate.value < rDate.min)) rDate.value = rDate.min;
      clearError(); updateDuration();
    });
    [rDate, pTime, rTime].forEach(function (el) {
      el.addEventListener("change", function () { clearError(); updateDuration(); });
    });

    function values() {
      var pickup = form.elements.pickup.value.trim();
      var ret = same.checked ? pickup : form.elements.return.value.trim();
      return {
        pickup: pickup, ret: ret,
        pickupDate: pDate.value, pickupTime: pTime.value,
        returnDate: rDate.value, returnTime: rTime.value
      };
    }

    function validate(v) {
      if (!v.pickup) return ["Choose a pick-up location.", form.elements.pickup];
      if (!same.checked && !v.ret) return ["Choose a return location, or tick “same location”.", form.elements.return];
      if (!v.pickupDate) return ["Choose a pick-up date.", pDate];
      if (!v.returnDate) return ["Choose a return date.", rDate];
      var s = toDateTime(v.pickupDate, v.pickupTime), e = toDateTime(v.returnDate, v.returnTime);
      if (s < new Date()) return ["The pick-up time is in the past. Choose a later time.", pTime];
      if (e <= s) return ["The return must be after the pick-up.", rDate];
      if (days() < MIN_DAYS) return ["The minimum rental is 2 days.", rDate];
      return null;
    }

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = values();
      var bad = validate(v);
      if (bad) { showError(bad[0], bad[1]); return; }
      var q = new URLSearchParams({
        pickup: v.pickup, "return": v.ret,
        pickupDate: v.pickupDate, pickupTime: v.pickupTime,
        returnDate: v.returnDate, returnTime: v.returnTime
      });
      var pp = pickupCombo.place, rp = same.checked ? pp : returnCombo.place;
      if (pp && pp.lat != null) q.set("pickupGeo", pp.lat.toFixed(5) + "," + pp.lon.toFixed(5));
      if (rp && rp.lat != null) q.set("returnGeo", rp.lat.toFixed(5) + "," + rp.lon.toFixed(5));
      var onSubmit = options.onSubmit;
      var target = (window.JKCAR && window.JKCAR.pageUrl ? window.JKCAR.pageUrl(SEARCH_URL) : SEARCH_URL) + "?" + q.toString();
      if (onSubmit) { onSubmit(target, q); } else { location.href = target; }
    });

    updateDuration();

    return {
      form: form,
      getValues: values,
      fill: function (p) {
        if (!p) return;
        if (p.pickup) { form.elements.pickup.value = p.pickup; pickupCombo.syncClear(); }
        if (p.ret && p.ret !== p.pickup) {
          same.checked = false; retField.hidden = false;
          form.elements.return.value = p.ret; returnCombo.syncClear();
        }
        if (p.pickupDate) { pDate.value = p.pickupDate; rDate.min = minReturnYmd(p.pickupDate); }
        if (p.pickupTime) pTime.value = p.pickupTime;
        if (p.returnDate) rDate.value = p.returnDate;
        if (p.returnTime) rTime.value = p.returnTime;
        updateDuration();
      }
    };
  }

  window.JKCarSearch = { mount: mount, ymd: ymd, parseYmd: parseYmd, minDays: MIN_DAYS };

  function auto(force) {
    var hosts = document.querySelectorAll("[data-jkcar-search]");
    for (var i = 0; i < hosts.length; i++) {
      if (!force && hosts[i].getAttribute("data-mounted")) continue;
      // Preserve filled values across language remounts
      var prev = hosts[i].jkcarSearch && hosts[i].jkcarSearch.getValues ? hosts[i].jkcarSearch.getValues() : null;
      hosts[i].setAttribute("data-mounted", "1");
      var opts = {
        compact: hosts[i].hasAttribute("data-compact"),
        card: hosts[i].hasAttribute("data-card"),
        submitLabel: hosts[i].getAttribute("data-submit-label") || undefined
      };
      var inst = mount(hosts[i], opts);
      if (prev && inst && inst.fill) inst.fill(prev);
      hosts[i].jkcarSearch = inst;
    }
    document.dispatchEvent(new CustomEvent("jkcar:search-ready"));
  }
  function start() {
    if (window.JKCAR && window.JKCAR.whenReady) window.JKCAR.whenReady(function () { auto(true); });
    else auto(true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  document.addEventListener("jkcar:locale", function () { auto(true); });
})();
