/**
 * Language + currency dropdowns with Icons8 circular flags.
 */
(function () {
  "use strict";

  var LANG_FLAGS = {
    en: "https://img.icons8.com/color/48/great-britain-circular.png",
    fr: "https://img.icons8.com/color/48/france-circular.png",
    it: "https://img.icons8.com/color/48/italy-circular.png",
    es: "https://img.icons8.com/color/48/spain-circular.png",
    de: "https://img.icons8.com/color/48/germany-circular.png",
    pl: "https://img.icons8.com/color/48/poland-circular.png",
    ar: "https://img.icons8.com/color/48/tunisia-circular.png"
  };

  var CUR_FLAGS = {
    TND: "https://img.icons8.com/color/48/tunisia-circular.png",
    EUR: "https://img.icons8.com/color/48/flag-of-europe.png",
    USD: "https://img.icons8.com/color/48/usa-circular.png",
    GBP: "https://img.icons8.com/color/48/great-britain-circular.png"
  };

  function flagImg(src) {
    var img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.width = 22;
    img.height = 22;
    img.decoding = "async";
    img.loading = "lazy";
    return img;
  }

  function makeDropdown(opts) {
    var wrap = document.createElement("div");
    wrap.className = "jk-dd " + (opts.className || "");
    wrap.dataset.jkDd = "1";

    var trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "jk-dd-btn";
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-label", opts.label);

    var menu = document.createElement("div");
    menu.className = "jk-dd-menu";
    menu.setAttribute("role", "listbox");
    menu.setAttribute("aria-label", opts.label);

    function close() {
      wrap.classList.remove("is-open");
      trigger.setAttribute("aria-expanded", "false");
    }
    function open() {
      document.querySelectorAll(".jk-dd.is-open").forEach(function (el) {
        if (el !== wrap) {
          el.classList.remove("is-open");
          var btn = el.querySelector(".jk-dd-btn");
          if (btn) btn.setAttribute("aria-expanded", "false");
        }
      });
      wrap.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
    }
    function toggle(e) {
      e.preventDefault();
      e.stopPropagation();
      if (wrap.classList.contains("is-open")) close();
      else open();
    }

    trigger.addEventListener("click", toggle);
    document.addEventListener("click", function (e) {
      if (!wrap.contains(e.target)) close();
    }, true);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });

    wrap.appendChild(trigger);
    wrap.appendChild(menu);
    wrap._jk = { trigger: trigger, menu: menu, close: close, open: open, setLabel: function (text) {
      trigger.setAttribute("aria-label", text);
      menu.setAttribute("aria-label", text);
    }};
    return wrap;
  }

  function renderTrigger(trigger, flagSrc, text) {
    trigger.innerHTML = "";
    trigger.appendChild(flagImg(flagSrc));
    var span = document.createElement("span");
    span.className = "jk-dd-code";
    span.textContent = text;
    trigger.appendChild(span);
    var chev = document.createElement("span");
    chev.className = "jk-dd-chev";
    chev.setAttribute("aria-hidden", "true");
    trigger.appendChild(chev);
  }

  function addOption(menu, flagSrc, text, isActive, onPick) {
    var opt = document.createElement("button");
    opt.type = "button";
    opt.className = "jk-dd-opt" + (isActive ? " is-active" : "");
    opt.setAttribute("role", "option");
    opt.setAttribute("aria-selected", isActive ? "true" : "false");
    opt.appendChild(flagImg(flagSrc));
    var span = document.createElement("span");
    span.className = "jk-dd-code";
    span.textContent = text;
    opt.appendChild(span);
    opt.addEventListener("click", function (e) {
      e.stopPropagation();
      onPick();
    });
    menu.appendChild(opt);
    return opt;
  }

  function mount() {
    if (!window.JKCAR) return;
    document.querySelectorAll(".jk-locale-bar").forEach(function (el) { el.remove(); });

    var nav = document.querySelector(".right-nav") || document.querySelector(".navbar");
    if (!nav) return;

    var bar = document.createElement("div");
    bar.className = "jk-locale-bar";
    bar.setAttribute("data-jk-locale-bar", "1");

    /* —— Language —— */
    var langDd = makeDropdown({
      className: "jk-dd-lang",
      label: window.JKCAR.t("lang.label")
    });
    var lang = window.JKCAR.getLang();
    var langs = window.JKCAR.LANGS;
    var langMeta = langs.filter(function (l) { return l.code === lang; })[0] || langs[0];

    renderTrigger(langDd._jk.trigger, LANG_FLAGS[langMeta.code] || LANG_FLAGS.en, langMeta.short);
    langs.forEach(function (l) {
      addOption(
        langDd._jk.menu,
        LANG_FLAGS[l.code] || LANG_FLAGS.en,
        l.short,
        l.code === lang,
        function () {
          window.JKCAR.setLang(l.code);
          langDd._jk.close();
        }
      );
    });

    /* —— Currency —— */
    var curDd = makeDropdown({
      className: "jk-dd-cur",
      label: window.JKCAR.t("currency.label")
    });
    var cur = window.JKCAR.getCurrency();
    var currencies = window.JKCAR.CURRENCIES;
    var curMeta = currencies.filter(function (c) { return c.code === cur; })[0] || currencies[0];

    renderTrigger(curDd._jk.trigger, CUR_FLAGS[curMeta.code] || CUR_FLAGS.TND, curMeta.code);
    currencies.forEach(function (c) {
      addOption(
        curDd._jk.menu,
        CUR_FLAGS[c.code] || CUR_FLAGS.TND,
        c.code,
        c.code === cur,
        function () {
          window.JKCAR.setCurrency(c.code);
          curDd._jk.close();
        }
      );
    });

    bar.appendChild(langDd);
    bar.appendChild(curDd);

    var menuBtn = nav.querySelector(".menu-button, .w-nav-button");
    if (menuBtn && menuBtn.parentNode) {
      menuBtn.parentNode.insertBefore(bar, menuBtn);
    } else {
      nav.appendChild(bar);
    }
  }

  function sync() {
    var langDd = document.querySelector(".jk-dd-lang");
    var curDd = document.querySelector(".jk-dd-cur");
    if (!window.JKCAR) return;

    if (langDd && langDd._jk) {
      var code = window.JKCAR.getLang();
      var meta = window.JKCAR.LANGS.filter(function (l) { return l.code === code; })[0];
      if (meta) {
        renderTrigger(langDd._jk.trigger, LANG_FLAGS[meta.code] || LANG_FLAGS.en, meta.short);
        langDd._jk.setLabel(window.JKCAR.t("lang.label"));
      }
      langDd._jk.menu.innerHTML = "";
      window.JKCAR.LANGS.forEach(function (l) {
        addOption(
          langDd._jk.menu,
          LANG_FLAGS[l.code] || LANG_FLAGS.en,
          l.short,
          l.code === code,
          function () {
            window.JKCAR.setLang(l.code);
            langDd._jk.close();
          }
        );
      });
    }

    if (curDd && curDd._jk) {
      var curCode = window.JKCAR.getCurrency();
      var curMeta = window.JKCAR.CURRENCIES.filter(function (c) { return c.code === curCode; })[0];
      if (curMeta) {
        renderTrigger(curDd._jk.trigger, CUR_FLAGS[curMeta.code] || CUR_FLAGS.TND, curMeta.code);
        curDd._jk.setLabel(window.JKCAR.t("currency.label"));
      }
      curDd._jk.menu.innerHTML = "";
      window.JKCAR.CURRENCIES.forEach(function (c) {
        addOption(
          curDd._jk.menu,
          CUR_FLAGS[c.code] || CUR_FLAGS.TND,
          c.code,
          c.code === curCode,
          function () {
            window.JKCAR.setCurrency(c.code);
            curDd._jk.close();
          }
        );
      });
    }
  }

  function boot() {
    document.addEventListener("jkcar:locale", sync);
    if (window.JKCAR.whenReady) window.JKCAR.whenReady(mount);
    else mount();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
