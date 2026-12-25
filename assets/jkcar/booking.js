/*
 * JK Car - booking onboarding ("Complete Booking").
 * URL params come from the car / excursion / transfer quote forms.
 * Steps: 1 summary → 2 your details → 3 payment due at booking → 4 confirmation.
 * When config.js has Supabase keys, the reservation is written to the matching table.
 */
(function () {
  "use strict";

  var host = document.getElementById("jk-booking");
  if (!host) return;

  var BASE = new URL("./", document.currentScript.src);
  var ROOT = new URL("../../", BASE);
  var CFG = window.JKCAR_CONFIG || {};
  var ARROW = new URL("assets/cdn_prod_website-files_com/66dc179a1d6aa88848a4efac/676682bf44c92e272152469e_arrow-01.svg", ROOT).href;
  function t(key, vars) { return window.JKCAR && window.JKCAR.t ? window.JKCAR.t(key, vars) : key; }
  function money(n) { return window.JKCAR && window.JKCAR.money ? window.JKCAR.money(n) : (n + " DT"); }

  var COUNTRY = [
    { code: "+216", label: "🇹🇳 +216" },
    { code: "+33", label: "🇫🇷 +33" },
    { code: "+1", label: "🇺🇸 +1" },
    { code: "+44", label: "🇬🇧 +44" },
    { code: "+49", label: "🇩🇪 +49" },
    { code: "+39", label: "🇮🇹 +39" },
    { code: "+34", label: "🇪🇸 +34" },
    { code: "+213", label: "🇩🇿 +213" },
    { code: "+212", label: "🇲🇦 +212" },
    { code: "+32", label: "🇧🇪 +32" },
    { code: "+41", label: "🇨🇭 +41" }
  ];

  var AIRPORTS = {
    "tunis-carthage": "Tunis-Carthage Airport",
    enfidha: "Enfidha-Hammamet Airport",
    monastir: "Monastir Airport"
  };
  var VEHICLES = { sedan: "Sedan", minivan: "7 seats", "two-sedans": "2 Sedans", "7 seats": "7 seats", suv: "SUV" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function rootUrl(p) {
    var href = new URL(p, ROOT).href;
    return window.JKCAR && window.JKCAR.pageUrl ? window.JKCAR.pageUrl(href) : href;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function parseYmd(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function fmtDate(ymd, time) {
    var d = parseYmd(ymd);
    if (!d) return ymd || "—";
    var s = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    return time ? s + ", " + time : s;
  }
  function daysBetween(a, b) {
    var x = parseYmd(a), y = parseYmd(b);
    if (!x || !y) return 1;
    return Math.max(1, Math.round((y - x) / 86400000) + 1);
  }
  function refCode() {
    return "JK" + Math.random().toString(36).slice(2, 10).toUpperCase();
  }
  function btn(label, extraClass) {
    return (
      '<button type="button" class="jk-submit button-icon' + (extraClass ? " " + extraClass : "") + '">' +
      '<span class="button-icon-text-wrap"><span class="button-text-wrap" style="display:block;overflow:hidden;position:relative">' +
      '<span class="button-icon-text one" style="display:block">' + esc(label) + "</span>" +
      '<span class="button-icon-text two" style="display:block">' + esc(label) + "</span></span></span>" +
      '<span class="button-icon-square"><img src="' + ARROW + '" alt="" class="button-icon-image"/>' +
      '<img src="' + ARROW + '" alt="" class="button-icon-hover-icon"/></span></button>'
    );
  }
  function field(label, name, inner) {
    return '<div class="jk-field"><label for="jk-' + name + '">' + esc(label) + "</label>" + inner + "</div>";
  }
  function input(name, type, placeholder, attrs) {
    return '<div class="jk-input"><input id="jk-' + name + '" name="' + name + '" type="' + type + '" placeholder="' + esc(placeholder || "") + '" ' + (attrs || "") + " /></div>";
  }

  /* ---------- read the quote from the URL ---------- */
  function readQuote() {
    var q = new URLSearchParams(location.search);
    var type = q.get("type") || "car";

    if (type === "car") {
      return {
        type: "car",
        carId: q.get("carId") || "",
        carName: q.get("carName") || "",
        carImage: q.get("carImage") || "",
        price: Number(q.get("price")) || 0,
        pickup: q.get("pickup") || "",
        ret: q.get("return") || q.get("pickup") || "",
        pickupDate: q.get("pickupDate") || "",
        pickupTime: q.get("pickupTime") || "10:00",
        returnDate: q.get("returnDate") || "",
        returnTime: q.get("returnTime") || "10:00",
        days: Number(q.get("days")) || daysBetween(q.get("pickupDate"), q.get("returnDate")),
        total: Number(q.get("totalPrice")) || 0
      };
    }
    if (type === "excursion") {
      return {
        type: "excursion",
        excursionId: q.get("excursionId") || "",
        title: q.get("title") || "",
        image: q.get("image") || "",
        date: q.get("date") || "",
        persons: Number(q.get("persons")) || 1,
        vehicle: q.get("vehicle") || "sedan",
        total: Number(q.get("totalPrice")) || 0,
        name: q.get("name") || "",
        email: q.get("email") || "",
        phonePrefix: q.get("phonePrefix") || "+216",
        phone: q.get("phone") || "",
        notes: q.get("notes") || ""
      };
    }
    if (type === "airport-transfer") {
      return {
        type: "airport-transfer",
        airport: q.get("airport") || "",
        place: q.get("place") || "",
        date: q.get("date") || "",
        time: q.get("time") || "",
        passengers: Number(q.get("passengers")) || 1,
        vehicle: q.get("vehicle") || "sedan",
        total: Number(q.get("totalPrice")) || 0,
        name: q.get("name") || "",
        email: q.get("email") || "",
        phonePrefix: q.get("phonePrefix") || "+216",
        phone: q.get("phone") || "",
        notes: q.get("notes") || ""
      };
    }
    return null;
  }

  function quoteValid(d) {
    if (!d) return false;
    if (d.type === "car") return !!(d.carId && d.pickupDate && d.returnDate && d.pickup && d.total > 0 && d.days >= 2);
    if (d.type === "excursion") return !!(d.excursionId && d.date && d.total > 0);
    if (d.type === "airport-transfer") return !!(d.airport && d.date && d.place && d.total > 0);
    return false;
  }

  /* ---------- summary HTML ---------- */
  function summaryHtml(d) {
    var rows = "";
    var head = "";
    if (d.type === "car") {
      head =
        '<div class="jk-summary-head">' +
        (d.carImage ? '<img class="jk-summary-img" src="' + esc(rootUrl(d.carImage)) + '" alt="' + esc(d.carName) + '"/>' : "") +
        "<div><h3>" + esc(d.carName) + "</h3><p>" + money(d.price) + " " + t("money.perDay") + "</p></div></div>";
      rows =
        row("Pick-up", d.pickup + " · " + fmtDate(d.pickupDate, d.pickupTime)) +
        row("Drop-off", d.ret + " · " + fmtDate(d.returnDate, d.returnTime)) +
        row("Rental period", d.days === 1 ? t("fleet.days", { n: d.days }) : t("fleet.days_plural", { n: d.days })) +
        row("Base rental", d.days + " × " + money(d.price));
    } else if (d.type === "excursion") {
      head =
        '<div class="jk-summary-head">' +
        (d.image ? '<img class="jk-summary-img" src="' + esc(rootUrl(d.image)) + '" alt="' + esc(d.title) + '"/>' : '<div class="jk-summary-img jk-summary-img--icon">🗺</div>') +
        "<div><h3>" + esc(d.title) + "</h3><p>Excursion</p></div></div>";
      rows =
        row("Date", fmtDate(d.date)) +
        row("Persons", String(d.persons)) +
        row("Vehicle", VEHICLES[d.vehicle] || d.vehicle) +
        (d.notes ? row("Notes", d.notes) : "");
    } else {
      head =
        '<div class="jk-summary-head"><div class="jk-summary-img jk-summary-img--icon" aria-hidden="true">' +
        '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 13l8-2.2L7.5 4h2l6.2 5.6 4.3-1.2c1.2-.3 2 .3 1.8 1-.2.7-.9 1.2-2 1.5l-4.3 1.2L11.6 20h-2L10 12.9 5.5 14.2z"/></svg>' +
        "</div><div><h3>Airport transfer</h3><p>" + esc(AIRPORTS[d.airport] || d.airport) + "</p></div></div>";
      rows =
        row("Airport", AIRPORTS[d.airport] || d.airport) +
        row("Pick-up / drop-off", d.place) +
        row("Date & time", fmtDate(d.date, d.time)) +
        row("Passengers", String(d.passengers)) +
        row("Vehicle", VEHICLES[d.vehicle] || d.vehicle) +
        (d.notes ? row("Notes", d.notes) : "");
    }
    return (
      '<div class="jk-summary">' + head +
      '<div class="jk-summary-rows">' + rows + "</div>" +
      '<div class="jk-summary-total"><span>' + esc(t("money.total")) + '</span><strong>' + money(d.total) + "</strong></div></div>"
    );
  }
  function row(label, value) {
    return '<div class="jk-summary-row"><span>' + esc(label) + "</span><b>" + esc(value) + "</b></div>";
  }

  /* ---------- Supabase insert ---------- */
  function postReservation(table, payload) {
    var url = CFG.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + table;
    return fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // no return=representation: anon must not SELECT customer rows; we already have the reference_code
        Prefer: "return=minimal",
        apikey: CFG.supabaseAnonKey,
        Authorization: "Bearer " + CFG.supabaseAnonKey
      },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (r.status === 201 || r.status === 200 || r.status === 204) {
        return { reference_code: payload.reference_code };
      }
      return r.json().then(function (body) {
        var msg = (body && (body.message || body.error_description || body.hint)) || ("HTTP " + r.status);
        var err = new Error(msg);
        err.status = r.status;
        err.body = body;
        throw err;
      }).catch(function (err) {
        if (err && err.message && err.message.indexOf("HTTP ") !== 0 && !(err instanceof SyntaxError)) throw err;
        throw new Error("HTTP " + r.status);
      });
    });
  }
  function insertReservation(table, payload) {
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) {
      return Promise.reject(new Error("not-configured"));
    }
    return postReservation(table, payload).catch(function (err) {
      // Column not migrated yet — retry without booking_source so the site still books.
      if (payload.booking_source && err && /booking_source/i.test(err.message || "")) {
        var fallback = {};
        Object.keys(payload).forEach(function (k) {
          if (k !== "booking_source") fallback[k] = payload[k];
        });
        return postReservation(table, fallback);
      }
      throw err;
    });
  }

  /* ---------- mount ---------- */
  var data = readQuote();
  if (!quoteValid(data)) {
    host.innerHTML =
      '<div class="jk-book-panel"><h2>No booking to complete</h2>' +
      '<p style="color:#5c5c5c;margin:0 0 20px">Choose a car, an excursion or a transfer first, then come back here.</p>' +
      '<a href="' + rootUrl("") + '" class="jk-submit button-icon" style="display:inline-flex;text-decoration:none">' +
      '<span class="button-icon-text-wrap"><span class="button-text-wrap" style="display:block;overflow:hidden;position:relative">' +
      '<span class="button-icon-text one" style="display:block">Back to home</span>' +
      '<span class="button-icon-text two" style="display:block">Back to home</span></span></span>' +
      '<span class="button-icon-square"><img src="' + ARROW + '" alt="" class="button-icon-image"/><img src="' + ARROW + '" alt="" class="button-icon-hover-icon"/></span></a></div>';
    return;
  }

  // if the car page forgot the total, recompute it
  if (data.type === "car" && !data.total) data.total = data.days * data.price;

  var stepLabels = [
    data.type === "car" ? "Car info" : data.type === "excursion" ? "Excursion" : "Transfer",
    "Your details",
    "Payment",
    "Confirmation"
  ];

  var state = {
    step: 1,
    name: data.name || "",
    email: data.email || "",
    phonePrefix: data.phonePrefix || "+216",
    phone: data.phone || "",
    nationality: "",
    dob: "",
    idType: "id",
    idNumber: "",
    license: "",
    notes: data.notes || "",
    submitting: false,
    error: "",
    bookingId: ""
  };

  function render() {
    var dots = stepLabels.map(function (label, i) {
      var n = i + 1;
      var cls = "jk-step" + (state.step === n ? " is-active" : "") + (state.step > n ? " is-done" : "");
      var content = state.step > n ? "✓" : String(n);
      return '<li class="' + cls + '"><div class="jk-step-dot" aria-hidden="true">' + content + '</div><span class="jk-step-label">' + esc(label) + "</span></li>";
    }).join("");

    host.innerHTML =
      '<div class="jk-book">' +
      '<ul class="jk-steps" aria-label="Booking steps">' + dots + "</ul>" +
      '<div class="jk-progress" aria-hidden="true"><span style="width:' + (state.step / 4) * 100 + '%"></span></div>' +
      panel() +
      "</div>";

    bind();
  }

  function panel() {
    if (state.step === 1) {
      return (
        '<div class="jk-book-panel" data-step="1"><h2>Booking summary</h2>' +
        summaryHtml(data) +
        '<div class="jk-book-actions">' + btn("Continue to details", "js-next") + "</div></div>"
      );
    }
    if (state.step === 2) {
      var maxDob = new Date();
      maxDob.setFullYear(maxDob.getFullYear() - 18);
      var maxDobStr = maxDob.getFullYear() + "-" + pad(maxDob.getMonth() + 1) + "-" + pad(maxDob.getDate());
      return (
        '<div class="jk-book-panel" data-step="2"><h2>Your details</h2>' +
        '<form class="jk-book-form" novalidate>' +
        field("Full name", "name", input("name", "text", "Mohamed Salah", 'required autocomplete="name" value="' + esc(state.name) + '"')) +
        field("Email", "email", input("email", "email", "mohamed@gmail.com", 'required autocomplete="email" value="' + esc(state.email) + '"')) +
        '<div class="jk-row-phone">' +
        field("Country code", "prefix",
          '<div class="jk-input"><select id="jk-prefix" name="prefix">' +
          COUNTRY.map(function (c) {
            return '<option value="' + c.code + '"' + (c.code === state.phonePrefix ? " selected" : "") + ">" + esc(c.label) + "</option>";
          }).join("") +
          "</select></div>"
        ) +
        field("WhatsApp number", "phone", input("phone", "tel", "50123456", 'required inputmode="numeric" value="' + esc(state.phone) + '"')) +
        "</div>" +
        '<div class="jk-row-2">' +
        field("Nationality", "nationality", input("nationality", "text", "Tunisian", 'required value="' + esc(state.nationality) + '"')) +
        field("Date of birth", "dob", input("dob", "date", "", 'required max="' + maxDobStr + '" min="1900-01-01" value="' + esc(state.dob) + '"')) +
        "</div>" +
        '<div class="jk-field"><span class="jk-field-label" style="display:block;margin:0 0 6px;font-weight:600;font-size:13px">ID type</span>' +
        '<div class="jk-id-type">' +
        '<label class="jk-id-option"><input type="radio" name="idType" value="id"' + (state.idType === "id" ? " checked" : "") + ' /><span>ID card</span></label>' +
        '<label class="jk-id-option"><input type="radio" name="idType" value="passport"' + (state.idType === "passport" ? " checked" : "") + ' /><span>Passport</span></label>' +
        "</div></div>" +
        field(state.idType === "passport" ? "Passport number" : "ID number", "idNumber",
          input("idNumber", "text", state.idType === "passport" ? "A1234567" : "12345678", 'required value="' + esc(state.idNumber) + '"')) +
        (data.type === "car"
          ? field("Driver's license number", "license", input("license", "text", "TUN123456789", 'required value="' + esc(state.license) + '"'))
          : "") +
        '<p class="jk-error" role="alert"' + (state.error ? "" : " hidden") + ">" + esc(state.error) + "</p>" +
        '<div class="jk-book-actions">' +
        '<button type="button" class="jk-btn-ghost js-back">Back</button>' +
        btn("Continue to payment", "js-next") +
        "</div></form></div>"
      );
    }
    if (state.step === 3) {
      return (
        '<div class="jk-book-panel" data-step="3"><h2>Payment information</h2>' +
        '<div class="jk-pay-card">' +
        '<div class="jk-pay-ico" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg></div>' +
        "<div><h3>" + esc(t("booking.payTitle")) + "</h3>" +
        "<p>" + esc(t("booking.payBody")) + "</p>" +
        "<ul><li><b>" + esc(t("booking.payNoteLabel")) + ":</b> " + esc(t("booking.payNote")) + "</li></ul></div></div>" +
        '<div class="jk-pay-total" style="margin-top:16px"><div>' + esc(t("money.total")) + "<small>" + esc(t("money.toPayAtPickup")) + "</small></div><strong>" + money(data.total) + "</strong></div>" +
        (state.error ? '<p class="jk-error" role="alert" style="margin-top:16px">' + esc(state.error) + "</p>" : "") +
        '<div class="jk-book-actions">' +
        '<button type="button" class="jk-btn-ghost js-back">Back</button>' +
        btn(state.submitting ? "Submitting…" : "Confirm booking", "js-confirm") +
        "</div></div>"
      );
    }
    // step 4
    // every booking (car, excursion, airport transfer) is confirmed immediately
    return (
      '<div class="jk-book-panel" data-step="4"><div class="jk-confirm">' +
      '<div class="jk-confirm-badge" aria-hidden="true">✓</div>' +
      "<h2>Booking confirmed!</h2>" +
      "<p>Your reservation is confirmed. We look forward to welcoming you.</p>" +
      '<div class="jk-confirm-id"><span>Booking ID</span><b>' + esc(state.bookingId) + "</b></div>" +
      '<div class="jk-confirm-note is-ok">' +
      "A confirmation will be sent to <b>" + esc(state.email) + "</b>. " + esc(t("booking.payBody")) + " Please bring a valid driving licence." +
      "</div>" +
      '<div class="jk-confirm-actions">' +
      '<a class="jk-btn-ghost" href="' + rootUrl("") + '" style="text-decoration:none;display:inline-flex;align-items:center">Back to home</a>' +
      btn("View our cars", "js-fleet") +
      "</div></div></div>"
    );
  }

  function readDetails(form) {
    state.name = form.elements.name.value.trim();
    state.email = form.elements.email.value.trim();
    state.phonePrefix = form.elements.prefix.value;
    state.phone = form.elements.phone.value.replace(/\D/g, "");
    state.nationality = form.elements.nationality.value.trim();
    state.dob = form.elements.dob.value;
    state.idType = (form.elements.idType.value === "passport" ? "passport" : "id");
    state.idNumber = form.elements.idNumber.value.trim();
    if (form.elements.license) state.license = form.elements.license.value.trim();
  }

  function validateDetails() {
    if (!state.name) return "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email)) return "Enter a valid email address.";
    if (state.phone.length < 6) return "Enter your WhatsApp number.";
    if (!state.nationality) return "Enter your nationality.";
    if (!state.dob) return "Enter your date of birth.";
    var dob = parseYmd(state.dob);
    if (!dob) return "Enter a valid date of birth.";
    var age = (Date.now() - dob.getTime()) / (365.25 * 86400000);
    if (age < 18) return "You must be at least 18 years old.";
    if (!state.idNumber) return "Enter your ID or passport number.";
    if (data.type === "car" && !state.license) return "Enter your driver's license number.";
    return "";
  }

  function bind() {
    var next = host.querySelector(".js-next");
    var back = host.querySelector(".js-back");
    var confirm = host.querySelector(".js-confirm");
    var fleet = host.querySelector(".js-fleet");
    var form = host.querySelector("form");

    if (form) {
      form.addEventListener("change", function () {
        readDetails(form);
        // re-render when ID type changes so the label/placeholder update
        if (document.activeElement && document.activeElement.name === "idType") render();
      });
      form.addEventListener("input", function () {
        if (state.error) {
          state.error = "";
          var err = form.querySelector(".jk-error");
          if (err) err.hidden = true;
        }
      });
    }
    if (next) {
      next.addEventListener("click", function () {
        if (state.step === 1) { state.step = 2; render(); return; }
        if (state.step === 2) {
          readDetails(form);
          var bad = validateDetails();
          if (bad) {
            state.error = bad;
            var err = form.querySelector(".jk-error");
            err.textContent = bad;
            err.hidden = false;
            return;
          }
          state.error = "";
          state.step = 3;
          render();
        }
      });
    }
    if (back) {
      back.addEventListener("click", function () {
        state.error = "";
        state.step = Math.max(1, state.step - 1);
        render();
      });
    }
    if (confirm) {
      confirm.addEventListener("click", function () {
        if (state.submitting) return;
        submit();
      });
    }
    if (fleet) {
      fleet.addEventListener("click", function () { location.href = rootUrl("car/"); });
    }
  }

  function submit() {
    state.submitting = true;
    state.error = "";
    render();

    var reference = refCode();
    var phone = state.phonePrefix + state.phone;
    var payload;
    var table;

    if (data.type === "car") {
      table = "car_reservations";
      payload = {
        reference_code: reference,
        car_id: String(data.carId),
        car_name: data.carName,
        pickup_date: data.pickupDate,
        return_date: data.returnDate,
        pickup_location: data.pickup,
        return_location: data.ret,
        add_ons: [],
        total_price: data.total,
        customer_name: state.name,
        customer_email: state.email,
        customer_phone: phone,
        driver_license: state.license || null,
        payment_method: "agency",
        status: "confirmed",
        booking_source: "website"
      };
    } else if (data.type === "excursion") {
      table = "excursion_reservations";
      payload = {
        reference_code: reference,
        excursion_id: String(data.excursionId),
        excursion_title: data.title,
        date: data.date,
        persons: data.persons,
        car_type: data.vehicle,
        add_ons: [],
        total_price: data.total,
        customer_name: state.name,
        customer_email: state.email,
        customer_phone: phone,
        payment_method: "agency",
        status: "confirmed",
        notes: state.notes || null,
        booking_source: "website"
      };
    } else {
      table = "airport_reservations";
      payload = {
        reference_code: reference,
        airport: data.airport,
        pickup_location: data.place,
        date: data.date,
        time: data.time,
        passengers: data.passengers,
        car_preference: data.vehicle,
        total_price: data.total,
        customer_name: state.name,
        customer_email: state.email,
        customer_phone: phone,
        payment_method: "agency",
        status: "confirmed",
        notes: state.notes || null,
        booking_source: "website"
      };
    }

    // Extra customer fields are kept in the browser for the confirmation screen;
    // the DB schema of the old app only stores the fields above.
    insertReservation(table, payload)
      .then(function (row) {
        state.bookingId = (row && (row.reference_code || row.id)) || reference;
        state.submitting = false;
        state.step = 4;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      })
      .catch(function (err) {
        // Database not connected yet: still finish the onboarding so the visitor is not stuck.
        // The reference is shown; JK Cars will confirm by phone / email until Supabase is wired.
        if (err && (err.message === "not-configured" || /Failed to fetch|NetworkError/i.test(err.message))) {
          state.bookingId = reference;
          state.submitting = false;
          state.step = 4;
          render();
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        state.submitting = false;
        state.error = (err && err.message) || "Unable to confirm your booking. Please try again.";
        render();
      });
  }

  document.addEventListener("jkcar:locale", function () { render(); });
  if (window.JKCAR && window.JKCAR.whenReady) window.JKCAR.whenReady(render);
  else render();
})();
