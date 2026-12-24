/*
 * JK Car back office — UI (no login, no auth gate: anyone with the URL can use it).
 * Sections: dashboard calendar, reservations, airport transfers, excursions, contact inbox, car availability.
 * Labels come from the platform i18n layer (assets/jkcar/locales/*.json, keys "bo.*").
 */
(function () {
  "use strict";

  var D = window.BO_DATA;
  var SCRIPT = document.currentScript && document.currentScript.src;
  var JK = new URL("../jkcar/", SCRIPT);
  var ROOT = new URL("../../", SCRIPT);

  /* ---------- tiny helpers ---------- */
  function t(key, vars) { return window.JKCAR && window.JKCAR.t ? window.JKCAR.t(key, vars) : key; }
  function lang() { return (window.JKCAR && window.JKCAR.getLang && window.JKCAR.getLang()) || "fr"; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parseYmd(s) { var p = String(s).slice(0, 10).split("-"); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function fdate(s) {
    if (!s) return "—";
    return parseYmd(s).toLocaleDateString(lang(), { day: "2-digit", month: "short", year: "numeric" });
  }
  function fdt(iso) {
    if (!iso) return "";
    return new Date(iso).toLocaleString(lang(), { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  }
  function dt(n) { return Math.round(Number(n) || 0) + " DT"; }
  function fetchJson(url) { return fetch(url, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); }

  var ICON = {
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>',
    dash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15.5V12l1.7-4.2A2 2 0 0 1 7.6 6.5h8.8a2 2 0 0 1 1.9 1.3L20 12v3.5M4 15.5h16M4 15.5v2h3v-2M17 15.5v2h3v-2"/><circle cx="7.5" cy="12.5" r=".9" fill="currentColor"/><circle cx="16.5" cy="12.5" r=".9" fill="currentColor"/></svg>',
    plane: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 13l8-2.2L7.5 4h2l6.2 5.6 4.3-1.2c1.2-.3 2 .3 1.8 1-.2.7-.9 1.2-2 1.5l-4.3 1.2L11.6 20h-2L10 12.9 5.5 14.2z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.4"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4 7.5l8 6 8-6"/></svg>',
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="9" rx="2.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6.5h12M8 12h12M8 17.5h12"/><circle cx="4" cy="6.5" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="17.5" r="1" fill="currentColor"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14.5 7.5l3 3"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 14.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h0a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v0a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.4a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.8"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/></svg>'
  };

  var ROUTES = [
    { id: "dashboard", icon: ICON.dash },
    { id: "reservations", icon: ICON.car },
    { id: "transfers", icon: ICON.plane },
    { id: "excursions", icon: ICON.pin },
    { id: "inbox", icon: ICON.mail },
    { id: "cars", icon: ICON.key },
    { id: "settings", icon: ICON.gear }
  ];
  var KIND_OF_ROUTE = { reservations: "car", transfers: "airport", excursions: "excursion" };
  var ROUTE_OF_KIND = { car: "reservations", airport: "transfers", excursion: "excursions" };
  var RES_STATUSES = ["pending", "confirmed", "completed", "cancelled"];
  var CAR_STATUSES = ["available", "booked", "maintenance", "unavailable"];
  var AIRPORTS = ["tunis-carthage", "enfidha", "monastir"];
  var AIRPORT_PRICE = { "tunis-carthage": 150, enfidha: 110, monastir: 200 };

  /* ---------- rate settings (only reachable from Settings) ---------- */
  var SETTINGS_KEY = "jkcar_bo_settings";
  function loadSettings() {
    try {
      var s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null") || {};
      return { transfer: s.transfer || {}, excursion: s.excursion || {}, car: s.car || {} };
    } catch (e) { return { transfer: {}, excursion: {}, car: {} }; }
  }
  function saveSettings(s) { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch (e) {} }
  function airportRate(a) { var v = S.settings.transfer[a]; return v != null ? v : AIRPORT_PRICE[a]; }
  function carRate(c) { var v = S.settings.car[c.id]; return v != null ? v : c.price; }
  function tourRate(x, which) {
    var o = S.settings.excursion[x.id] || {};
    return o[which] != null ? o[which] : (which === "price3" ? (x.price3 || x.price) : x.price);
  }

  /* ---------- state ---------- */
  var S = {
    route: "dashboard",
    month: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    selDay: ymd(new Date()),
    pop: null,
    carId: null,
    carMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    nb: null,
    settings: { transfer: {}, excursion: {}, car: {} },
    filters: { car: true, airport: true, excursion: true },
    q: { car: "", airport: "", excursion: "" },
    st: { car: "", airport: "", excursion: "" },
    tab: "all",
    msgSel: null,
    fleet: [],
    tours: [],
    items: { car: [], airport: [], excursion: [] },
    contacts: [],
    carStatus: {},
    meta: { warnings: {} },
    notifs: [], notifKnown: {}, notifReady: false, notifOpen: false, moreOpen: false, msgOpen: false,
    loaded: false
  };

  /* ---------- labels & normalisation ---------- */
  function airportLabel(id) {
    var map = { "tunis-carthage": "transfers.tunis", enfidha: "transfers.enfidha", monastir: "transfers.monastir" };
    return map[id] ? t(map[id]) : (id || "—");
  }
  function vehLabel(id) {
    if (id === "sedan") return t("booking.sedan");
    if (id === "minivan") return t("booking.minivan");
    if (id === "two-sedans" || id === "twoSedans") return t("booking.twoSedans");
    return id || "—";
  }
  function tourById(id) { return S.tours.filter(function (x) { return String(x.id) === String(id); })[0]; }
  function tourTitle(r) {
    var tour = tourById(r.excursion_id);
    if (tour && tour.slug) {
      var key = "tour." + tour.slug + ".title";
      var tr = t(key);
      if (tr && tr !== key) return tr;
    }
    return r.excursion_title || (tour && tour.title) || "—";
  }
  function norm(kind, r) {
    var it = {
      kind: kind, id: r.id, ref: r.reference_code || String(r.id).slice(0, 8), status: r.status || "pending",
      name: r.customer_name || "", email: r.customer_email || "", phone: r.customer_phone || "",
      total: Number(r.total_price) || 0, created: r.created_at, raw: r
    };
    if (kind === "car") {
      it.start = r.pickup_date; it.end = r.return_date || r.pickup_date; it.title = r.car_name || "—";
    } else if (kind === "airport") {
      it.start = it.end = r.date; it.time = r.time; it.title = airportLabel(r.airport);
    } else {
      it.start = it.end = r.date; it.title = tourTitle(r);
    }
    return it;
  }

  /* ---------- data ---------- */
  /** the fleet lives in Supabase (table cars); an unreadable table must not hide the bookings */
  function loadFleet() {
    return window.JKCAR_FLEET.load({ all: true, fresh: true }).then(function (cars) { return { cars: cars }; })
      .catch(function (e) { return { cars: null, error: e.message }; });
  }
  function refresh(silent) {
    return Promise.all([D.loadAll(), loadFleet()]).then(function (res) {
      var d = res[0], fl = res[1];
      S.meta = { warnings: d.warnings || {} };
      if (fl.cars) S.fleet = fl.cars; else S.meta.warnings.cars = fl.error;
      S.items.car = d.car.map(function (r) { return norm("car", r); });
      S.items.airport = d.airport.map(function (r) { return norm("airport", r); });
      S.items.excursion = d.excursion.map(function (r) { return norm("excursion", r); });
      S.contacts = d.contacts.slice().sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
      S.carStatus = d.carStatus || {};
      S.loaded = true;
      notifIngest(d.notifications || []);
      if (!silent || !modalOpen()) render();
    });
  }

  /* ---------- calendar model ---------- */
  function buildEntries() {
    var map = {};
    function add(day, e) { (map[day] = map[day] || []).push(e); }
    ["car", "airport", "excursion"].forEach(function (kind) {
      if (!S.filters[kind]) return;
      S.items[kind].forEach(function (it) {
        if (it.status === "cancelled" || !it.start) return;
        if (kind === "car") {
          var s = parseYmd(it.start), e = parseYmd(it.end || it.start);
          if (e < s) e = s;
          var single = it.start === it.end;
          for (var d = new Date(s.getTime()), n = 0; d <= e && n < 62; d.setDate(d.getDate() + 1), n++) {
            var key = ymd(d);
            var phase = single ? "single" : key === it.start ? "start" : key === it.end ? "end" : "mid";
            add(key, { kind: kind, item: it, phase: phase });
          }
        } else {
          add(it.start, { kind: kind, item: it, phase: "single" });
        }
      });
    });
    Object.keys(map).forEach(function (k) {
      map[k].sort(function (a, b) {
        var ta = a.item.time || (a.phase === "mid" ? "99" : "00"), tb = b.item.time || (b.phase === "mid" ? "99" : "00");
        return String(ta).localeCompare(String(tb));
      });
    });
    return map;
  }
  function chipLabel(e) {
    var it = e.item;
    if (e.kind === "car") {
      var arrow = e.phase === "start" ? "↗ " : e.phase === "end" ? "↙ " : "";
      return arrow + it.title;
    }
    if (e.kind === "airport") return (it.time ? it.time + " · " : "") + it.title;
    return it.title;
  }
  function phaseText(e) {
    if (e.kind !== "car") return "";
    return e.phase === "start" ? t("bo.cal.pickup") : e.phase === "end" ? t("bo.cal.return") : e.phase === "mid" ? t("bo.cal.inRental") : t("bo.cal.pickup") + " / " + t("bo.cal.return");
  }

  /* ---------- views ---------- */
  function pill(status, group) {
    var label = group === "car" ? t("bo.carStatus." + status) : group === "msg" ? t("bo.inbox.s." + status) : t("bo.status." + status);
    return '<span class="bo-pill s-' + esc(status) + '">' + esc(label) + "</span>";
  }
  function kindTag(kind) { return '<span class="bo-kind k-' + kind + '">' + esc(t("bo.kind." + kind)) + "</span>"; }

  function pendingCount(kind) { return S.items[kind].filter(function (i) { return i.status === "pending"; }).length; }
  function unreadCount() { return S.contacts.filter(function (c) { return c.status === "new"; }).length; }

  /* On phones the sidebar becomes a floating tab bar: 4 main tabs + a "Plus" sheet for the rest. */
  var PRIMARY = ["dashboard", "reservations", "transfers", "excursions"];
  function navCounts() { return { reservations: pendingCount("car"), transfers: pendingCount("airport"), excursions: pendingCount("excursion"), inbox: unreadCount() }; }
  function renderNav() {
    var counts = navCounts();
    var moreActive = PRIMARY.indexOf(S.route) < 0;
    var moreN = counts.inbox;
    $("#bo-nav").innerHTML = ROUTES.map(function (r) {
      var n = counts[r.id], prim = PRIMARY.indexOf(r.id) >= 0;
      return '<a href="#/' + r.id + '" class="' + (S.route === r.id ? "is-active" : "") + (prim ? "" : " is-more") + '"' + (S.route === r.id ? ' aria-current="page"' : "") + ">" +
        r.icon + (prim ? '<span class="bo-nl-f">' + esc(t("bo.nav." + r.id)) + '</span><span class="bo-nl-s">' + esc(t("bo.tab." + r.id)) + "</span>" : "<span>" + esc(t("bo.nav." + r.id)) + "</span>") +
        (n ? '<span class="bo-badge">' + n + "</span>" : "") + "</a>";
    }).join("") +
      '<button type="button" class="bo-more-btn' + (moreActive ? " is-active" : "") + '" data-act="more" aria-haspopup="dialog" aria-expanded="' + (S.moreOpen ? "true" : "false") + '">' +
      ICON.more + "<span>" + esc(t("bo.tab.more")) + "</span>" + (moreN ? '<span class="bo-badge">' + moreN + "</span>" : "") + "</button>";
    $("#bo-site-link").textContent = t("bo.openSite");
    renderMore();
  }
  function renderMore() {
    var root = $("#bo-more");
    document.body.classList.toggle("has-sheet", !!S.moreOpen);
    if (!S.moreOpen) { root.hidden = true; root.innerHTML = ""; return; }
    var counts = navCounts();
    root.hidden = false;
    root.innerHTML = '<div class="bo-sheet-back" data-act="more-close"></div>' +
      '<div class="bo-sheet bo-glass" role="dialog" aria-modal="true" aria-label="' + esc(t("bo.tab.more")) + '"><span class="bo-grab" aria-hidden="true"></span>' +
      '<div class="bo-sheet-links">' + ROUTES.filter(function (r) { return PRIMARY.indexOf(r.id) < 0; }).map(function (r) {
        var n = counts[r.id];
        return '<a href="#/' + r.id + '" class="' + (S.route === r.id ? "is-active" : "") + '">' + r.icon + "<span>" + esc(t("bo.nav." + r.id)) + "</span>" + (n ? '<span class="bo-badge">' + n + "</span>" : "") + "</a>";
      }).join("") + "</div>" +
      '<a class="bo-sheet-site" href="../" target="_blank" rel="noopener">' + esc(t("bo.openSite")) + "</a></div>";
  }
  function moreToggle(open) {
    S.moreOpen = open === undefined ? !S.moreOpen : open;
    if (S.moreOpen) { notifToggle(false); closePop(); }
    renderNav();
  }

  function renderTop() {
    searchStatic();
    $("#bo-title").textContent = t("bo.nav." + S.route);
    $("#bo-sub").textContent = t("bo.sub." + S.route);
    document.title = t("bo.nav." + S.route) + " | " + t("bo.brand");
  }

  function renderBanner() {
    var html = "";
    var w = S.meta.warnings || {};
    var wk = Object.keys(w);
    if (wk.length) {
      html += '<div class="bo-banner bo-glass is-warn"><span><strong>' + esc(t("bo.banner.sbErrors")) + "</strong> " +
        esc(wk.map(function (k) { return k + ": " + w[k]; }).join(" · ")) + "</span></div>";
    }
    $("#bo-banner").innerHTML = html;
  }

  /* Dashboard */
  function dashboardHtml() {
    var map = buildEntries();
    var today = ymd(new Date());

    var y = S.month.getFullYear(), m = S.month.getMonth();
    var first = new Date(y, m, 1, 12);
    var offset = (first.getDay() + 6) % 7;
    var daysIn = new Date(y, m + 1, 0).getDate();
    var weeks = Math.ceil((offset + daysIn) / 7);
    var monday = new Date(2026, 0, 5, 12);
    var heads = "";
    for (var i = 0; i < 7; i++) {
      var wd = new Date(monday.getTime()); wd.setDate(monday.getDate() + i);
      heads += "<div>" + esc(wd.toLocaleDateString(lang(), { weekday: "short" })) + "</div>";
    }
    var cells = "";
    for (var c = 0; c < weeks * 7; c++) {
      var day = new Date(y, m, 1 - offset + c, 12);
      var key = ymd(day);
      var entries = map[key] || [];
      var chips = entries.slice(0, 3).map(function (e) {
        return '<button type="button" class="bo-chip k-' + e.kind + (e.phase === "mid" ? " is-mid" : "") + (e.item.status === "pending" ? " is-pending" : "") +
          '" data-act="detail" data-kind="' + e.kind + '" data-id="' + esc(e.item.id) + '" title="' + esc(chipLabel(e) + " — " + e.item.name) + '">' + esc(chipLabel(e)) + "</button>";
      }).join("");
      var more = entries.length > 3 ? '<div class="bo-more">' + esc(t("bo.cal.more", { n: entries.length - 3 })) + "</div>" : "";
      var dots = '<div class="bo-dots">' + entries.slice(0, 6).map(function (e) { return '<i class="k-' + e.kind + '"></i>'; }).join("") + "</div>";
      cells += '<div class="bo-cell' + (day.getMonth() !== m ? " is-out" : "") + (key === today ? " is-today" : "") + (key === S.selDay ? " is-sel" : "") + '" data-day="' + key + '">' +
        '<button type="button" class="bo-daynum" data-day="' + key + '" aria-label="' + esc(fdate(key)) + '">' + day.getDate() + "</button>" + chips + more + dots + "</div>";
    }
    var legend = ["car", "airport", "excursion"].map(function (k) {
      return '<button type="button" class="bo-toggle' + (S.filters[k] ? "" : " is-off") + '" data-act="toggle-kind" data-kind="' + k + '" aria-pressed="' + (S.filters[k] ? "true" : "false") + '">' +
        '<i class="bo-dot k-' + k + '" style="background:' + (k === "car" ? "#fdde35;box-shadow:0 0 0 1.5px #161618" : k === "airport" ? "#161618" : "#fff;box-shadow:0 0 0 1.5px #161618") + '"></i>' + esc(t("bo.kind." + k)) + "</button>";
    }).join("");

    var cal =
      '<div class="bo-card bo-glass"><div class="bo-card-head">' +
      '<div class="bo-cal-nav"><button type="button" class="bo-btn is-ghost bo-iconbtn" data-act="month" data-dir="-1" aria-label="' + esc(t("bo.cal.prev")) + '">' + ICON.left + "</button>" +
      '<div class="bo-title">' + esc(S.month.toLocaleDateString(lang(), { month: "long", year: "numeric" })) + "</div>" +
      '<button type="button" class="bo-btn is-ghost bo-iconbtn" data-act="month" data-dir="1" aria-label="' + esc(t("bo.cal.next")) + '">' + ICON.right + "</button>" +
      '<button type="button" class="bo-btn is-ghost is-sm" data-act="month" data-dir="0">' + esc(t("bo.cal.today")) + "</button></div>" +
      '<div class="bo-grow"><div class="bo-legend">' + legend + "</div></div></div>" +
      '<div class="bo-weekdays">' + heads + '</div><div class="bo-grid-cal">' + cells + "</div></div>";

    return '<div class="bo-dash">' + cal + "</div>";
  }

  /* Lists */
  function listFilter(kind) {
    var q = S.q[kind].trim().toLowerCase(), st = S.st[kind];
    return S.items[kind].filter(function (it) {
      if (st && it.status !== st) return false;
      if (!q) return true;
      return [it.ref, it.name, it.email, it.phone, it.title, it.raw.pickup_location, it.raw.return_location].join(" ").toLowerCase().indexOf(q) !== -1;
    }).sort(function (a, b) { return String(b.created).localeCompare(String(a.created)); });
  }
  function rowCells(kind, it) {
    var who = '<div class="bo-strong">' + esc(it.name) + '</div><div class="bo-meta">' + esc(it.email) + "<br>" + esc(it.phone) + "</div>";
    var ref = '<span class="bo-ref">' + esc(it.ref) + '</span><div class="bo-meta">' + esc(fdt(it.created)) + "</div>";
    var r = it.raw, mid;
    if (kind === "car") {
      mid = '<td><div class="bo-strong">' + esc(it.title) + '</div><div class="bo-meta">' + esc(r.pickup_location || "") + (r.return_location && r.return_location !== r.pickup_location ? " → " + esc(r.return_location) : "") + "</div></td>" +
        "<td>" + esc(fdate(it.start)) + '<div class="bo-meta">→ ' + esc(fdate(it.end)) + "</div></td>";
    } else if (kind === "airport") {
      mid = '<td><div class="bo-strong">' + esc(it.title) + '</div><div class="bo-meta">' + esc(r.pickup_location || "") + "</div></td>" +
        "<td>" + esc(fdate(it.start)) + '<div class="bo-meta">' + esc(it.time || "") + "</div></td>" +
        "<td>" + esc(r.passengers) + '<div class="bo-meta">' + esc(vehLabel(r.car_preference)) + "</div></td>";
    } else {
      mid = '<td><div class="bo-strong">' + esc(it.title) + "</div></td>" +
        "<td>" + esc(fdate(it.start)) + "</td>" +
        "<td>" + esc(r.persons) + '<div class="bo-meta">' + esc(vehLabel(r.car_type)) + "</div></td>";
    }
    return "<td>" + ref + "</td><td>" + who + "</td>" + mid +
      '<td class="bo-strong">' + esc(dt(it.total)) + "</td><td>" + pill(it.status) + "</td>" +
      '<td><button class="bo-btn is-ghost is-sm" type="button" data-act="open" data-kind="' + kind + '" data-id="' + esc(it.id) + '">' + esc(t("bo.act.view")) + "</button> " +
      (it.status !== "cancelled" ? '<button class="bo-btn is-danger is-sm" type="button" data-act="cancel" data-kind="' + kind + '" data-id="' + esc(it.id) + '">' + esc(t("bo.act.cancel")) + "</button>" : "") + "</td>";
  }
  function tableHead(kind) {
    var cols = kind === "car" ? ["ref", "customer", "car", "dates"] : kind === "airport" ? ["ref", "customer", "airport", "when", "pax"] : ["ref", "customer", "excursion", "date", "persons"];
    cols = cols.concat(["total", "status", ""]);
    return "<tr>" + cols.map(function (c) { return "<th>" + (c ? esc(t("bo.col." + c)) : "") + "</th>"; }).join("") + "</tr>";
  }
  function rowsHtml(kind) {
    var rows = listFilter(kind);
    var span = kind === "car" ? 8 : 9;
    return rows.length
      ? rows.map(function (it) {
        return '<tr class="is-click' + (it.status === "cancelled" ? " is-cancelled" : "") + '" data-act="preview" data-kind="' + kind + '" data-id="' + esc(it.id) + '" tabindex="0" title="' + esc(t("bo.preview.hint")) + '">' + rowCells(kind, it) + "</tr>";
      }).join("")
      : '<tr><td colspan="' + span + '" style="text-align:center;border-radius:10px"><div class="bo-empty">' + esc(t("bo.list.empty")) + "</div></td></tr>";
  }
  function listHtml(kind) {
    var help = kind === "airport"
      ? '<button type="button" class="bo-help" id="bo-rate-help" data-act="rate-help" aria-haspopup="dialog" aria-label="' + esc(t("bo.rateHelp.aria")) + '" title="' + esc(t("bo.rateHelp.aria")) + '">' + ICON.help + "</button>"
      : "";
    var opts = '<option value="">' + esc(t("bo.list.allStatuses")) + "</option>" +
      RES_STATUSES.map(function (s) { return '<option value="' + s + '"' + (S.st[kind] === s ? " selected" : "") + ">" + esc(t("bo.status." + s)) + "</option>"; }).join("");
    return '<div class="bo-card bo-glass"><div class="bo-toolbar">' +
      '<input class="bo-input" type="search" data-filter="q" data-kind="' + kind + '" placeholder="' + esc(t("bo.list.search")) + '" value="' + esc(S.q[kind]) + '" aria-label="' + esc(t("bo.list.search")) + '">' +
      '<select class="bo-input" data-filter="st" data-kind="' + kind + '" aria-label="' + esc(t("bo.col.status")) + '">' + opts + "</select>" +
      '<span class="bo-count" id="bo-count">' + esc(t("bo.list.count", { n: listFilter(kind).length })) + "</span>" + help + "</div>" +
      '<div class="bo-table-wrap"><table class="bo-table"><thead>' + tableHead(kind) + '</thead><tbody id="bo-rows">' + rowsHtml(kind) + "</tbody></table></div></div>";
  }

  /* Settings: rates */
  function rateInput(name, value, def) {
    var changed = Number(value) !== Number(def);
    return '<div class="bo-rate-input"><input class="bo-input" type="number" min="0" step="1" inputmode="numeric" name="' + esc(name) + '" value="' + esc(value) + '" data-default="' + esc(def) + '">' +
      '<span class="bo-rate-unit">DT</span>' + (changed ? '<span class="bo-rate-mod">' + esc(t("bo.settings.modified")) + "</span>" : "") + "</div>";
  }
  function settingsHtml() {
    var transfers = AIRPORTS.map(function (a) {
      return '<div class="bo-rate-row"><label>' + esc(airportLabel(a)) + "</label>" + rateInput("t:" + a, airportRate(a), AIRPORT_PRICE[a]) + "</div>";
    }).join("");
    var tours = S.tours.map(function (x) {
      var tt = t("tour." + x.slug + ".title");
      var title = tt !== "tour." + x.slug + ".title" ? tt : x.title;
      return '<div class="bo-rate-row"><label>' + esc(title) + '<small>' + esc(x.destination || "") + "</small></label>" +
        '<div class="bo-rate-pair"><div><span>' + esc(t("bo.settings.p13")) + "</span>" + rateInput("x:" + x.id + ":price", tourRate(x, "price"), x.price) + "</div>" +
        "<div><span>" + esc(t("bo.settings.p47")) + "</span>" + rateInput("x:" + x.id + ":price3", tourRate(x, "price3"), x.price3 || x.price) + "</div></div></div>";
    }).join("");
    var cars = S.fleet.map(function (c) {
      return '<div class="bo-rate-row"><label>' + esc(c.name) + "</label>" + rateInput("c:" + c.id, carRate(c), c.price) + "</div>";
    }).join("");
    function card(title, hint, body) {
      return '<section class="bo-card bo-glass"><div class="bo-card-head"><h2>' + esc(title) + '</h2><span class="bo-meta" style="color:var(--bo-muted);font-size:13px">' + esc(hint) + "</span></div>" +
        '<div class="bo-rate-list">' + body + "</div></section>";
    }
    return '<form data-form="settings" class="bo-settings" novalidate>' +
      card(t("bo.settings.transfers"), t("bo.settings.transfersHint"), transfers) +
      card(t("bo.settings.excursions"), t("bo.settings.excursionsHint"), tours) +
      card(t("bo.settings.reservations"), t("bo.settings.reservationsHint"), cars) +
      '<div class="bo-settings-foot bo-glass"><span class="bo-meta" style="color:var(--bo-muted);font-size:13px">' + esc(t("bo.settings.note")) + "</span>" +
      '<span class="bo-err" id="bo-settings-err" style="color:var(--bo-bad);font-size:13px"></span>' +
      '<button type="button" class="bo-btn is-ghost" data-act="settings-reset">' + esc(t("bo.settings.reset")) + "</button>" +
      '<button type="submit" class="bo-btn">' + esc(t("bo.settings.save")) + "</button></div></form>";
  }
  function saveSettingsForm(form) {
    var next = { transfer: {}, excursion: {}, car: {} }, bad = false;
    Array.prototype.forEach.call(form.querySelectorAll("input[name]"), function (inp) {
      var raw = String(inp.value).trim(), n = Number(raw), def = Number(inp.getAttribute("data-default"));
      inp.classList.remove("is-bad");
      if (raw === "" || !isFinite(n) || n < 0) { inp.classList.add("is-bad"); bad = true; return; }
      if (n === def) return;
      var p = inp.name.split(":");
      if (p[0] === "t") next.transfer[p[1]] = n;
      else if (p[0] === "c") next.car[p[1]] = n;
      else if (p[0] === "x") { (next.excursion[p[1]] = next.excursion[p[1]] || {})[p[2]] = n; }
    });
    var errEl = $("#bo-settings-err");
    if (bad) { if (errEl) errEl.textContent = t("bo.err.rate"); return; }
    S.settings = next; saveSettings(next);
    toast(t("bo.toast.saved")); render();
  }

  /* Day popover + rate help popover */
  function closePop() { S.pop = null; document.body.classList.remove("has-pop"); var p = $("#bo-pop"); if (p) p.remove(); }
  function popItemHtml(e) {
    var it = e.item;
    var when = e.kind === "airport" ? (it.time || "") : e.kind === "car" ? phaseText(e) : "";
    var title = chipLabel(e).replace(/^[↗↙] /, "").replace(/^\d{2}:\d{2} · /, "");
    return '<div class="bo-pop-item">' +
      '<button type="button" class="bo-pop-main" data-act="detail" data-kind="' + e.kind + '" data-id="' + esc(it.id) + '" aria-label="' + esc(t("bo.detail.title") + " — " + title) + '">' +
      '<span class="bo-pop-top">' + kindTag(e.kind) + (when ? '<span class="bo-pop-when">' + esc(when) + "</span>" : "") + pill(it.status) + "</span>" +
      '<span class="bo-pop-title">' + esc(title) + "</span>" +
      '<span class="bo-pop-sub">' + esc(it.name) + (it.total ? " · " + esc(dt(it.total)) : "") + "</span></button>" +
      '<button type="button" class="bo-btn is-ghost bo-iconbtn" data-act="open" data-kind="' + e.kind + '" data-id="' + esc(it.id) + '" aria-label="' + esc(t("bo.act.edit")) + '" title="' + esc(t("bo.act.edit")) + '">' + ICON.edit + "</button></div>";
  }
  function togglePreview(kind, id) {
    if (S.pop && S.pop.type === "row" && String(S.pop.id) === String(id)) { closePop(); return; }
    S.pop = { type: "row", kind: kind, id: id };
    renderPopover();
  }
  function renderPopover() {
    var old = $("#bo-pop");
    if (!S.pop) { if (old) old.remove(); return; }
    var popRoute = S.pop.type === "rates" ? "transfers" : S.pop.type === "row" ? ROUTE_OF_KIND[S.pop.kind] : "dashboard";
    if (S.route !== popRoute) { closePop(); return; }
    if (!S.loaded) return;
    var anchor, head, body;
    if (S.pop.type === "row") {
      var rit = S.items[S.pop.kind].filter(function (x) { return String(x.id) === String(S.pop.id); })[0];
      anchor = document.querySelector('#bo-rows tr[data-id="' + S.pop.id + '"]');
      if (!rit || !anchor) { closePop(); return; }
      var rr = rit.raw, lines = [];
      if (S.pop.kind === "car") {
        lines.push([t("bo.field.car"), rit.title]);
        lines.push([t("bo.col.dates"), fdate(rit.start) + " → " + fdate(rit.end)]);
        lines.push([t("bo.field.pickupPlace"), rr.pickup_location]);
      } else if (S.pop.kind === "airport") {
        lines.push([t("bo.field.airport"), rit.title]);
        lines.push([t("bo.col.when"), fdate(rit.start) + (rit.time ? " · " + rit.time : "")]);
        lines.push([t("bo.field.passengers"), rr.passengers + " · " + vehLabel(rr.car_preference)]);
      } else {
        lines.push([t("bo.field.excursion"), rit.title]);
        lines.push([t("bo.field.date"), fdate(rit.start)]);
        lines.push([t("bo.field.persons"), rr.persons + " · " + vehLabel(rr.car_type)]);
      }
      lines.push([t("bo.field.name"), rit.name]);
      lines.push([t("bo.field.phone"), rr.customer_phone]);
      lines.push([t("bo.field.total"), dt(rit.total)]);
      head = '<div class="bo-pop-headline">' + kindTag(S.pop.kind) + '<span class="bo-ref">' + esc(rit.ref) + "</span>" + pill(rit.status) + "</div>";
      body = '<dl class="bo-preview">' + lines.map(function (l) { return "<div><dt>" + esc(l[0]) + "</dt><dd>" + esc(l[1] || "—") + "</dd></div>"; }).join("") + "</dl>" +
        '<div class="bo-preview-actions"><button type="button" class="bo-btn" data-act="detail" data-kind="' + S.pop.kind + '" data-id="' + esc(rit.id) + '">' + esc(t("bo.pop.open")) + "</button>" +
        '<button type="button" class="bo-btn is-ghost bo-iconbtn" data-act="open" data-kind="' + S.pop.kind + '" data-id="' + esc(rit.id) + '" aria-label="' + esc(t("bo.act.edit")) + '" title="' + esc(t("bo.act.edit")) + '">' + ICON.edit + "</button></div>";
    } else if (S.pop.type === "day") {
      anchor = document.querySelector('.bo-cell[data-day="' + S.pop.key + '"]');
      var list = buildEntries()[S.pop.key] || [];
      head = '<h2>' + esc(parseYmd(S.pop.key).toLocaleDateString(lang(), { weekday: "long", day: "numeric", month: "long" })) + "</h2>" +
        (list.length ? '<span class="bo-meta">' + esc(t("bo.pop.count", { n: list.length })) + "</span>" : "");
      body = list.length ? '<div class="bo-pop-list">' + list.map(popItemHtml).join("") + "</div>" : '<div class="bo-empty">' + esc(t("bo.cal.empty")) + "</div>";
    } else {
      anchor = $("#bo-rate-help");
      head = "<h2>" + esc(t("bo.rateHelp.title")) + "</h2>";
      body = '<p class="bo-pop-text">' + esc(t("bo.rateHelp.body")) + "</p><ul class=\"bo-pop-rates\">" +
        AIRPORTS.map(function (a) { return "<li>" + esc(t("bo.rateHelp.item", { airport: airportLabel(a), price: dt(airportRate(a)) })) + "</li>"; }).join("") +
        '</ul><a class="bo-pop-link" href="#/settings">' + esc(t("bo.rateHelp.link")) + "</a>";
    }
    if (!anchor) { closePop(); return; }
    var p = old;
    if (!p) { p = document.createElement("div"); p.id = "bo-pop"; p.className = "bo-pop bo-glass"; p.setAttribute("role", "dialog"); document.body.appendChild(p); }
    document.body.classList.add("has-pop");
    p.innerHTML = '<span class="bo-grab" aria-hidden="true"></span><div class="bo-pop-head">' + head + '<button type="button" class="bo-btn is-ghost bo-iconbtn bo-x" data-act="pop-close" aria-label="' + esc(t("bo.pop.close")) + '">' + ICON.x + "</button></div>" + body;
    var r = anchor.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    var left, top;
    if (S.pop.type === "row") {
      left = Math.max(10, Math.min(r.left + 24, vw - w - 10));
      top = r.bottom + 6;
      if (top + h > vh - 10) top = Math.max(10, r.top - h - 6);
    } else {
      left = r.right + 10;
      if (left + w > vw - 10) left = r.left - w - 10;
      if (left < 10) left = Math.max(10, Math.min(vw - w - 10, r.left));
      top = Math.min(r.top, vh - h - 10);
    }
    p.style.left = left + "px"; p.style.top = Math.max(10, top) + "px";
    p.setAttribute("data-type", S.pop.type);
  }

  /* Read-only detail */
  function detailRow(labelKey, value, wide) {
    if (value == null || value === "") value = "—";
    return '<div class="bo-dl-row' + (wide ? " is-wide" : "") + '"><dt>' + esc(t("bo.field." + labelKey)) + "</dt><dd>" + value + "</dd></div>";
  }
  function addOnsText(a) {
    if (!a || !a.length) return "";
    return (Array.isArray(a) ? a : [a]).map(function (x) { return typeof x === "object" ? (x.name || x.label || x.id || JSON.stringify(x)) : x; }).join(", ");
  }
  function openDetail(kind, id) {
    var it = S.items[kind].filter(function (x) { return String(x.id) === String(id); })[0];
    if (!it) return;
    var r = it.raw, rows = "";
    rows += detailRow("ref", '<span class="bo-ref">' + esc(it.ref) + "</span>");
    rows += detailRow("status", pill(it.status));
    rows += detailRow("total", esc(dt(it.total)));
    rows += detailRow("payment", esc(r.payment_method === "agency" || !r.payment_method ? t("bo.pay.agency") : r.payment_method));
    rows += detailRow("name", esc(r.customer_name));
    rows += detailRow("phone", r.customer_phone ? '<a href="tel:' + esc(r.customer_phone) + '">' + esc(r.customer_phone) + "</a>" : "");
    rows += detailRow("email", r.customer_email ? '<a href="mailto:' + esc(r.customer_email) + '">' + esc(r.customer_email) + "</a>" : "", true);
    if (kind === "car") {
      rows += detailRow("car", esc(it.title));
      rows += detailRow("license", esc(r.driver_license));
      rows += detailRow("pickupDate", esc(fdate(r.pickup_date)));
      rows += detailRow("returnDate", esc(fdate(r.return_date || r.pickup_date)));
      rows += detailRow("pickupPlace", esc(r.pickup_location));
      rows += detailRow("returnPlace", esc(r.return_location || r.pickup_location));
      rows += detailRow("addons", esc(addOnsText(r.add_ons)), true);
    } else if (kind === "airport") {
      rows += detailRow("airport", esc(it.title));
      rows += detailRow("place", esc(r.pickup_location));
      rows += detailRow("date", esc(fdate(r.date)));
      rows += detailRow("time", esc(r.time));
      rows += detailRow("passengers", esc(r.passengers));
      rows += detailRow("vehicle", esc(vehLabel(r.car_preference)));
      rows += detailRow("notes", esc(r.notes), true);
    } else {
      rows += detailRow("excursion", esc(it.title), true);
      rows += detailRow("date", esc(fdate(r.date)));
      rows += detailRow("persons", esc(r.persons));
      rows += detailRow("vehicle", esc(vehLabel(r.car_type)));
      rows += detailRow("addons", esc(addOnsText(r.add_ons)), true);
      rows += detailRow("notes", esc(r.notes), true);
    }
    openModal(
      '<div class="bo-modal-head"><div>' + kindTag(kind) + ' <span class="bo-ref" style="margin-left:6px">' + esc(it.ref) + '</span><h2 style="margin-top:6px">' + esc(it.title) + '</h2>' +
      '<div class="bo-meta" style="color:var(--bo-muted);font-size:13px">' + esc(t("bo.modal.created", { d: fdt(it.created) })) + "</div></div>" +
      '<button type="button" class="bo-btn is-ghost bo-iconbtn bo-head-edit" data-act="open" data-kind="' + kind + '" data-id="' + esc(it.id) + '" aria-label="' + esc(t("bo.act.edit")) + '" title="' + esc(t("bo.act.edit")) + '">' + ICON.edit + "</button>" +
      '<button type="button" class="bo-btn is-ghost bo-iconbtn bo-x" data-act="close" aria-label="' + esc(t("bo.act.close")) + '">' + ICON.x + "</button></div>" +
      '<dl class="bo-dl">' + rows + "</dl>" +
      '<div class="bo-modal-foot"><button type="button" class="bo-btn is-ghost" data-act="close">' + esc(t("bo.act.close")) + "</button></div>"
    );
  }

  /* Inbox */
  function inboxHtml() {
    var tabs = ["all", "new", "read", "archived"];
    var list = S.contacts.filter(function (c) { return S.tab === "all" ? c.status !== "archived" : c.status === S.tab; });
    if (!S.msgSel || !S.contacts.some(function (c) { return c.id === S.msgSel; })) S.msgSel = list[0] ? list[0].id : null;
    var sel = S.contacts.filter(function (c) { return c.id === S.msgSel; })[0];

    var tabHtml = '<div class="bo-tabs">' + tabs.map(function (k) {
      var n = k === "all" ? S.contacts.filter(function (c) { return c.status !== "archived"; }).length : S.contacts.filter(function (c) { return c.status === k; }).length;
      return '<button type="button" class="bo-toggle' + (S.tab === k ? "" : " is-off") + '" data-act="tab" data-tab="' + k + '">' + esc(t("bo.inbox.tab." + k)) + " (" + n + ")</button>";
    }).join("") + "</div>";

    var listHtmlStr = list.length ? '<div class="bo-msg-list">' + list.map(function (c) {
      return '<button type="button" class="bo-msg' + (c.id === S.msgSel ? " is-sel" : "") + (c.status === "new" ? " is-unread" : "") + '" data-act="msg" data-id="' + esc(c.id) + '">' +
        '<div class="bo-m-top"><span class="bo-m-name">' + esc(c.name) + '</span><span class="bo-m-date">' + esc(fdt(c.created_at)) + "</span></div>" +
        '<div class="bo-m-prev">' + esc(c.message) + "</div></button>";
    }).join("") + "</div>" : '<div class="bo-empty">' + esc(t("bo.inbox.empty")) + "</div>";

    var detail;
    if (sel) {
      var tel = (sel.phone || "").replace(/[^\d+]/g, "");
      detail = '<div class="bo-detail"><div class="bo-card-head" style="margin-bottom:0"><h3>' + esc(sel.name) + "</h3>" + pill(sel.status, "msg") + "</div>" +
        '<div class="bo-d-meta"><div>' + esc(t("bo.inbox.received")) + ": " + esc(fdt(sel.created_at)) + "</div>" +
        '<div><a href="mailto:' + esc(sel.email) + '">' + esc(sel.email) + "</a></div>" +
        (tel ? '<div><a href="tel:' + esc(tel) + '">' + esc(sel.phone) + '</a> · <a href="https://wa.me/' + esc(tel.replace("+", "")) + '" target="_blank" rel="noopener">WhatsApp</a></div>' : "") + "</div>" +
        '<div class="bo-d-body">' + esc(sel.message) + "</div>" +
        '<div class="bo-actions">' +
        '<a class="bo-btn" href="mailto:' + esc(sel.email) + "?subject=" + encodeURIComponent("Re: JK Car") + '">' + esc(t("bo.act.reply")) + "</a>" +
        (sel.status === "read" || sel.status === "archived" ? '<button class="bo-btn is-ghost" type="button" data-act="msg-status" data-st="new" data-id="' + esc(sel.id) + '">' + esc(t("bo.act.markUnread")) + "</button>" : '<button class="bo-btn is-ghost" type="button" data-act="msg-status" data-st="read" data-id="' + esc(sel.id) + '">' + esc(t("bo.act.markRead")) + "</button>") +
        (sel.status !== "archived" ? '<button class="bo-btn is-ghost" type="button" data-act="msg-status" data-st="archived" data-id="' + esc(sel.id) + '">' + esc(t("bo.act.archive")) + "</button>" : "") +
        '<button class="bo-btn is-danger" type="button" data-act="msg-delete" data-id="' + esc(sel.id) + '">' + esc(t("bo.act.delete")) + "</button></div></div>";
    } else {
      detail = '<div class="bo-empty">' + esc(t("bo.inbox.select")) + "</div>";
    }
    var backBtn = '<button type="button" class="bo-btn is-ghost is-sm bo-msg-back" data-act="msg-back">' + ICON.left + esc(t("bo.inbox.back")) + "</button>";
    return '<div class="bo-inbox' + (S.msgOpen ? " has-sel" : "") + '"><div class="bo-card bo-glass">' + tabHtml + listHtmlStr + '</div><div class="bo-card bo-glass">' + backBtn + detail + "</div></div>";
  }

  /* Cars */
  function carEffective(f) {
    var st = S.carStatus[String(f.id)];
    var today = ymd(new Date());
    if (st && st.status && st.status !== "available" && !(st.until && st.until < today)) return { key: st.status, manual: true, row: st };
    var busy = S.items.car.some(function (it) {
      return it.status !== "cancelled" && it.status !== "completed" && String(it.raw.car_id) === String(f.id) && it.start <= today && it.end >= today;
    });
    return busy ? { key: "booked", manual: false, derived: true } : { key: "available" };
  }
  function carImg(f) { return f.image ? new URL(f.image, ROOT).href : ""; }
  function carById(id) { return S.fleet.filter(function (c) { return String(c.id) === String(id); })[0]; }

  function carsHtml() {
    if (S.carId) return carProfileHtml(S.carId);
    return '<div class="bo-cars">' + S.fleet.map(function (f) {
      var img = carImg(f);
      return '<a class="bo-car bo-glass" href="#/cars/' + encodeURIComponent(f.id) + '" aria-label="' + esc(t("bo.cars.open", { name: f.name })) + '">' +
        '<span class="bo-car-img">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : "") + "</span>" +
        '<span class="bo-car-name">' + esc(f.name) + "</span></a>";
    }).join("") + "</div>";
  }

  /* Car profile: per-car calendar */
  function carDayMap(f) {
    var map = {}, today = ymd(new Date());
    function add(day, e) { (map[day] = map[day] || []).push(e); }
    S.items.car.forEach(function (it) {
      if (String(it.raw.car_id) !== String(f.id) || it.status === "cancelled" || !it.start) return;
      var s = parseYmd(it.start), e = parseYmd(it.end || it.start);
      if (e < s) e = s;
      for (var d = new Date(s.getTime()), n = 0; d <= e && n < 120; d.setDate(d.getDate() + 1), n++) {
        var key = ymd(d);
        add(key, { type: "res", item: it, phase: it.start === it.end ? "single" : key === it.start ? "start" : key === it.end ? "end" : "mid" });
      }
    });
    var st = S.carStatus[String(f.id)];
    if (st && st.status && st.status !== "available" && st.until && st.until >= today) {
      for (var b = parseYmd(today), k = 0; ymd(b) <= st.until && k < 120; b.setDate(b.getDate() + 1), k++) add(ymd(b), { type: "block", status: st.status });
    }
    return map;
  }
  function carProfileHtml(id) {
    var f = carById(id);
    if (!f) return '<div class="bo-card bo-glass"><div class="bo-empty">' + esc(t("bo.cars.notFound")) + '</div><a class="bo-btn is-ghost" href="#/cars">' + esc(t("bo.cars.back")) + "</a></div>";
    var eff = carEffective(f), st = S.carStatus[String(f.id)] || {}, cur = st.status || "available";
    var map = carDayMap(f), today = ymd(new Date());
    var y = S.carMonth.getFullYear(), m = S.carMonth.getMonth();
    var offset = (new Date(y, m, 1, 12).getDay() + 6) % 7;
    var weeks = Math.ceil((offset + new Date(y, m + 1, 0).getDate()) / 7);
    var heads = "";
    for (var i = 0; i < 7; i++) { var wd = new Date(2026, 0, 5 + i, 12); heads += "<div>" + esc(wd.toLocaleDateString(lang(), { weekday: "short" })) + "</div>"; }
    var cells = "";
    for (var c = 0; c < weeks * 7; c++) {
      var day = new Date(y, m, 1 - offset + c, 12), key = ymd(day), es = map[key] || [];
      var res = es.filter(function (e) { return e.type === "res"; });
      var cls = "bo-cell";
      if (day.getMonth() !== m) cls += " is-out";
      if (key === today) cls += " is-today";
      if (res.some(function (e) { return e.item.status !== "pending"; })) cls += " is-booked";
      else if (res.length) cls += " is-pend";
      if (es.some(function (e) { return e.type === "block"; })) cls += " is-block";
      var chips = res.slice(0, 2).map(function (e) {
        var it = e.item, label = (e.phase === "start" ? "↗ " : e.phase === "end" ? "↙ " : "") + (it.name || it.ref);
        return '<button type="button" class="bo-chip k-car' + (e.phase === "mid" ? " is-mid" : "") + (it.status === "pending" ? " is-pending" : "") + '" data-act="detail" data-kind="car" data-id="' + esc(it.id) + '" title="' + esc(label + " — " + it.ref) + '">' + esc(label) + "</button>";
      }).join("");
      var more = res.length > 2 ? '<div class="bo-more">' + esc(t("bo.cal.more", { n: res.length - 2 })) + "</div>" : "";
      var blk = es.some(function (e) { return e.type === "block"; }) ? '<div class="bo-block-tag">' + esc(t("bo.cars.legendBlocked")) + "</div>" : "";
      cells += '<div class="' + cls + '"><span class="bo-daynum">' + day.getDate() + "</span>" + chips + more + blk + "</div>";
    }
    var specs = '<span>' + esc(f.seats) + " " + esc(t("fleet.seat")) + "</span><span>" + esc(f.transmission) + "</span><span>" + esc(f.luggage) + " " + esc(t("fleet.bags")) + "</span><span>" + esc(t("bo.cars.rate", { price: carRate(f) })) + "</span>";
    var img = carImg(f);
    var statusCard =
      '<section class="bo-card bo-glass"><div class="bo-card-head"><h2>' + esc(t("bo.cars.statusTitle")) + "</h2>" + pill(eff.key, "car") + "</div>" +
      (eff.derived ? '<div class="bo-car-next" style="margin-bottom:10px">' + esc(t("bo.cars.derived")) + "</div>" : "") +
      '<div class="bo-car-form">' +
      '<div class="bo-field"><label for="cs-' + esc(f.id) + '">' + esc(t("bo.cars.status")) + '</label><select class="bo-input" id="cs-' + esc(f.id) + '" data-car-status>' +
      CAR_STATUSES.map(function (s) { return '<option value="' + s + '"' + (cur === s ? " selected" : "") + ">" + esc(t("bo.carStatus." + s)) + "</option>"; }).join("") + "</select></div>" +
      '<div class="bo-field"><label for="cu-' + esc(f.id) + '">' + esc(t("bo.cars.until")) + '</label><input class="bo-input" type="date" id="cu-' + esc(f.id) + '" data-car-until value="' + esc(st.until || "") + '"></div>' +
      '<div class="bo-field"><label for="cn-' + esc(f.id) + '">' + esc(t("bo.cars.note")) + '</label><input class="bo-input" type="text" id="cn-' + esc(f.id) + '" data-car-note maxlength="160" value="' + esc(st.note || "") + '" placeholder="' + esc(t("bo.cars.notePh")) + '"></div>' +
      '<button type="button" class="bo-btn" data-act="car-save" data-car="' + esc(f.id) + '">' + esc(t("bo.act.save")) + "</button></div></section>";
    return '<div class="bo-profile" data-carid="' + esc(f.id) + '">' +
      '<div class="bo-card bo-glass bo-profile-head"><a class="bo-btn is-ghost bo-back" href="#/cars">' + ICON.left + "<span>" + esc(t("bo.cars.back")) + "</span></a>" +
      '<div class="bo-profile-id"><span class="bo-profile-img">' + (img ? '<img src="' + esc(img) + '" alt="' + esc(f.name) + '">' : "") + "</span>" +
      '<div><h2>' + esc(f.name) + '</h2><div class="bo-car-specs">' + specs + "</div></div></div>" +
      '<button type="button" class="bo-btn bo-profile-new" data-act="nb-open" data-car="' + esc(f.id) + '">+ ' + esc(t("bo.cars.newBooking")) + "</button></div>" +
      '<div class="bo-profile-grid"><section class="bo-card bo-glass"><div class="bo-card-head">' +
      '<div class="bo-cal-nav"><button type="button" class="bo-btn is-ghost bo-iconbtn" data-act="cmonth" data-dir="-1" aria-label="' + esc(t("bo.cal.prev")) + '">' + ICON.left + "</button>" +
      '<div class="bo-title">' + esc(S.carMonth.toLocaleDateString(lang(), { month: "long", year: "numeric" })) + "</div>" +
      '<button type="button" class="bo-btn is-ghost bo-iconbtn" data-act="cmonth" data-dir="1" aria-label="' + esc(t("bo.cal.next")) + '">' + ICON.right + "</button>" +
      '<button type="button" class="bo-btn is-ghost is-sm" data-act="cmonth" data-dir="0">' + esc(t("bo.cal.today")) + "</button></div>" +
      '<div class="bo-grow"><div class="bo-legend"><span class="bo-key is-pend">' + esc(t("bo.cars.legendPending")) + '</span><span class="bo-key is-booked">' + esc(t("bo.cars.legendConfirmed")) + '</span><span class="bo-key is-block">' + esc(t("bo.cars.legendBlocked")) + "</span></div></div></div>" +
      '<div class="bo-weekdays">' + heads + '</div><div class="bo-grid-cal">' + cells + "</div></section>" + statusCard + "</div></div>";
  }

  /* New booking onboarding (modal popover) */
  var LOCATIONS = ["Hammamet", "Sousse", "Monastir", "Tunis", "Enfidha Airport", "Monastir Airport", "Tunis-Carthage Airport"];
  function nbDays(d) {
    if (!d.pickup_date || !d.return_date) return 0;
    return Math.round((parseYmd(d.return_date) - parseYmd(d.pickup_date)) / 86400000) + 1;
  }
  function nbConflict(carId, from, to) {
    return S.items.car.filter(function (o) {
      return String(o.raw.car_id) === String(carId) && o.status !== "cancelled" && o.start <= to && o.end >= from;
    })[0];
  }
  function nbOpen(carId) {
    var today = ymd(new Date());
    var tomorrow = ymd(new Date(parseYmd(today).getTime() + 86400000));
    S.nb = { carId: carId, mode: null, step: 0, data: { pickup_date: today, return_date: tomorrow, pickup_location: "Hammamet", return_location: "Hammamet", status: "confirmed" } };
    nbRender();
  }
  function nbCollect() {
    var form = $("#nb-form");
    if (!form || !S.nb) return;
    Array.prototype.forEach.call(form.elements, function (el) { if (el.name) S.nb.data[el.name] = String(el.value).trim(); });
    if (S.nb.step === 3) {
      var auto = nbDays(S.nb.data) * carRate(carById(S.nb.carId));
      S.nb.data.totalManual = Number(S.nb.data.total_price) !== auto;
    }
  }
  function nbField(name, labelText, value, o) {
    o = o || {};
    var input;
    if (o.options) {
      input = '<select class="bo-input" id="nb-' + name + '" name="' + name + '">' + o.options.map(function (x) {
        return '<option value="' + esc(x.v) + '"' + (String(x.v) === String(value) ? " selected" : "") + ">" + esc(x.l) + "</option>";
      }).join("") + "</select>";
    } else {
      input = '<input class="bo-input" id="nb-' + name + '" name="' + name + '" type="' + (o.type || "text") + '" value="' + esc(value == null ? "" : value) + '"' +
        (o.list ? ' list="' + o.list + '"' : "") + (o.min != null ? ' min="' + o.min + '"' : "") + (o.step ? ' step="' + o.step + '"' : "") + (o.autocomplete ? ' autocomplete="' + o.autocomplete + '"' : "") + ">";
    }
    return '<div class="bo-field' + (o.wide ? " is-wide" : "") + '"><label for="nb-' + name + '">' + esc(labelText) + "</label>" + input + '<div class="bo-err" data-err="' + name + '"></div></div>';
  }
  function nbRender() {
    var nb = S.nb, f = carById(nb.carId), d = nb.data;
    if (!f) return;
    var img = carImg(f), body = "", foot = "", steps = "";
    var head = '<div class="bo-nb-car"><span class="bo-nb-img">' + (img ? '<img src="' + esc(img) + '" alt="">' : "") + '</span><div><div class="bo-nb-kicker">' + esc(t("bo.nb.title")) + "</div><h2>" + esc(f.name) + "</h2></div></div>" +
      '<button type="button" class="bo-btn is-ghost bo-iconbtn bo-x" data-act="close" aria-label="' + esc(t("bo.act.close")) + '">' + ICON.x + "</button>";
    if (nb.mode === "full") {
      steps = '<ol class="bo-steps">' + ["trip", "customer", "recap"].map(function (k, i) {
        return '<li class="' + (nb.step === i + 1 ? "is-on" : nb.step > i + 1 ? "is-done" : "") + '"><i>' + (i + 1) + "</i><span>" + esc(t("bo.nb.step." + k)) + "</span></li>";
      }).join("") + "</ol>";
    }
    if (nb.step === 0) {
      body = '<h3 class="bo-nb-q">' + esc(t("bo.nb.chooseTitle")) + '</h3><p class="bo-nb-hint">' + esc(t("bo.nb.chooseHint", { car: f.name })) + "</p>" +
        '<div class="bo-nb-modes">' +
        '<button type="button" class="bo-nb-mode" data-act="nb-mode" data-mode="full"><span class="bo-nb-ico">' + ICON.list + "</span><b>" + esc(t("bo.nb.full")) + "</b><span>" + esc(t("bo.nb.fullDesc")) + "</span></button>" +
        '<button type="button" class="bo-nb-mode" data-act="nb-mode" data-mode="quick"><span class="bo-nb-ico">' + ICON.key + "</span><b>" + esc(t("bo.nb.quick")) + "</b><span>" + esc(t("bo.nb.quickDesc")) + "</span></button></div>";
    } else if (nb.mode === "quick") {
      body = '<form id="nb-form" data-form="nb" novalidate><p class="bo-nb-hint">' + esc(t("bo.nb.quickHint")) + '</p><div class="bo-form-grid">' +
        nbField("pickup_date", t("bo.field.pickupDate"), d.pickup_date, { type: "date" }) +
        nbField("return_date", t("bo.field.returnDate"), d.return_date, { type: "date" }) +
        nbField("customer_name", t("bo.nb.nameOpt"), d.customer_name || "", { wide: true, autocomplete: "off" }) +
        nbField("customer_phone", t("bo.nb.phoneOpt"), d.customer_phone || "", { wide: true, type: "tel", autocomplete: "off" }) + "</div></form>";
      foot = '<button type="button" class="bo-btn is-ghost bo-left" data-act="nb-back">' + esc(t("bo.nb.changeMode")) + '</button><button type="button" class="bo-btn is-ghost" data-act="close">' + esc(t("bo.nb.cancel")) +
        '</button><button type="button" class="bo-btn" data-act="nb-submit">' + esc(t("bo.nb.quickConfirm")) + "</button>";
    } else if (nb.step === 1) {
      body = '<form id="nb-form" data-form="nb" novalidate><div class="bo-form-grid">' +
        nbField("pickup_date", t("bo.field.pickupDate"), d.pickup_date, { type: "date" }) +
        nbField("return_date", t("bo.field.returnDate"), d.return_date, { type: "date" }) +
        nbField("pickup_location", t("bo.field.pickupPlace"), d.pickup_location, { list: "nb-places" }) +
        nbField("return_location", t("bo.field.returnPlace"), d.return_location, { list: "nb-places" }) +
        '</div><datalist id="nb-places">' + LOCATIONS.map(function (p) { return '<option value="' + esc(p) + '">'; }).join("") + "</datalist></form>";
      foot = '<button type="button" class="bo-btn is-ghost bo-left" data-act="nb-back">' + esc(t("bo.nb.back")) + '</button><button type="button" class="bo-btn" data-act="nb-next">' + esc(t("bo.nb.next")) + "</button>";
    } else if (nb.step === 2) {
      body = '<form id="nb-form" data-form="nb" novalidate><div class="bo-form-grid">' +
        nbField("customer_name", t("bo.field.name"), d.customer_name || "", { autocomplete: "off" }) +
        nbField("customer_phone", t("bo.field.phone"), d.customer_phone || "", { type: "tel", autocomplete: "off" }) +
        nbField("customer_email", t("bo.field.email"), d.customer_email || "", { type: "email", wide: true, autocomplete: "off" }) +
        nbField("driver_license", t("bo.field.license"), d.driver_license || "", { wide: true, autocomplete: "off" }) + "</div></form>";
      foot = '<button type="button" class="bo-btn is-ghost bo-left" data-act="nb-back">' + esc(t("bo.nb.back")) + '</button><button type="button" class="bo-btn" data-act="nb-next">' + esc(t("bo.nb.next")) + "</button>";
    } else {
      var days = nbDays(d), rate = carRate(f), auto = days * rate;
      if (d.total_price == null || !d.totalManual) d.total_price = auto;
      var sum = [
        [t("bo.field.car"), f.name],
        [t("bo.field.pickupDate"), fdate(d.pickup_date) + " → " + fdate(d.return_date) + " (" + t("bo.nb.days", { n: days }) + ")"],
        [t("bo.field.pickupPlace"), d.pickup_location],
        [t("bo.field.returnPlace"), d.return_location],
        [t("bo.field.name"), d.customer_name],
        [t("bo.field.phone"), d.customer_phone],
        [t("bo.field.email"), d.customer_email]
      ].map(function (r) { return '<div class="bo-dl-row"><dt>' + esc(r[0]) + "</dt><dd>" + esc(r[1] || "—") + "</dd></div>"; }).join("");
      body = '<dl class="bo-dl">' + sum + '</dl><form id="nb-form" data-form="nb" novalidate><div class="bo-form-grid">' +
        nbField("total_price", t("bo.field.total"), d.total_price, { type: "number", min: 0, step: "1" }) +
        nbField("status", t("bo.field.status"), d.status, { options: ["confirmed", "pending"].map(function (s) { return { v: s, l: t("bo.status." + s) }; }) }) +
        '</div><div class="bo-nb-hint">' + esc(t("bo.nb.autoTotal", { days: days, rate: rate })) + "</div></form>";
      foot = '<button type="button" class="bo-btn is-ghost bo-left" data-act="nb-back">' + esc(t("bo.nb.back")) + '</button><button type="button" class="bo-btn" data-act="nb-submit">' + esc(t("bo.nb.confirm")) + "</button>";
    }
    openModal('<div class="bo-nb"><div class="bo-modal-head bo-nb-head">' + head + "</div>" + steps + body + (foot ? '<div class="bo-modal-foot">' + foot + "</div>" : "") + "</div>");
  }
  function nbValidate() {
    var nb = S.nb, d = nb.data, errs = {};
    var form = $("#nb-form");
    if (nb.mode === "quick" || nb.step === 1) {
      if (!d.pickup_date) errs.pickup_date = t("booking.errDate");
      if (!d.return_date) errs.return_date = t("booking.errDate");
      else if (d.pickup_date && d.return_date < d.pickup_date) errs.return_date = t("bo.err.range");
      if (nb.mode !== "quick") {
        if (!d.pickup_location) errs.pickup_location = t("booking.errPlace");
        if (!d.return_location) errs.return_location = t("booking.errPlace");
      }
      if (!errs.pickup_date && !errs.return_date) {
        var c = nbConflict(nb.carId, d.pickup_date, d.return_date);
        if (c) errs.return_date = t("bo.nb.conflict", { from: fdate(c.start), to: fdate(c.end), ref: c.ref });
      }
    } else if (nb.step === 2) {
      if (!d.customer_name) errs.customer_name = t("booking.errName");
      if (!/^\S+@\S+\.\S+$/.test(d.customer_email || "")) errs.customer_email = t("booking.errEmail");
      if (!d.customer_phone) errs.customer_phone = t("booking.errPhone");
    } else if (nb.step === 3) {
      var n = Number(d.total_price);
      if (d.total_price === "" || !isFinite(n) || n < 0) errs.total_price = t("bo.err.number");
    }
    if (form) form.querySelectorAll("[data-err]").forEach(function (n2) { n2.textContent = errs[n2.getAttribute("data-err")] || ""; });
    return Object.keys(errs).length === 0;
  }
  function nbSubmit() {
    var nb = S.nb, d = nb.data, f = carById(nb.carId), quick = nb.mode === "quick";
    var days = nbDays(d), total = quick ? days * carRate(f) : Number(d.total_price);
    var row = {
      reference_code: "JK" + Math.random().toString(36).slice(2, 10).toUpperCase(),
      car_id: String(f.id), car_name: f.name,
      pickup_date: d.pickup_date, return_date: d.return_date,
      pickup_location: quick ? "—" : d.pickup_location, return_location: quick ? "—" : d.return_location,
      add_ons: [], total_price: total,
      customer_name: d.customer_name || t("bo.nb.quickName"),
      customer_email: quick ? "" : d.customer_email,
      customer_phone: d.customer_phone || "",
      driver_license: quick ? null : (d.driver_license || null),
      payment_method: "agency",
      status: quick ? "confirmed" : d.status,
      booking_source: "backoffice"
    };
    var btn = document.querySelector('[data-act="nb-submit"]');
    if (btn) btn.disabled = true;
    D.createReservation("car", row).then(function () {
      S.nb = null; closeModal(); toast(t("bo.nb.created")); return refresh();
    }).catch(function (e) { if (btn) btn.disabled = false; toast(errText(e), true); });
  }

  /* ---------- smart search (header) ---------- */
  var SR = { items: [], idx: -1 };
  function fold(s) { return String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function hl(text, tokens) {
    text = String(text == null ? "" : text);
    var n = fold(text);
    if (n.length !== text.length || !tokens.length) return esc(text);
    var on = [], i, k;
    for (i = 0; i < text.length; i++) on.push(false);
    tokens.forEach(function (tok) {
      var p = 0;
      while ((p = n.indexOf(tok, p)) !== -1) { for (k = p; k < p + tok.length; k++) on[k] = true; p += tok.length; }
    });
    var out = "", open = false;
    for (i = 0; i < text.length; i++) {
      if (on[i] && !open) { out += "<mark>"; open = true; }
      if (!on[i] && open) { out += "</mark>"; open = false; }
      out += esc(text.charAt(i));
    }
    return out + (open ? "</mark>" : "");
  }
  function searchAll(q) {
    var tokens = fold(q).trim().split(/\s+/).filter(Boolean);
    function hit(parts) { var h = fold(parts.join(" ")); return tokens.every(function (tk) { return h.indexOf(tk) !== -1; }); }
    var groups = [];
    ["car", "airport", "excursion"].forEach(function (kind) {
      var rows = S.items[kind].filter(function (it) {
        var r = it.raw;
        return hit([it.ref, it.name, it.email, it.phone, it.title, r.pickup_location, r.return_location, r.notes, r.driver_license, r.car_name, r.excursion_title,
          it.start, it.end, fdate(it.start), fdate(it.end), it.time, t("bo.status." + it.status), vehLabel(r.car_preference || r.car_type)]);
      }).sort(function (a, b) { return String(b.created).localeCompare(String(a.created)); }).map(function (it) {
        return { type: kind, id: it.id, title: it.name || it.ref, sub: [it.title, fdate(it.start) + (it.end && it.end !== it.start ? " → " + fdate(it.end) : "") + (it.time ? " · " + it.time : ""), it.ref].join(" · "), pill: pill(it.status) };
      });
      if (rows.length) groups.push({ key: kind, rows: rows });
    });
    var msgs = S.contacts.filter(function (c) { return hit([c.name, c.email, c.phone, c.message, t("bo.inbox.s." + c.status)]); }).map(function (c) {
      var m = String(c.message || "").replace(/\s+/g, " ");
      return { type: "contact", id: c.id, title: c.name, sub: (m.length > 80 ? m.slice(0, 80) + "…" : m), pill: pill(c.status, "msg") };
    });
    if (msgs.length) groups.push({ key: "contact", rows: msgs });
    var cars = S.fleet.filter(function (f) {
      var eff = carEffective(f);
      return hit([f.name, f.transmission, f.fuel, f.slug, t("bo.carStatus." + eff.key), (S.carStatus[String(f.id)] || {}).note]);
    }).map(function (f) {
      var eff = carEffective(f);
      return { type: "fleet", id: f.id, title: f.name, sub: t("bo.cars.rate", { price: carRate(f) }), pill: pill(eff.key, "car") };
    });
    if (cars.length) groups.push({ key: "fleet", rows: cars });
    return { tokens: tokens, groups: groups };
  }
  function searchRender() {
    var input = $("#bo-search-input"), panel = $("#bo-search-results");
    var q = input.value.trim();
    SR.items = []; SR.idx = -1;
    if (!q) { panel.classList.remove("is-show"); panel.innerHTML = ""; input.setAttribute("aria-expanded", "false"); return; }
    var html;
    if (fold(q).replace(/\s+/g, "").length < 3) {
      html = '<div class="bo-sr-msg">' + esc(t("bo.search.min")) + "</div>";
    } else {
      var res = searchAll(q), total = 0;
      html = res.groups.map(function (g) {
        var shown = g.rows.slice(0, 5);
        total += g.rows.length;
        return '<div class="bo-sr-group"><div class="bo-sr-label">' + esc(t("bo.search.group." + g.key)) + ' <span>' + g.rows.length + "</span></div>" +
          shown.map(function (r) {
            var i = SR.items.push(r) - 1;
            return '<button type="button" class="bo-sr-item" role="option" id="bo-sr-' + i + '" data-sr="' + i + '"><span class="bo-sr-main"><span class="bo-sr-title">' + hl(r.title, res.tokens) + '</span><span class="bo-sr-sub">' + hl(r.sub, res.tokens) + "</span></span>" + r.pill + "</button>";
          }).join("") + (g.rows.length > 5 ? '<div class="bo-sr-more">' + esc(t("bo.search.more", { n: g.rows.length - 5 })) + "</div>" : "") + "</div>";
      }).join("");
      html = total ? html + '<div class="bo-sr-foot">' + esc(t("bo.search.keys")) + "</div>" : '<div class="bo-sr-msg">' + esc(t("bo.search.none", { q: q })) + "</div>";
      if (SR.items.length) searchActive(0);
    }
    panel.innerHTML = html;
    panel.classList.add("is-show");
    searchPlace();
    input.setAttribute("aria-expanded", "true");
    if (SR.items.length) searchActive(0);
  }
  /* keep the results panel inside the viewport (the header wraps on narrow screens) */
  function searchPlace() {
    var box = $("#bo-search"), panel = $("#bo-search-results");
    panel.style.left = "auto"; panel.style.right = "0";
    var r = box.getBoundingClientRect(), pw = panel.offsetWidth, vw = document.documentElement.clientWidth;
    var rightEdge = Math.max(r.left + 44, Math.min(r.right, vw - 12));
    var left = Math.max(12, Math.min(rightEdge - pw, vw - pw - 12));
    panel.style.right = "auto"; panel.style.left = (left - r.left) + "px";
  }
  window.addEventListener("resize", function () { if ($("#bo-search-results").classList.contains("is-show")) searchPlace(); });
  function searchActive(i) {
    if (!SR.items.length) return;
    SR.idx = (i + SR.items.length) % SR.items.length;
    var panel = $("#bo-search-results");
    Array.prototype.forEach.call(panel.querySelectorAll(".bo-sr-item"), function (el) { el.classList.toggle("is-active", Number(el.getAttribute("data-sr")) === SR.idx); });
    var cur = panel.querySelector('[data-sr="' + SR.idx + '"]');
    if (cur) { $("#bo-search-input").setAttribute("aria-activedescendant", cur.id); if (cur.scrollIntoView) cur.scrollIntoView({ block: "nearest" }); }
  }
  function searchIsOpen() { return $("#bo-search").classList.contains("is-open"); }
  function searchOpen() {
    var box = $("#bo-search"), input = $("#bo-search-input");
    box.classList.add("is-open");
    $("#bo-search-btn").setAttribute("aria-expanded", "true");
    input.tabIndex = 0;
    $("#bo-search-x").tabIndex = 0;
    setTimeout(function () { input.focus(); }, 140);
  }
  function searchClose() {
    var box = $("#bo-search"), input = $("#bo-search-input");
    box.classList.remove("is-open");
    $("#bo-search-btn").setAttribute("aria-expanded", "false");
    input.tabIndex = -1; $("#bo-search-x").tabIndex = -1;
    input.value = ""; input.blur();
    SR.items = []; SR.idx = -1;
    $("#bo-search-results").classList.remove("is-show");
  }
  function searchPick(i) {
    var r = SR.items[i];
    if (!r) return;
    searchClose();
    if (r.type === "car" || r.type === "airport" || r.type === "excursion") { openDetail(r.type, r.id); return; }
    if (r.type === "fleet") { location.hash = "#/cars/" + encodeURIComponent(r.id); return; }
    var c = S.contacts.filter(function (x) { return x.id === r.id; })[0];
    S.tab = c && c.status === "archived" ? "archived" : "all";
    if (S.route === "inbox") selectMessage(r.id);
    else { S.msgSel = r.id; location.hash = "#/inbox"; setTimeout(function () { selectMessage(r.id); }, 60); }
  }
  function searchStatic() {
    var input = $("#bo-search-input");
    input.placeholder = t("bo.search.placeholder");
    input.setAttribute("aria-label", t("bo.search.open"));
    $("#bo-search-btn").setAttribute("aria-label", t("bo.search.open"));
    $("#bo-search-btn").title = t("bo.search.open");
    $("#bo-search-x").setAttribute("aria-label", t("bo.search.close"));
    $("#bo-search-x").title = t("bo.search.close");
    $("#bo-search-results").hidden = false;
  }
  document.addEventListener("click", function (e) {
    var box = $("#bo-search");
    if (!box) return;
    if (!box.contains(e.target)) { if (searchIsOpen()) searchClose(); return; }
    if (e.target.closest("#bo-search-btn")) {
      if (searchIsOpen() && !$("#bo-search-input").value) searchClose();
      else if (searchIsOpen()) $("#bo-search-input").focus();
      else searchOpen();
      return;
    }
    if (e.target.closest("#bo-search-x")) {
      var inp = $("#bo-search-input");
      if (inp.value) { inp.value = ""; searchRender(); inp.focus(); } else searchClose();
      return;
    }
    var it = e.target.closest("[data-sr]");
    if (it) searchPick(Number(it.getAttribute("data-sr")));
  });
  document.addEventListener("input", function (e) { if (e.target && e.target.id === "bo-search-input") searchRender(); });
  document.addEventListener("keydown", function (e) {
    if (!e.target || e.target.id !== "bo-search-input") return;
    if (e.key === "ArrowDown") { e.preventDefault(); searchActive(SR.idx + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); searchActive(SR.idx - 1); }
    else if (e.key === "Enter") { e.preventDefault(); if (SR.idx >= 0) searchPick(SR.idx); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); searchClose(); }
  }, true);
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(tag) && !modalOpen())) {
      e.preventDefault(); if (!searchIsOpen()) searchOpen(); else $("#bo-search-input").focus();
    }
  });

  /* ---------- notifications (bell) ---------- */
  var NOTIF_ICON = { car: "car", airport: "plane", excursion: "pin" };
  function notifAgo(iso) {
    var s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
    if (isNaN(s) || s < 45) return t("bo.notif.now");
    var rtf = window.Intl && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat("fr", { numeric: "auto" }) : null;
    var v, u;
    if (s < 3600) { v = Math.round(s / 60); u = "minute"; }
    else if (s < 86400) { v = Math.round(s / 3600); u = "hour"; }
    else { v = Math.round(s / 86400); u = "day"; }
    return rtf ? rtf.format(-v, u) : v + " " + u;
  }
  /** Receives the unseen notifications from the data layer; announces the ones that arrived since the last poll. */
  function notifIngest(list) {
    S.notifs = list.filter(function (n) { return !n.seen_at; }).sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
    var fresh = [];
    S.notifs.forEach(function (n) {
      if (S.notifReady && !S.notifKnown[n.id]) fresh.push(n);
      S.notifKnown[n.id] = true;
    });
    S.notifReady = true;
    renderBell();
    if (fresh.length) {
      fresh.slice(0, 3).forEach(function (n) { toast(t("bo.notif.toast", { title: t("bo.notif.kind." + n.kind), summary: n.summary })); });
      var b = $("#bo-bell-btn");
      b.classList.remove("is-ring"); void b.offsetWidth; b.classList.add("is-ring");
    }
  }
  function renderBell() {
    var n = S.notifs.length, badge = $("#bo-bell-badge"), btn = $("#bo-bell-btn");
    badge.hidden = !n;
    badge.textContent = n > 99 ? "99+" : String(n);
    btn.setAttribute("aria-label", n ? t("bo.notif.aria", { n: n }) : t("bo.notif.title"));
    btn.title = t("bo.notif.title");
    btn.setAttribute("aria-expanded", S.notifOpen ? "true" : "false");
    var panel = $("#bo-notif");
    panel.setAttribute("aria-label", t("bo.notif.title"));
    if (!S.notifOpen) { panel.classList.remove("is-show"); return; }
    var warn = S.meta && S.meta.warnings && S.meta.warnings.notifications;
    var html = '<div class="bo-notif-head"><h2>' + esc(t("bo.notif.title")) + (n ? ' <span class="bo-notif-count">' + n + "</span>" : "") + "</h2>" +
      (n > 1 ? '<button type="button" class="bo-link" data-act="notif-all">' + esc(t("bo.notif.markAll")) + "</button>" : "") + "</div>";
    if (warn) html += '<div class="bo-notif-warn">' + esc(t("bo.notif.unavailable")) + "<small>" + esc(t("bo.notif.setup")) + "</small></div>";
    if (!n) html += '<div class="bo-notif-empty">' + (ICON.bell || "") + "<p>" + esc(t("bo.notif.empty")) + "</p></div>";
    else html += '<ul class="bo-notif-list">' + S.notifs.map(function (x) {
      return '<li class="bo-notif-item"><button type="button" class="bo-notif-main" data-act="notif-open" data-nid="' + esc(x.id) + '">' +
        '<span class="bo-notif-ico k-' + esc(x.kind) + '">' + (ICON[NOTIF_ICON[x.kind]] || "") + "</span>" +
        '<span class="bo-notif-text"><b>' + esc(t("bo.notif.kind." + x.kind)) + "</b><span>" + esc(x.summary) + "</span>" +
        "<small>" + esc((x.reference_code ? x.reference_code + " · " : "") + notifAgo(x.created_at)) + "</small></span></button>" +
        '<button type="button" class="bo-notif-x" data-act="notif-seen" data-nid="' + esc(x.id) + '" aria-label="' + esc(t("bo.notif.dismiss")) + '" title="' + esc(t("bo.notif.dismiss")) + '">' + ICON.x + "</button></li>";
    }).join("") + "</ul>";
    html += '<div class="bo-notif-foot">' + esc(t("bo.notif.footDb")) + "</div>";
    panel.innerHTML = html;
    panel.classList.add("is-show");
    notifPlace();
  }
  function notifPlace() {
    var box = $("#bo-bell"), panel = $("#bo-notif");
    panel.style.left = "auto"; panel.style.right = "0";
    var r = box.getBoundingClientRect(), pw = panel.offsetWidth, vw = document.documentElement.clientWidth;
    var left = Math.max(12, Math.min(r.right - pw, vw - pw - 12));
    panel.style.right = "auto"; panel.style.left = (left - r.left) + "px";
  }
  function notifToggle(open) {
    S.notifOpen = open === undefined ? !S.notifOpen : open;
    $("#bo-bell-btn").setAttribute("aria-expanded", S.notifOpen ? "true" : "false");
    if (S.notifOpen) { if (searchIsOpen()) searchClose(); closePop(); }
    renderBell();
  }
  /** Marks notifications as seen: instantly in the UI, persisted in the database; rolled back if the write fails. */
  function notifSeen(ids) {
    ids = ids.filter(Boolean);
    if (!ids.length) return Promise.resolve();
    S.notifs = S.notifs.filter(function (n) { return ids.indexOf(n.id) === -1; });
    renderBell();
    return D.markNotificationsSeen(ids).catch(function (er) {
      toast(errText(er), true);
      ids.forEach(function (i) { delete S.notifKnown[i]; });
      S.notifReady = false;
      return refresh(true);
    });
  }
  function notifOpenItem(id) {
    var n = S.notifs.filter(function (x) { return x.id === id; })[0];
    if (!n) return;
    notifSeen([id]);
    notifToggle(false);
    var it = S.items[n.kind].filter(function (x) { return String(x.id) === String(n.reservation_id); })[0];
    if (it) openDetail(n.kind, it.id); else location.hash = "#/" + ROUTE_OF_KIND[n.kind];
  }
  document.addEventListener("click", function (e) {
    var box = $("#bo-bell");
    if (!box) return;
    if (e.target.closest("#bo-bell-btn")) { notifToggle(); return; }
    if (S.notifOpen && !box.contains(e.target)) notifToggle(false);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && S.notifOpen) { notifToggle(false); $("#bo-bell-btn").focus(); } });
  window.addEventListener("resize", function () { if (S.notifOpen) notifPlace(); });
  document.addEventListener("click", function (e) { if (e.target.closest("#bo-search-btn") && S.notifOpen) notifToggle(false); });

  /* ---------- render ---------- */
  function render() {
    document.body.classList.toggle("is-dash", S.route === "dashboard");
    renderNav();
    renderTop();
    renderBanner();
    renderBell();
    var view = $("#bo-view");
    if (!S.loaded) { view.innerHTML = '<div class="bo-skel bo-glass">…</div>'; return; }
    var html = "";
    if (S.route === "dashboard") html = dashboardHtml();
    else if (KIND_OF_ROUTE[S.route]) html = listHtml(KIND_OF_ROUTE[S.route]);
    else if (S.route === "inbox") html = inboxHtml();
    else if (S.route === "cars") html = carsHtml();
    else if (S.route === "settings") html = settingsHtml();
    view.innerHTML = html;
    renderPopover();
  }

  /* ---------- modal & toast ---------- */
  function modalOpen() { return $("#bo-modal-root").classList.contains("is-open"); }
  function openModal(html, small) {
    var root = $("#bo-modal-root");
    root.innerHTML = '<div class="bo-modal bo-glass' + (small ? " is-sm" : "") + '" role="dialog" aria-modal="true"><span class="bo-grab" aria-hidden="true"></span>' + html + "</div>";
    root.classList.add("is-open");
    root.setAttribute("aria-hidden", "false");
    var f = root.querySelector("input,select,textarea,button.bo-btn");
    if (f && !(window.matchMedia && matchMedia("(pointer: coarse)").matches)) setTimeout(function () { f.focus(); }, 30);
  }
  function closeModal() {
    var root = $("#bo-modal-root");
    S.nb = null;
    root.classList.remove("is-open");
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = "";
  }
  function toast(msg, isErr) {
    var el = document.createElement("div");
    el.className = "bo-toast" + (isErr ? " is-err" : "");
    el.textContent = msg;
    $("#bo-toasts").appendChild(el);
    setTimeout(function () { el.remove(); }, 4200);
  }
  function errText(e) {
    var m = e && e.message;
    if (m === "no-permission") return t("bo.toast.noPermission");
    return t("bo.toast.error") + (m ? " (" + m + ")" : "");
  }

  /* ---------- reservation modal ---------- */
  function fld(name, labelKey, value, o) {
    o = o || {};
    var id = "f-" + name, input;
    if (o.options) {
      input = '<select class="bo-input" id="' + id + '" name="' + name + '">' + o.options.map(function (x) {
        return '<option value="' + esc(x.v) + '"' + (String(x.v) === String(value) ? " selected" : "") + ">" + esc(x.l) + "</option>";
      }).join("") + "</select>";
    } else if (o.area) {
      input = '<textarea class="bo-input" id="' + id + '" name="' + name + '" maxlength="500">' + esc(value || "") + "</textarea>";
    } else {
      input = '<input class="bo-input" id="' + id + '" name="' + name + '" type="' + (o.type || "text") + '" value="' + esc(value == null ? "" : value) + '"' +
        (o.min != null ? ' min="' + o.min + '"' : "") + (o.step ? ' step="' + o.step + '"' : "") + (o.readonly ? " readonly" : "") + ">";
    }
    return '<div class="bo-field' + (o.wide ? " is-wide" : "") + '"><label for="' + id + '">' + esc(t("bo.field." + labelKey)) + '</label>' + input + '<div class="bo-err" data-err="' + name + '"></div></div>';
  }
  function openReservation(kind, id) {
    var it = S.items[kind].filter(function (x) { return String(x.id) === String(id); })[0];
    if (!it) return;
    var r = it.raw, f = "";
    f += fld("customer_name", "name", r.customer_name);
    f += fld("customer_email", "email", r.customer_email, { type: "email" });
    f += fld("customer_phone", "phone", r.customer_phone);
    if (kind === "car") {
      var cars = S.fleet.map(function (c) { return { v: c.id, l: c.name }; });
      if (!cars.some(function (c) { return String(c.v) === String(r.car_id); })) cars.push({ v: r.car_id, l: r.car_name });
      f += fld("car_id", "car", r.car_id, { options: cars });
      f += fld("pickup_date", "pickupDate", r.pickup_date, { type: "date" });
      f += fld("return_date", "returnDate", r.return_date || r.pickup_date, { type: "date" });
      f += fld("pickup_location", "pickupPlace", r.pickup_location);
      f += fld("return_location", "returnPlace", r.return_location || "");
      f += fld("driver_license", "license", r.driver_license || "");
    } else if (kind === "airport") {
      var aps = AIRPORTS.map(function (a) { return { v: a, l: airportLabel(a) }; });
      if (AIRPORTS.indexOf(r.airport) === -1) aps.push({ v: r.airport, l: r.airport });
      var vehs = ["sedan", "minivan", "two-sedans"].map(function (v) { return { v: v, l: vehLabel(v) }; });
      if (["sedan", "minivan", "two-sedans"].indexOf(r.car_preference) === -1) vehs.push({ v: r.car_preference, l: r.car_preference });
      f += fld("airport", "airport", r.airport, { options: aps });
      f += fld("pickup_location", "place", r.pickup_location);
      f += fld("date", "date", r.date, { type: "date" });
      f += fld("time", "time", r.time, { type: "time" });
      f += fld("passengers", "passengers", r.passengers, { type: "number", min: 1 });
      f += fld("car_preference", "vehicle", r.car_preference, { options: vehs });
    } else {
      var tours = S.tours.map(function (x) { return { v: x.id, l: tourTitle({ excursion_id: x.id, excursion_title: x.title }) }; });
      if (!tours.some(function (x) { return String(x.v) === String(r.excursion_id); })) tours.push({ v: r.excursion_id, l: r.excursion_title });
      var cv = ["sedan", "minivan"].map(function (v) { return { v: v, l: vehLabel(v) }; });
      if (["sedan", "minivan"].indexOf(r.car_type) === -1) cv.push({ v: r.car_type, l: r.car_type });
      f += fld("excursion_id", "excursion", r.excursion_id, { options: tours });
      f += fld("date", "date", r.date, { type: "date" });
      f += fld("persons", "persons", r.persons, { type: "number", min: 1 });
      f += fld("car_type", "vehicle", r.car_type, { options: cv });
    }
    f += fld("total_price", "total", r.total_price, { type: "number", min: 0, step: "1" });
    f += fld("status", "status", it.status, { options: RES_STATUSES.map(function (s) { return { v: s, l: t("bo.status." + s) }; }) });
    if (kind !== "car") f += fld("notes", "notes", r.notes || "", { area: true, wide: true });

    openModal(
      '<form data-form="res" data-kind="' + kind + '" data-id="' + esc(it.id) + '" novalidate>' +
      '<div class="bo-modal-head"><div>' + kindTag(kind) + ' <span class="bo-ref" style="margin-left:6px">' + esc(it.ref) + '</span><h2 style="margin-top:6px">' + esc(it.title) + '</h2><div class="bo-meta" style="color:var(--bo-muted);font-size:13px">' + esc(t("bo.modal.created", { d: fdt(it.created) })) + '</div></div>' +
      '<button type="button" class="bo-btn is-ghost bo-iconbtn bo-x" data-act="close" aria-label="' + esc(t("bo.act.close")) + '">' + ICON.x + "</button></div>" +
      '<div class="bo-form-grid">' + f + "</div>" +
      '<div class="bo-modal-foot">' +
      (it.status !== "cancelled" ? '<button type="button" class="bo-btn is-danger bo-left" data-act="cancel" data-kind="' + kind + '" data-id="' + esc(it.id) + '">' + esc(t("bo.act.cancelBooking")) + "</button>" : "") +
      '<button type="button" class="bo-btn is-ghost" data-act="close">' + esc(t("bo.act.close")) + '</button><button type="submit" class="bo-btn">' + esc(t("bo.act.save")) + "</button></div></form>"
    );
  }

  function saveReservation(form) {
    var kind = form.getAttribute("data-kind"), id = form.getAttribute("data-id");
    var it = S.items[kind].filter(function (x) { return String(x.id) === String(id); })[0];
    var el = form.elements, errs = {}, patch = {};
    function v(n) { return el[n] ? String(el[n].value).trim() : ""; }
    patch.customer_name = v("customer_name");
    patch.customer_email = v("customer_email");
    patch.customer_phone = v("customer_phone");
    patch.status = v("status");
    patch.total_price = Number(v("total_price"));
    if (!patch.customer_name) errs.customer_name = t("booking.errName");
    /* email/phone stay optional for quick (WhatsApp) bookings created without them */
    if (patch.customer_email ? !/^\S+@\S+\.\S+$/.test(patch.customer_email) : it.raw.customer_email) errs.customer_email = t("booking.errEmail");
    if (!patch.customer_phone && it.raw.customer_phone) errs.customer_phone = t("booking.errPhone");
    if (!isFinite(patch.total_price) || patch.total_price < 0) errs.total_price = t("bo.err.number");

    if (kind === "car") {
      patch.car_id = v("car_id");
      var car = S.fleet.filter(function (c) { return String(c.id) === patch.car_id; })[0];
      patch.car_name = car ? car.name : it.raw.car_name;
      patch.pickup_date = v("pickup_date");
      patch.return_date = v("return_date") || patch.pickup_date;
      patch.pickup_location = v("pickup_location");
      patch.return_location = v("return_location") || null;
      patch.driver_license = v("driver_license") || null;
      if (!patch.pickup_date) errs.pickup_date = t("booking.errDate");
      if (patch.return_date && patch.pickup_date && patch.return_date < patch.pickup_date) errs.return_date = t("bo.err.range");
      if (!patch.pickup_location) errs.pickup_location = t("booking.errPlace");
    } else if (kind === "airport") {
      patch.airport = v("airport");
      patch.pickup_location = v("pickup_location");
      patch.date = v("date");
      patch.time = v("time");
      patch.passengers = parseInt(v("passengers"), 10);
      patch.car_preference = v("car_preference");
      patch.notes = v("notes") || null;
      if (!patch.date) errs.date = t("booking.errDate");
      if (!patch.time) errs.time = t("bo.err.required");
      if (!patch.pickup_location) errs.pickup_location = t("booking.errPlace");
      if (!(patch.passengers >= 1)) errs.passengers = t("bo.err.number");
    } else {
      patch.excursion_id = v("excursion_id");
      var tour = tourById(patch.excursion_id);
      patch.excursion_title = tour ? tour.title : it.raw.excursion_title;
      patch.date = v("date");
      patch.persons = parseInt(v("persons"), 10);
      patch.car_type = v("car_type");
      patch.notes = v("notes") || null;
      if (!patch.date) errs.date = t("booking.errDate");
      if (!(patch.persons >= 1)) errs.persons = t("bo.err.number");
    }

    form.querySelectorAll("[data-err]").forEach(function (n) { n.textContent = errs[n.getAttribute("data-err")] || ""; });
    if (Object.keys(errs).length) return;

    var conflict = false;
    if (kind === "car" && patch.status !== "cancelled") {
      conflict = S.items.car.some(function (o) {
        return o.id !== it.id && o.status !== "cancelled" && String(o.raw.car_id) === patch.car_id && o.start <= patch.return_date && o.end >= patch.pickup_date;
      });
    }
    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    D.updateReservation(kind, id, patch).then(function () {
      closeModal();
      toast(t("bo.toast.saved"));
      if (conflict) toast(t("bo.toast.conflict"), true);
      return refresh();
    }).catch(function (e) { btn.disabled = false; toast(errText(e), true); });
  }

  function confirmCancel(kind, id) {
    var it = S.items[kind].filter(function (x) { return String(x.id) === String(id); })[0];
    if (!it) return;
    openModal(
      '<div class="bo-modal-head"><h2>' + esc(t("bo.modal.cancelTitle")) + "</h2></div>" +
      "<p>" + esc(t("bo.modal.cancelBody", { ref: it.ref, name: it.name })) + "</p>" +
      '<div class="bo-modal-foot"><button type="button" class="bo-btn is-ghost" data-act="close">' + esc(t("bo.modal.keep")) + '</button>' +
      '<button type="button" class="bo-btn is-dark" data-act="cancel-yes" data-kind="' + kind + '" data-id="' + esc(id) + '">' + esc(t("bo.modal.cancelYes")) + "</button></div>", true
    );
  }

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    if (e.target === $("#bo-modal-root")) { closeModal(); return; }
    if (S.pop && !e.target.closest("#bo-pop") && !e.target.closest("#bo-modal-root") && !e.target.closest(".bo-cell") && !e.target.closest("#bo-rate-help") && !e.target.closest("tr.is-click")) closePop();
    var a = e.target.closest("[data-act]");
    if (a) {
      var act = a.getAttribute("data-act"), kind = a.getAttribute("data-kind"), id = a.getAttribute("data-id");
      switch (act) {
        case "month": {
          var dir = Number(a.getAttribute("data-dir"));
          closePop();
          if (dir === 0) { var n = new Date(); S.month = new Date(n.getFullYear(), n.getMonth(), 1); S.selDay = ymd(n); }
          else S.month = new Date(S.month.getFullYear(), S.month.getMonth() + dir, 1);
          render(); break;
        }
        case "toggle-kind": S.filters[kind] = !S.filters[kind]; render(); break;
        case "open": closePop(); openReservation(kind, id); break;
        case "detail": closePop(); openDetail(kind, id); break;
        case "more": moreToggle(); break;
        case "more-close": moreToggle(false); break;
        case "msg-back": S.msgOpen = false; render(); window.scrollTo(0, 0); break;
        case "notif-open": notifOpenItem(a.getAttribute("data-nid")); break;
        case "notif-seen": notifSeen([a.getAttribute("data-nid")]); break;
        case "notif-all": notifSeen(S.notifs.map(function (n) { return n.id; })); break;
        case "preview": togglePreview(kind, id); break;
        case "cmonth": {
          var cd = Number(a.getAttribute("data-dir")), cn = new Date();
          S.carMonth = cd === 0 ? new Date(cn.getFullYear(), cn.getMonth(), 1) : new Date(S.carMonth.getFullYear(), S.carMonth.getMonth() + cd, 1);
          render(); break;
        }
        case "nb-open": nbOpen(a.getAttribute("data-car")); break;
        case "nb-mode":
          S.nb.mode = a.getAttribute("data-mode"); S.nb.step = 1; nbRender(); break;
        case "nb-back":
          nbCollect();
          if (S.nb.mode === "quick" || S.nb.step <= 1) { S.nb.mode = null; S.nb.step = 0; } else S.nb.step -= 1;
          nbRender(); break;
        case "nb-next":
          nbCollect();
          if (nbValidate()) { S.nb.step += 1; nbRender(); }
          break;
        case "nb-submit":
          nbCollect();
          if (nbValidate()) nbSubmit();
          break;
        case "pop-close": closePop(); break;
        case "rate-help":
          if (S.pop && S.pop.type === "rates") closePop(); else { S.pop = { type: "rates" }; renderPopover(); }
          break;
        case "settings-reset":
          if (window.confirm(t("bo.settings.resetConfirm"))) { S.settings = { transfer: {}, excursion: {}, car: {} }; saveSettings(S.settings); toast(t("bo.toast.saved")); render(); }
          break;
        case "cancel": confirmCancel(kind, id); break;
        case "cancel-yes":
          D.updateReservation(kind, id, { status: "cancelled" }).then(function () {
            closeModal(); toast(t("bo.toast.cancelled")); return refresh();
          }).catch(function (er) { toast(errText(er), true); });
          break;
        case "close": closeModal(); break;
        case "tab": S.tab = a.getAttribute("data-tab"); S.msgSel = null; S.msgOpen = false; render(); break;
        case "msg": selectMessage(id); break;
        case "msg-status":
          D.updateContact(id, { status: a.getAttribute("data-st") }).then(function () { return refresh(); }).catch(function (er) { toast(errText(er), true); });
          break;
        case "msg-delete":
          if (window.confirm(t("bo.inbox.deleteConfirm"))) {
            D.deleteContact(id).then(function () { S.msgSel = null; toast(t("bo.toast.deleted")); return refresh(); }).catch(function (er) { toast(errText(er), true); });
          }
          break;
        case "car-save": saveCar(a.getAttribute("data-car")); break;
      }
      return;
    }
    var day = e.target.closest("[data-day]");
    if (day && S.route === "dashboard") {
      var key = day.getAttribute("data-day");
      var same = S.pop && S.pop.type === "day" && S.pop.key === key;
      S.selDay = key;
      S.pop = same ? null : { type: "day", key: key };
      var dd = parseYmd(S.selDay);
      if (dd.getMonth() !== S.month.getMonth() || dd.getFullYear() !== S.month.getFullYear()) S.month = new Date(dd.getFullYear(), dd.getMonth(), 1);
      render();
    }
  });
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && e.target && e.target.matches && e.target.matches("tr.is-click")) {
      e.preventDefault(); togglePreview(e.target.getAttribute("data-kind"), e.target.getAttribute("data-id")); return;
    }
    if (e.key !== "Escape") return;
    if (modalOpen()) closeModal(); else if (S.moreOpen) moreToggle(false); else if (S.pop) closePop();
  });
  window.addEventListener("resize", function () { if (S.pop) renderPopover(); });
  document.addEventListener("submit", function (e) {
    var sf = e.target.closest('form[data-form="settings"]');
    if (sf) { e.preventDefault(); saveSettingsForm(sf); return; }
    var form = e.target.closest('form[data-form="res"]');
    if (form) { e.preventDefault(); saveReservation(form); }
  });
  document.addEventListener("input", function (e) {
    var el = e.target.closest("[data-filter]");
    if (!el || el.getAttribute("data-filter") !== "q") return;
    var kind = el.getAttribute("data-kind");
    S.q[kind] = el.value;
    $("#bo-rows").innerHTML = rowsHtml(kind);
    $("#bo-count").textContent = t("bo.list.count", { n: listFilter(kind).length });
  });
  document.addEventListener("change", function (e) {
    var el = e.target.closest("[data-filter]");
    if (!el || el.getAttribute("data-filter") !== "st") return;
    var kind = el.getAttribute("data-kind");
    S.st[kind] = el.value;
    $("#bo-rows").innerHTML = rowsHtml(kind);
    $("#bo-count").textContent = t("bo.list.count", { n: listFilter(kind).length });
  });

  function selectMessage(id) {
    S.msgSel = id; S.msgOpen = true;
    var c = S.contacts.filter(function (x) { return x.id === id; })[0];
    if (c && c.status === "new") {
      D.updateContact(id, { status: "read" }).then(function () { return refresh(); }).catch(function () { render(); });
    } else render();
  }

  function saveCar(carId) {
    var card = document.querySelector('[data-carid="' + carId + '"]');
    if (!card) return;
    var status = card.querySelector("[data-car-status]").value;
    var until = card.querySelector("[data-car-until]").value;
    var note = card.querySelector("[data-car-note]").value.trim();
    D.setCarStatus(carId, { status: status, until: until, note: note }).then(function () {
      toast(t("bo.toast.saved")); return refresh();
    }).catch(function (e) { toast(errText(e), true); });
  }

  /* ---------- routing & boot ---------- */
  function route() {
    var parts = ((location.hash || "").replace(/^#\/?/, "") || "dashboard").split("/");
    var h = parts[0];
    S.route = ROUTES.some(function (r) { return r.id === h; }) ? h : "dashboard";
    S.carId = S.route === "cars" && parts[1] ? decodeURIComponent(parts[1]) : null;
    S.moreOpen = false; S.msgOpen = false; S.notifOpen = false;
    closePop();
    render();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(true); });
  setInterval(function () { if (!document.hidden && !modalOpen()) refresh(true); }, 15000);
  document.addEventListener("jkcar:locale", function () { if (S.loaded) { S.items.car = S.items.car.map(function (i) { return norm("car", i.raw); }); S.items.airport = S.items.airport.map(function (i) { return norm("airport", i.raw); }); S.items.excursion = S.items.excursion.map(function (i) { return norm("excursion", i.raw); }); } render(); });

  function start() {
    fetchJson(new URL("excursions.json", JK).href).then(function (tours) {
      S.fleet = [];
      S.tours = tours || [];
      S.settings = loadSettings();
      route();
      return refresh();
    });
  }
  if (window.JKCAR && window.JKCAR.whenReady) window.JKCAR.whenReady(start); else start();
})();
