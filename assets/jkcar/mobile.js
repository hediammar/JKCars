/* JK Car - native-style mobile navigation for the public site.
 * Phones and small tablets get a floating bottom tab bar (Home, Cars, Excursions, Transfers, Contact),
 * replacing the hamburger menu. Desktop is untouched (the bar is hidden by CSS above 991px). */
(function () {
  "use strict";

  var script = document.currentScript || (function () { var s = document.getElementsByTagName("script"); return s[s.length - 1]; })();
  var root = new URL((script.getAttribute("src") || "").replace(/assets\/jkcar\/mobile\.js.*$/, ""), location.href);
  var basePath = root.pathname.replace(/\/?$/, "/");

  var ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11.2L12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9v5.5H5.5A1.5 1.5 0 0 1 4 19z"/></svg>',
    cars: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15.5V12l1.7-4.2A2 2 0 0 1 7.6 6.5h8.8a2 2 0 0 1 1.9 1.3L20 12v3.5M4 15.5h16M4 15.5v2h3v-2M17 15.5v2h3v-2"/><circle cx="7.5" cy="12.5" r=".9" fill="currentColor"/><circle cx="16.5" cy="12.5" r=".9" fill="currentColor"/></svg>',
    excursions: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.4"/></svg>',
    transfers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M3 13l8-2.2L7.5 4h2l6.2 5.6 4.3-1.2c1.2-.3 2 .3 1.8 1-.2.7-.9 1.2-2 1.5l-4.3 1.2L11.6 20h-2L10 12.9 5.5 14.2z"/></svg>',
    contact: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4 3.5V17h0A2.5 2.5 0 0 1 4 14.5z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/></svg>'
  };
  var TABS = [
    { k: "home", path: "", match: ["", "index.html", "about", "faqs", "terms-conditions", "privacy-policy", "404"], label: "Home" },
    { k: "cars", path: "car/", match: ["car", "search"], label: "Cars" },
    { k: "excursions", path: "excursions/", match: ["excursions"], label: "Excursions" },
    { k: "transfers", path: "airport-transfers/", match: ["airport-transfers"], label: "Transfers" },
    { k: "contact", path: "contact/", match: ["contact"], label: "Contact" }
  ];

  function tr(key, fallback) {
    try {
      var J = window.JKCAR;
      if (J && typeof J.t === "function") { var v = J.t(key); if (v && v !== key) return v; }
    } catch (e) {}
    return fallback;
  }

  function currentTab() {
    var p = location.pathname;
    var rel = p.indexOf(basePath) === 0 ? p.slice(basePath.length) : p.replace(/^\//, "");
    var seg = rel.split("/")[0];
    if (seg === "booking") {
      var type = new URLSearchParams(location.search).get("type") || "car";
      return type === "excursion" ? "excursions" : type === "airport" ? "transfers" : "cars";
    }
    for (var i = 0; i < TABS.length; i++) if (TABS[i].match.indexOf(seg) !== -1) return TABS[i].k;
    return "home";
  }

  var bar;
  function build() {
    if (bar) return;
    bar = document.createElement("nav");
    bar.className = "jk-tabbar";
    bar.setAttribute("aria-label", tr("tab.aria", "Main navigation"));
    document.body.appendChild(bar);
    paint();
    if (/(^|\/)booking(\/|$)/.test(location.pathname)) document.body.classList.add("jk-flow");
  }
  function paint() {
    if (!bar) return;
    var cur = currentTab();
    bar.setAttribute("aria-label", tr("tab.aria", "Main navigation"));
    bar.innerHTML = TABS.map(function (tab) {
      var on = tab.k === cur;
      return '<a href="' + new URL(tab.path, root).href + '" class="jk-tab' + (on ? " is-active" : "") + '"' + (on ? ' aria-current="page"' : "") + ">" +
        ICON[tab.k] + "<span>" + tr("tab." + tab.k, tab.label) + "</span></a>";
    }).join("");
  }

  /* hide the bar while the on-screen keyboard is up (native apps do the same) */
  var kbdTimer;
  document.addEventListener("focusin", function (e) {
    if (!/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || "")) return;
    if (/^(checkbox|radio|button|submit)$/.test(e.target.type || "")) return;
    clearTimeout(kbdTimer); document.body.classList.add("jk-kbd");
  });
  document.addEventListener("focusout", function () {
    clearTimeout(kbdTimer); kbdTimer = setTimeout(function () { document.body.classList.remove("jk-kbd"); }, 150);
  });

  function init() { build(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  document.addEventListener("jkcar:locale", paint);
})();
