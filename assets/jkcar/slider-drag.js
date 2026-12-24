/* Mouse drag-to-slide for Webflow sliders (touch swipe is already handled by Webflow).
   Dragging left/right past a small threshold triggers the slider's own next/previous arrow,
   so the native animation, infinite loop and dots keep working. */
(function () {
  "use strict";

  var THRESHOLD = 40;   // px dragged before we change slide
  var CLICK_GUARD = 6;  // px: above this the gesture is a drag, not a click

  function init(slider) {
    var mask = slider.querySelector(".w-slider-mask");
    var left = slider.querySelector(".w-slider-arrow-left");
    var right = slider.querySelector(".w-slider-arrow-right");
    if (!mask || !left || !right) return;

    mask.classList.add("jk-draggable");
    var startX = 0, startY = 0, dx = 0, active = false, moved = false;

    mask.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      active = true; moved = false; dx = 0;
      startX = e.clientX; startY = e.clientY;
    });

    window.addEventListener("pointermove", function (e) {
      if (!active) return;
      dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > CLICK_GUARD && Math.abs(dx) > Math.abs(e.clientY - startY)) {
        moved = true;
        mask.classList.add("jk-dragging");
      }
    });

    function end() {
      if (!active) return;
      active = false;
      mask.classList.remove("jk-dragging");
      if (moved && Math.abs(dx) >= THRESHOLD) {
        var rtl = document.documentElement.getAttribute("dir") === "rtl";
        var goNext = rtl ? dx > 0 : dx < 0;
        (goNext ? right : left).click();
      }
    }
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);

    // a drag must not open the car card under the cursor
    mask.addEventListener("click", function (e) {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    }, true);

    // stop the browser's native image/link ghost-dragging
    mask.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll(".w-slider"), init);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
