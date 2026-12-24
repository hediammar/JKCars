/* Simple accessible accordion for [data-jkcar-faq] (uses the template's accordion classes). */
(function () {
  "use strict";
  var root = document.querySelector("[data-jkcar-faq]");
  if (!root) return;

  var items = root.querySelectorAll(".jk-faq-item");

  function panelOf(item) { return item.querySelector(".accordion-content-wrap"); }

  function setOpen(item, open) {
    var head = item.querySelector(".accordion-heading");
    var panel = panelOf(item);
    var icon = item.querySelector(".accordion-icon");
    head.setAttribute("aria-expanded", String(open));
    icon.classList.toggle("open", open);
    panel.style.transition = "height 0.3s ease";
    panel.style.height = (open ? panel.scrollHeight : 0) + "px";
    if (open) {
      var done = function () {
        if (head.getAttribute("aria-expanded") === "true") panel.style.height = "auto";
        panel.removeEventListener("transitionend", done);
      };
      panel.addEventListener("transitionend", done);
    }
  }

  // Normalise initial state: first item open (height auto), others closed.
  Array.prototype.forEach.call(items, function (item, i) {
    var open = item.querySelector(".accordion-heading").getAttribute("aria-expanded") === "true";
    panelOf(item).style.height = open ? "auto" : "0px";
    var head = item.querySelector(".accordion-heading");

    function toggle() {
      var isOpen = head.getAttribute("aria-expanded") === "true";
      if (isOpen) {
        // from auto -> px so the transition can run
        var p = panelOf(item);
        p.style.transition = "none";
        p.style.height = p.scrollHeight + "px";
        void p.offsetHeight;
      }
      setOpen(item, !isOpen);
    }

    head.addEventListener("click", toggle);
    head.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle();
      }
    });
  });
})();
