/* Contact page
   1. prefill the message with a quote coming from the excursion / transfer pages (?message=...)
   2. the form has no server behind it: on submit it opens the visitor's mail app with the message
      ready to send to the JK Cars address (data-email on this script tag). */
(function () {
  "use strict";

  var SCRIPT = document.currentScript;
  var EMAIL = (SCRIPT && SCRIPT.getAttribute("data-email")) || "";

  var area = document.getElementById("Message");
  var form = document.querySelector("form[data-jk-contact]");
  if (!area || !form) return;

  var text = new URLSearchParams(location.search).get("message");
  if (text) {
    area.value = text.slice(0, 5000);
    setTimeout(function () {
      if (form.scrollIntoView) form.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 400);
  }

  // capture phase on window: runs before Webflow's own (jQuery) submit handler
  window.addEventListener("submit", function (e) {
    if (e.target !== form) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    var name = form.elements.name.value.trim();
    var email = form.elements.email.value.trim();
    var phone = form.elements["Phone-No"].value.trim();
    var body = area.value.trim() + "\n\n--\n" + name + "\n" + email + (phone ? "\n" + phone : "");
    var subject = "Website message from " + name;

    // Back office: store every contact message in Supabase (contact_submissions).
    var submission = {
      name: name,
      email: email,
      phone: phone || null,
      message: area.value.trim(),
      status: "new"
    };
    var CFG = window.JKCAR_CONFIG || {};
    if (CFG.supabaseUrl && CFG.supabaseAnonKey) {
      try {
        fetch(CFG.supabaseUrl.replace(/\/$/, "") + "/rest/v1/contact_submissions", {
          method: "POST",
          keepalive: true,
          headers: {
            "Content-Type": "application/json",
            Prefer: "return=minimal",
            apikey: CFG.supabaseAnonKey,
            Authorization: "Bearer " + CFG.supabaseAnonKey
          },
          body: JSON.stringify(submission)
        }).catch(function () {});
      } catch (err) {}
    }

    var wrap = form.parentNode;
    var done = wrap.querySelector(".w-form-done");
    var fail = wrap.querySelector(".w-form-fail");
    if (fail) fail.style.display = "none";
    if (done) {
      done.querySelector("div").textContent =
        "Your mail app should open with your message ready to send. If nothing opens, write to us at " + EMAIL + ".";
      done.style.display = "block";
    }
    form.style.display = "none";

    location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }, true);
})();
