/* JK Car - excursion & airport-transfer quote forms.
   Prices and options come from the previous React site (Excursions.tsx / AirportTransfers.tsx):
   - excursion  = group price (1-3 persons: price, 4-7 persons: price3) + vehicle (sedan, or minivan +50 DT: automatic from 4 persons)
   - transfer   = airport price + vehicle
       · 1-3 passengers: Sedan or 7 seats (chosen)
       · 4-6 passengers: 7 seats automatic
       · 7+ passengers: 2 Sedans automatic (2 × airport price)
     Contact fields (name, WhatsApp with searchable country code, email) + optional notes.
   "Request booking" opens the booking onboarding page with the quote. */
(function () {
  "use strict";

  var SCRIPT = document.currentScript && document.currentScript.src;
  var ROOT = new URL("../../", SCRIPT || location.href);
  var ARROW = new URL("assets/cdn_prod_website-files_com/66dc179a1d6aa88848a4efac/676682bf44c92e272152469e_arrow-01.svg", ROOT).href;

  // Excursions: sedan or minivan only. From 4 persons the minivan is automatic (a sedan does not fit).
  var VEHICLES = [
    { id: "sedan", label: "Sedan", extra: 0 },
    { id: "minivan", label: "Minivan", extra: 50 }
  ];
  var MINIVAN_FROM = 4;
  var AIRPORTS = [
    { id: "tunis-carthage", label: "Tunis-Carthage Airport", price: 150 },
    { id: "enfidha", label: "Enfidha-Hammamet Airport", price: 110 },
    { id: "monastir", label: "Monastir Airport", price: 200 }
  ];
  var TRANSFER_CARS = [
    { id: "sedan", label: "Sedan", extra: 0, multiplier: 1 },
    { id: "minivan", label: "7 seats", extra: 60, multiplier: 1 },
    { id: "two-sedans", label: "2 Sedans", extra: 0, multiplier: 2 }
  ];
  var TRANSFER_VAN_FROM = 4;   // 4-6 → 7 seats
  var TRANSFER_TWO_FROM = 7;   // 7+ → 2 Sedans
  var PLACES = ["Hammamet", "Tunis", "Sousse", "Monastir", "Nabeul"];
  // iso = ISO 3166-1 alpha-2 for flag images (emoji flags often don't show on Windows)
  var COUNTRY_CODES = [
    { code: "+216", country: "Tunisia", iso: "tn" },
    { code: "+33", country: "France", iso: "fr" },
    { code: "+1", country: "USA / Canada", iso: "us" },
    { code: "+44", country: "United Kingdom", iso: "gb" },
    { code: "+49", country: "Germany", iso: "de" },
    { code: "+39", country: "Italy", iso: "it" },
    { code: "+34", country: "Spain", iso: "es" },
    { code: "+213", country: "Algeria", iso: "dz" },
    { code: "+212", country: "Morocco", iso: "ma" },
    { code: "+20", country: "Egypt", iso: "eg" },
    { code: "+971", country: "UAE", iso: "ae" },
    { code: "+966", country: "Saudi Arabia", iso: "sa" },
    { code: "+90", country: "Turkey", iso: "tr" },
    { code: "+32", country: "Belgium", iso: "be" },
    { code: "+41", country: "Switzerland", iso: "ch" },
    { code: "+31", country: "Netherlands", iso: "nl" },
    { code: "+351", country: "Portugal", iso: "pt" },
    { code: "+48", country: "Poland", iso: "pl" },
    { code: "+7", country: "Russia", iso: "ru" },
    { code: "+86", country: "China", iso: "cn" }
  ];
  function flagImg(iso, cls) {
    return '<img class="' + (cls || "jk-flag") + '" src="https://flagcdn.com/w40/' + iso + '.png" width="20" height="15" alt="" loading="lazy" />';
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function t(key, vars) { return window.JKCAR && window.JKCAR.t ? window.JKCAR.t(key, vars) : key; }
  function dt(n) { return window.JKCAR && window.JKCAR.money ? window.JKCAR.money(n) : (n + " DT"); }
  function plus(n) { return window.JKCAR && window.JKCAR.money ? window.JKCAR.money(n, { plus: true }) : (n ? "+" + n + " DT" : "+0 DT"); }
  function vehLabel(id) {
    if (id === "sedan") return t("booking.sedan");
    if (id === "minivan") return t("booking.minivan");
    if (id === "two-sedans" || id === "twoSedans") return t("booking.twoSedans");
    return id;
  }
  function airportLabel(id) {
    if (id === "tunis-carthage") return t("transfers.tunis");
    if (id === "enfidha") return t("transfers.enfidha");
    if (id === "monastir") return t("transfers.monastir");
    return id;
  }

  var ICONS = {
    cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 10h17M8 3v4M16 3v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    users: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.5" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5M16 5.6a3 3 0 0 1 0 5.8M18 14.3c1.7.6 2.7 2.1 3 4.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    car: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15.5V12l1.7-4.2A2 2 0 0 1 7.6 6.5h8.8a2 2 0 0 1 1.9 1.3L20 12v3.5M4 15.5h16M4 15.5v2h3v-2M17 15.5v2h3v-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7.5" cy="12.5" r=".9" fill="currentColor"/><circle cx="16.5" cy="12.5" r=".9" fill="currentColor"/></svg>',
    plane: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13l8-2.2L7.5 4h2l6.2 5.6 4.3-1.2c1.2-.3 2 .3 1.8 1-.2.7-.9 1.2-2 1.5l-4.3 1.2L11.6 20h-2L10 12.9 5.5 14.2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.4 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="10.5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'
  };

  function select(name, icon, options, placeholder) {
    return (
      '<div class="jk-input"><span class="jk-ico jk-ico-lead">' + icon + "</span>" +
      '<select name="' + name + '" id="jk-' + name + '">' +
      (placeholder ? '<option value="">' + esc(placeholder) + "</option>" : "") +
      options.map(function (o) { return '<option value="' + esc(o.value) + '">' + esc(o.label) + "</option>"; }).join("") +
      "</select></div>"
    );
  }

  function field(label, name, inner) {
    return '<div class="jk-field"><label for="jk-' + name + '">' + esc(label) + "</label>" + inner + "</div>";
  }

  function submitButton(label) {
    return (
      '<button type="submit" class="jk-submit button-icon"><span class="button-icon-text-wrap">' +
      '<span class="button-text-wrap" style="display:block;overflow:hidden;position:relative">' +
      '<span class="button-icon-text one" style="display:block">' + esc(label) + "</span>" +
      '<span class="button-icon-text two" style="display:block">' + esc(label) + "</span></span></span>" +
      '<span class="button-icon-square"><img src="' + ARROW + '" alt="" class="button-icon-image"/>' +
      '<img src="' + ARROW + '" alt="" class="button-icon-hover-icon"/></span></button>'
    );
  }

  function timeOptions() {
    var out = [];
    for (var h = 0; h < 24; h++) {
      for (var m = 0; m < 60; m += 30) {
        var v = pad(h) + ":" + pad(m);
        out.push({ value: v, label: v });
      }
    }
    return out;
  }

  function goToBooking(params) {
    var url = new URL("booking/", ROOT);
    Object.keys(params).forEach(function (k) {
      if (params[k] != null && params[k] !== "") url.searchParams.set(k, params[k]);
    });
    location.href = window.JKCAR && window.JKCAR.pageUrl ? window.JKCAR.pageUrl(url.href) : url.href;
  }

  // Shared contact block: name, email, WhatsApp (flag + searchable code + number), optional notes
  function contactFieldsHtml(notesPlaceholder) {
    return (
      '<div class="jk-row jk-row-2">' +
      field(t("booking.fullName"), "name", '<div class="jk-input"><input type="text" name="name" id="jk-name" autocomplete="name" required maxlength="120" placeholder="Mohamed Salah"></div>') +
      field(t("booking.email"), "email", '<div class="jk-input"><input type="email" name="email" id="jk-email" autocomplete="email" required maxlength="120" placeholder="mohamed@gmail.com"></div>') +
      "</div>" +
      '<div class="jk-field jk-field-whatsapp">' +
        '<label for="jk-phone">' + esc(t("booking.whatsapp")) + "</label>" +
        '<div class="jk-whatsapp" data-role="prefix">' +
          '<div class="jk-input jk-input-prefix">' +
            '<span class="jk-prefix-flag" data-flag aria-hidden="true"></span>' +
            '<input id="jk-prefix-display" type="text" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="jk-prefix-list" aria-label="Country code" placeholder="+216" />' +
            '<input type="hidden" name="prefix" value="+216" />' +
          "</div>" +
          '<div class="jk-input jk-input-phone">' +
            '<input type="tel" name="phone" id="jk-phone" inputmode="numeric" autocomplete="tel-national" required maxlength="20" placeholder="50123456" />' +
          "</div>" +
          '<ul class="jk-suggest" id="jk-prefix-list" role="listbox" hidden></ul>' +
        "</div>" +
      "</div>" +
      field(t("booking.notes"), "notes", '<div class="jk-input jk-input-area"><textarea name="notes" id="jk-notes" rows="3" maxlength="500" placeholder="' + esc(notesPlaceholder || t("booking.notesPh")) + '"></textarea></div>')
    );
  }

  function validateContact(c, fail, form, prefix) {
    if (!c.name) return fail(t("booking.errName"), form.elements.name);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) return fail(t("booking.errEmail"), form.elements.email);
    if (!c.phonePrefix) return fail(t("booking.errPrefix"), form.querySelector("#jk-prefix-display"));
    if (c.phone.length < 6) return fail(t("booking.errPhone"), form.elements.phone);
    return true;
  }

  function readContact(form, prefix) {
    return {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.replace(/\D/g, ""),
      phonePrefix: prefix.get(),
      notes: form.elements.notes.value.trim()
    };
  }

  /* ---------- excursion ---------- */
  function mountExcursion(host) {
    var tour = {
      id: host.dataset.id,
      title: (function () {
        var key = "tour." + (host.dataset.id || "") + ".title";
        var translated = t(key);
        return translated && translated !== key ? translated : host.dataset.title;
      })(),
      price: Number(host.dataset.price),
      price3: Number(host.dataset.price3) || Number(host.dataset.price)
    };
    var persons = [];
    for (var i = 1; i <= 7; i++) {
      persons.push({
        value: String(i),
        label: (i === 1 ? t("booking.person", { n: i }) : t("booking.personsN", { n: i })) + (i <= 3 ? " (1-3)" : " (4-7)")
      });
    }

    host.innerHTML =
      '<form class="jk-search jk-tour-form" novalidate>' +
      '<h3 class="heading-h5 jk-form-title">' + esc(t("booking.planExcursion")) + "</h3>" +
      contactFieldsHtml(t("booking.notesPhExcursion")) +
      '<div class="jk-row jk-row-2">' +
      field(t("booking.date"), "date", '<div class="jk-input"><span class="jk-ico jk-ico-lead">' + ICONS.cal + '</span><input type="date" name="date" id="jk-date" min="' + ymd(new Date()) + '" required></div>') +
      field(t("booking.persons"), "persons", select("persons", ICONS.users, persons)) +
      "</div>" +
      field(t("booking.vehicleType"), "vehicle", select("vehicle", ICONS.car, VEHICLES.map(function (v) {
        return { value: v.id, label: vehLabel(v.id) + " (" + plus(v.extra) + ")" };
      }))) +
      '<p class="jk-vehicle-note" data-vehicle-note hidden>' + esc(t("booking.minivanAuto", { n: MINIVAN_FROM })) + "</p>" +
      '<div class="jk-total"><div><div class="jk-total-label">' + esc(t("money.totalPrice")) + '</div><div class="jk-total-note" data-note></div></div><div class="jk-total-value" data-total></div></div>' +
      '<p class="jk-error" role="alert" hidden></p>' +
      submitButton(t("booking.request")) +
      "</form>";

    var form = host.querySelector("form");
    var errorEl = form.querySelector(".jk-error");
    form.elements.persons.value = "2";
    var prefix = mountPrefixCombo(form.querySelector('[data-role="prefix"]'), "+216");

    var vehicleSel = form.elements.vehicle;
    var vehicleNote = form.querySelector("[data-vehicle-note]");
    var chosenBelow4 = "sedan"; // what the visitor picked while the group is small

    // 4+ persons: minivan is automatic and cannot be changed; below 4 the visitor chooses
    function syncVehicle() {
      var n = Number(form.elements.persons.value);
      if (n >= MINIVAN_FROM) {
        vehicleSel.value = "minivan";
        vehicleSel.disabled = true;
        vehicleNote.hidden = false;
      } else {
        if (vehicleSel.disabled) vehicleSel.value = chosenBelow4;
        vehicleSel.disabled = false;
        vehicleNote.hidden = true;
      }
    }
    vehicleSel.addEventListener("change", function () { chosenBelow4 = vehicleSel.value; });
    form.elements.persons.addEventListener("change", syncVehicle);
    form.elements.phone.addEventListener("input", function () {
      form.elements.phone.value = form.elements.phone.value.replace(/\D/g, "");
    });

    function quote() {
      var n = Number(form.elements.persons.value);
      var group = n <= 3 ? tour.price : tour.price3;
      var veh = VEHICLES.filter(function (v) { return v.id === vehicleSel.value; })[0];
      return { n: n, group: group, veh: veh, total: group + veh.extra };
    }

    function refresh() {
      var q = quote();
      form.querySelector("[data-total]").textContent = dt(q.total);
      form.querySelector("[data-note]").textContent =
        "Per group - " + (q.n <= 3 ? "1-3" : "4-7") + " persons: " + dt(q.group) +
        (q.veh.extra ? " + " + q.veh.label.toLowerCase() + " " + dt(q.veh.extra) : "");
    }
    function fail(msg, el) { errorEl.textContent = msg; errorEl.hidden = false; if (el) el.focus(); return false; }

    syncVehicle();
    form.addEventListener("input", function () { errorEl.hidden = true; refresh(); });
    form.addEventListener("change", refresh);
    refresh();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var c = readContact(form, prefix);
      if (!validateContact(c, fail, form, prefix)) return;
      var date = form.elements.date.value;
      if (!date) return fail(t("booking.errDate"), form.elements.date);
      if (date < ymd(new Date())) return fail(t("booking.errPast"), form.elements.date);
      var q = quote();
      goToBooking({
        type: "excursion",
        excursionId: tour.id,
        title: tour.title,
        image: host.dataset.image || "",
        date: date,
        persons: String(q.n),
        vehicle: q.veh.id,
        totalPrice: String(q.total),
        name: c.name,
        email: c.email,
        phonePrefix: c.phonePrefix,
        phone: c.phone,
        notes: c.notes
      });
    });
  }

  /* ---------- searchable country-code combobox ---------- */
  function mountPrefixCombo(root, initial) {
    var input = root.querySelector("input[type='text']");
    var flagEl = root.querySelector("[data-flag]");
    var list = root.querySelector(".jk-suggest");
    var hidden = root.querySelector('input[type="hidden"]');
    var items = COUNTRY_CODES.slice();
    var active = -1;
    var code = initial || "+216";

    function setCode(c) {
      code = c.code;
      hidden.value = c.code;
      input.value = c.code;
      if (flagEl) flagEl.innerHTML = flagImg(c.iso);
      list.hidden = true;
      input.setAttribute("aria-expanded", "false");
    }
    function render(filtered) {
      items = filtered;
      active = -1;
      list.innerHTML = filtered.length
        ? filtered.map(function (c, i) {
            return '<li class="jk-suggest-item" role="option" data-i="' + i + '">' +
              flagImg(c.iso, "jk-flag jk-flag-lg") +
              '<span class="jk-suggest-text"><b>' + esc(c.code) + "</b><small>" + esc(c.country) + "</small></span></li>";
          }).join("")
        : '<li class="jk-suggest-msg" role="presentation">No country found</li>';
      list.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }
    function filter(q) {
      q = String(q || "").toLowerCase().replace(/\s+/g, " ").trim();
      if (!q) return COUNTRY_CODES.slice();
      return COUNTRY_CODES.filter(function (c) {
        return (c.code + " " + c.country + " " + c.iso).toLowerCase().indexOf(q) !== -1;
      });
    }

    setCode(COUNTRY_CODES.filter(function (c) { return c.code === code; })[0] || COUNTRY_CODES[0]);

    input.addEventListener("focus", function () { render(filter("")); });
    input.addEventListener("input", function () {
      hidden.value = "";
      render(filter(input.value));
    });
    input.addEventListener("keydown", function (e) {
      var opts = list.querySelectorAll("[data-i]");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!opts.length) return;
        active = e.key === "ArrowDown" ? (active + 1) % opts.length : (active - 1 + opts.length) % opts.length;
        for (var i = 0; i < opts.length; i++) opts[i].classList.toggle("is-active", i === active);
      } else if (e.key === "Enter") {
        if (!list.hidden && active >= 0 && items[active]) {
          e.preventDefault();
          setCode(items[active]);
        }
      } else if (e.key === "Escape") {
        list.hidden = true;
      }
    });
    list.addEventListener("mousedown", function (e) { e.preventDefault(); });
    list.addEventListener("click", function (e) {
      var li = e.target.closest("[data-i]");
      if (li) setCode(items[+li.getAttribute("data-i")]);
    });
    document.addEventListener("mousedown", function (e) {
      if (!root.contains(e.target)) list.hidden = true;
    });

    return {
      get: function () { return hidden.value; },
      focus: function () { input.focus(); }
    };
  }

  /* ---------- airport transfer ---------- */
  function mountTransfer(host) {
    // only sedan / 7 seats are choosable; "2 Sedans" is assigned automatically
    var passengers = [];
    for (var i = 1; i <= 8; i++) {
      passengers.push({
        value: String(i),
        label: i === 1 ? t("booking.passenger", { n: i }) : t("booking.passengersN", { n: i })
      });
    }
    var choosable = TRANSFER_CARS.filter(function (c) { return c.id !== "two-sedans"; });

    host.innerHTML =
      '<form class="jk-search jk-tour-form" novalidate>' +
      '<h3 class="heading-h5 jk-form-title">' + esc(t("booking.bookTransfer")) + "</h3>" +
      contactFieldsHtml(t("booking.notesPhTransfer")) +
      '<div class="jk-row jk-row-2">' +
      field(t("booking.airport"), "airport", select("airport", ICONS.plane, AIRPORTS.map(function (a) {
        return { value: a.id, label: airportLabel(a.id) + " (" + dt(a.price) + ")" };
      }), t("booking.selectAirport"))) +
      field(t("booking.place"), "place", select("place", ICONS.pin, PLACES.map(function (p) {
        return { value: p, label: p };
      }).concat([{ value: "custom", label: t("booking.customPlace") }]))) +
      "</div>" +
      '<div class="jk-field" data-custom hidden><label for="jk-custom">' + esc(t("booking.customPlace")) + '</label><div class="jk-input"><span class="jk-ico jk-ico-lead">' + ICONS.pin + '</span><input type="text" name="custom" id="jk-custom" maxlength="120" placeholder="Hotel, address or area"></div></div>' +
      '<div class="jk-row jk-row-2">' +
      field(t("booking.date"), "date", '<div class="jk-input"><span class="jk-ico jk-ico-lead">' + ICONS.cal + '</span><input type="date" name="date" id="jk-date" min="' + ymd(new Date()) + '" required></div>') +
      field(t("booking.time"), "time", select("time", ICONS.clock, timeOptions())) +
      "</div>" +
      '<div class="jk-row jk-row-2">' +
      field(t("booking.passengers"), "passengers", select("passengers", ICONS.users, passengers)) +
      field(t("booking.vehicle"), "car", select("car", ICONS.car, choosable.map(function (c) {
        return { value: c.id, label: vehLabel(c.id) + (c.extra ? " (" + plus(c.extra) + ")" : " (" + plus(0) + ")") };
      }))) +
      "</div>" +
      '<p class="jk-vehicle-note" data-vehicle-note hidden></p>' +
      '<div class="jk-total"><div><div class="jk-total-label">' + esc(t("money.totalPrice")) + '</div><div class="jk-total-note" data-note>' + esc(t("money.includesFees")) + '</div></div><div class="jk-total-value" data-total>-</div></div>' +
      '<p class="jk-error" role="alert" hidden></p>' +
      submitButton(t("booking.request")) +
      "</form>";

    var form = host.querySelector("form");
    var errorEl = form.querySelector(".jk-error");
    var custom = form.querySelector("[data-custom]");
    var vehicleSel = form.elements.car;
    var vehicleNote = form.querySelector("[data-vehicle-note]");
    var chosenBelow4 = "sedan";
    form.elements.time.value = "12:00";
    form.elements.passengers.value = "1";

    var prefix = mountPrefixCombo(form.querySelector('[data-role="prefix"]'), "+216");

    // ensure the hidden "2 Sedans" option exists so we can select it when locked
    if (![].some.call(vehicleSel.options, function (o) { return o.value === "two-sedans"; })) {
      var opt = document.createElement("option");
      opt.value = "two-sedans";
      opt.textContent = t("booking.twoSedans") + " (2 ×)";
      vehicleSel.appendChild(opt);
    }

    function carById(id) {
      return TRANSFER_CARS.filter(function (x) { return x.id === id; })[0];
    }

    function syncVehicle() {
      var n = Number(form.elements.passengers.value);
      if (n >= TRANSFER_TWO_FROM) {
        vehicleSel.value = "two-sedans";
        vehicleSel.disabled = true;
        vehicleNote.hidden = false;
        vehicleNote.textContent = t("booking.twoSedansAuto", { n: TRANSFER_TWO_FROM });
      } else if (n >= TRANSFER_VAN_FROM) {
        vehicleSel.value = "minivan";
        vehicleSel.disabled = true;
        vehicleNote.hidden = false;
        vehicleNote.textContent = t("booking.vanAuto", { from: TRANSFER_VAN_FROM });
      } else {
        if (vehicleSel.disabled || vehicleSel.value === "two-sedans") vehicleSel.value = chosenBelow4;
        vehicleSel.disabled = false;
        vehicleNote.hidden = true;
      }
    }

    vehicleSel.addEventListener("change", function () {
      if (!vehicleSel.disabled && vehicleSel.value !== "two-sedans") chosenBelow4 = vehicleSel.value;
    });
    form.elements.passengers.addEventListener("change", syncVehicle);

    function quote() {
      var a = AIRPORTS.filter(function (x) { return x.id === form.elements.airport.value; })[0];
      var c = carById(vehicleSel.value) || carById("sedan");
      return {
        airport: a,
        car: c,
        total: a ? a.price * c.multiplier + c.extra : null
      };
    }
    function refresh() {
      syncVehicle();
      var q = quote();
      form.querySelector("[data-total]").textContent = q.total == null ? "-" : dt(q.total);
      var note = "Includes all fees and taxes";
      if (q.airport && q.car) {
        if (q.car.id === "two-sedans") note = "2 × " + dt(q.airport.price) + " (2 Sedans)";
        else if (q.car.extra) note = dt(q.airport.price) + " + " + q.car.label.toLowerCase() + " " + dt(q.car.extra);
        else note = "Sedan included · " + dt(q.airport.price);
      }
      form.querySelector("[data-note]").textContent = note;
      custom.hidden = form.elements.place.value !== "custom";
    }
    form.addEventListener("input", function () { errorEl.hidden = true; refresh(); });
    form.addEventListener("change", refresh);
    form.elements.phone.addEventListener("input", function () {
      form.elements.phone.value = form.elements.phone.value.replace(/\D/g, "");
    });
    refresh();

    function fail(msg, el) { errorEl.textContent = msg; errorEl.hidden = false; if (el) el.focus(); }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var c = readContact(form, prefix);
      if (!validateContact(c, fail, form, prefix)) return;

      var q = quote();
      if (!q.airport) return fail(t("booking.errAirport"), form.elements.airport);
      if (form.elements.place.value === "custom" && !form.elements.custom.value.trim()) return fail(t("booking.errPlace"), form.elements.custom);
      var date = form.elements.date.value;
      if (!date) return fail(t("booking.errDate"), form.elements.date);
      var when = new Date(date + "T" + form.elements.time.value);
      if (when.getTime() < Date.now()) return fail(t("booking.errPast"), form.elements.date);
      var place = form.elements.place.value === "custom" ? form.elements.custom.value.trim() : form.elements.place.value;
      goToBooking({
        type: "airport-transfer",
        airport: q.airport.id,
        place: place,
        date: date,
        time: form.elements.time.value,
        passengers: form.elements.passengers.value,
        vehicle: q.car.id,
        totalPrice: String(q.total),
        name: c.name,
        email: c.email,
        phonePrefix: c.phonePrefix,
        phone: c.phone,
        notes: c.notes
      });
    });
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-jkcar-excursion]"), mountExcursion);
    Array.prototype.forEach.call(document.querySelectorAll("[data-jkcar-transfer]"), mountTransfer);
  }
  function bootWhenReady() {
    if (window.JKCAR && window.JKCAR.whenReady) window.JKCAR.whenReady(boot);
    else boot();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootWhenReady);
  else bootWhenReady();
  document.addEventListener("jkcar:locale", boot);
})();
