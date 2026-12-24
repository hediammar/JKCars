/*
 * Homepage car collection loop.
 * Webflow's slider lays slides out left-to-right and translates with LTR offsets.
 * Under dir=rtl those offsets push the cards out of the mask, so the collection
 * looks blank or clipped. This replaces that slider with a cloned track that
 * loops from the last car back to the first, in both directions.
 */
(function () {
  "use strict";

  var DURATION = 500;
  var SWIPE = 40;

  var slider = document.querySelector(".car-slider");
  var mask = slider && slider.querySelector("[data-jk-fleet-slides]");
  if (!slider || !mask) return;

  var track = null;
  var reals = [];
  var index = 0;
  var offset = 0;
  var animating = false;
  var taken = false;
  var resizeTimer = 0;
  var animTimer = 0;

  function rtl() {
    return document.documentElement.getAttribute("dir") === "rtl";
  }

  function slides() {
    return track ? Array.prototype.slice.call(track.children) : [];
  }

  function unbindWebflow() {
    if (!window.jQuery) return;
    var $slider = window.jQuery(slider);
    $slider.off(".w-slider");
    $slider.find(".w-slider-arrow-left, .w-slider-arrow-right, .w-slider-nav, .w-slider-mask").off(".w-slider");
  }

  function setOffset(x, animate) {
    offset = x;
    track.style.transition = animate ? "transform " + DURATION + "ms ease" : "none";
    track.style.transform = "translate3d(" + x + "px,0,0)";
  }

  function measureAlign(trackIndex) {
    var slide = track.children[trackIndex];
    if (!slide) return 0;
    track.style.transition = "none";
    track.style.transform = "translate3d(0,0,0)";
    var maskRect = mask.getBoundingClientRect();
    var slideRect = slide.getBoundingClientRect();
    return rtl() ? maskRect.right - slideRect.right : maskRect.left - slideRect.left;
  }

  function align(trackIndex, animate) {
    var target = measureAlign(trackIndex);
    if (!animate) {
      setOffset(target, false);
      return;
    }
    var from = offset;
    track.style.transition = "none";
    track.style.transform = "translate3d(" + from + "px,0,0)";
    void track.offsetWidth;
    setOffset(target, true);
  }

  function mark() {
    slides().forEach(function (slide, i) {
      var real = i === index + 1;
      var clone = slide.getAttribute("data-jk-clone") === "1";
      slide.setAttribute("aria-hidden", real ? "false" : "true");
      slide.querySelectorAll("a, button").forEach(function (el) {
        if (real && !clone) el.removeAttribute("tabindex");
        else el.setAttribute("tabindex", "-1");
      });
    });
  }

  function sizeSlides() {
    var width = Math.round(mask.getBoundingClientRect().width);
    slides().forEach(function (slide) {
      slide.style.width = width + "px";
      slide.style.flex = "0 0 " + width + "px";
      slide.style.margin = "0";
      slide.style.transform = "none";
    });
  }

  function cloneSlide(slide) {
    var copy = slide.cloneNode(true);
    copy.setAttribute("data-jk-clone", "1");
    copy.setAttribute("aria-hidden", "true");
    copy.setAttribute("inert", "");
    copy.removeAttribute("id");
    return copy;
  }

  function build() {
    reals = Array.prototype.filter.call(mask.querySelectorAll(".car-slide"), function (slide) {
      return slide.getAttribute("data-jk-clone") !== "1" && slide.parentNode === mask;
    });
    if (!reals.length) {
      reals = Array.prototype.filter.call(mask.querySelectorAll(".car-slide"), function (slide) {
        return slide.getAttribute("data-jk-clone") !== "1";
      });
    }
    if (reals.length < 2) return false;

    track = document.createElement("div");
    track.className = "jk-car-track";
    track.appendChild(cloneSlide(reals[reals.length - 1]));
    reals.forEach(function (slide) { track.appendChild(slide); });
    track.appendChild(cloneSlide(reals[0]));
    mask.innerHTML = "";
    mask.appendChild(track);
    return true;
  }

  function syncClones() {
    if (!track || reals.length < 2) return;
    var first = track.firstElementChild;
    var last = track.lastElementChild;
    if (!first || !last) return;
    first.innerHTML = reals[reals.length - 1].innerHTML;
    last.innerHTML = reals[0].innerHTML;
  }

  function layout(animate) {
    if (!track) return;
    track.setAttribute("dir", rtl() ? "rtl" : "ltr");
    sizeSlides();
    align(index + 1, !!animate);
    mark();
  }

  function finishMove() {
    if (index < 0) index = reals.length - 1;
    else if (index >= reals.length) index = 0;
    align(index + 1, false);
    mark();
    animating = false;
  }

  function go(step) {
    if (!track || animating || !step) return;
    animating = true;
    index += step;
    var trackIndex = index < 0 ? 0 : index >= reals.length ? reals.length + 1 : index + 1;
    align(trackIndex, true);
    window.clearTimeout(animTimer);
    animTimer = window.setTimeout(finishMove, DURATION + 40);
  }

  function onArrow(step) {
    return function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      go(step);
    };
  }

  function bindControls() {
    var left = slider.querySelector(".w-slider-arrow-left");
    var right = slider.querySelector(".w-slider-arrow-right");
    if (left) left.addEventListener("click", onArrow(-1), true);
    if (right) right.addEventListener("click", onArrow(1), true);

    slider.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); go(rtl() ? 1 : -1); }
      if (e.key === "ArrowRight") { e.preventDefault(); go(rtl() ? -1 : 1); }
    });

    var startX = 0;
    var startY = 0;
    var tracking = false;
    mask.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      tracking = true;
      startX = e.clientX;
      startY = e.clientY;
    });
    mask.addEventListener("pointerup", function (e) {
      if (!tracking) return;
      tracking = false;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(dy)) return;
      if (rtl()) go(dx > 0 ? 1 : -1);
      else go(dx < 0 ? 1 : -1);
    });
    mask.addEventListener("pointercancel", function () { tracking = false; });
  }

  function takeOver() {
    if (!mask.querySelector(".car-slide")) return;
    unbindWebflow();
    if (!taken) {
      if (!build()) return;
      slider.classList.add("jk-car-loop");
      slider.classList.remove("w-slider");
      slider.setAttribute("data-jk-loop", "1");
      bindControls();
      taken = true;
      index = 0;
    }
    layout(false);
  }

  function watch() {
    var tries = 0;
    (function wait() {
      if (mask.querySelector(".car-slide")) {
        takeOver();
        window.setTimeout(takeOver, 250);
        window.setTimeout(takeOver, 800);
        return;
      }
      if (++tries < 80) window.setTimeout(wait, 100);
    })();
  }

  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      if (!taken) return;
      unbindWebflow();
      layout(false);
    }, 80);
  });

  document.addEventListener("jkcar:locale", function () {
    if (!taken) return;
    syncClones();
    layout(false);
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch);
  else watch();
})();
