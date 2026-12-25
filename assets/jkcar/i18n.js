/**
 * JK Car — language + currency.
 * Base prices are always TND. EUR/USD/GBP are live conversions, rounded UP to the next 5.
 */
(function () {
  "use strict";

  var LANGS = [
    { code: "en", label: "English", short: "EN" },
    { code: "fr", label: "Français", short: "FR" },
    { code: "it", label: "Italiano", short: "IT" },
    { code: "es", label: "Español", short: "ES" },
    { code: "de", label: "Deutsch", short: "DE" },
    { code: "pl", label: "Polski", short: "PL" },
    { code: "ar", label: "العربية", short: "AR" }
  ];

  var CURRENCIES = [
    { code: "TND", symbol: "DT", label: "TND" },
    { code: "EUR", symbol: "€", label: "EUR" },
    { code: "USD", symbol: "$", label: "USD" },
    { code: "GBP", symbol: "£", label: "GBP" }
  ];

  var FALLBACK_RATES = { TND: 1, EUR: 0.3, USD: 0.32, GBP: 0.25 };
  var STORAGE_LANG = "jkcar_lang";
  var STORAGE_CUR = "jkcar_currency";

  var SCRIPT = document.currentScript && document.currentScript.src;
  var ASSET_BASE = SCRIPT ? new URL(".", SCRIPT).href : "/assets/jkcar/";

  var state = {
    lang: "en",
    currency: "TND",
    dict: {},
    rates: Object.assign({}, FALLBACK_RATES),
    ratesAt: 0,
    ready: false
  };

  function langFromPath() {
    var path = location.pathname || "/";
    if (path === "/fr" || path === "/fr/" || path.indexOf("/fr/") === 0) return "fr";
    return null;
  }

  function langFromUrl() {
    try {
      var code = new URLSearchParams(location.search).get("lang");
      if (code && LANGS.some(function (l) { return l.code === code; })) return code;
    } catch (e) {}
    return null;
  }

  function englishPath(pathname) {
    var path = pathname || "/";
    if (path === "/fr" || path === "/fr/") return "/";
    if (path.indexOf("/fr/") === 0) return path.slice(3) || "/";
    return path;
  }

  function frenchPath(pathname) {
    var path = englishPath(pathname);
    if (!path || path === "/") return "/fr/";
    return "/fr" + (path.charAt(path.length - 1) === "/" ? path : path + "/");
  }

  function pageUrl(href) {
    try {
      var url = new URL(href, location.href);
      if (url.origin !== location.origin) return url.href;
      if (!langFromPath()) return url.href;
      if (url.pathname === "/fr" || url.pathname.indexOf("/fr/") === 0) return url.href;
      if (url.pathname.indexOf("/assets/") === 0 || url.pathname.indexOf("/api/") === 0) return url.href;
      url.pathname = frenchPath(url.pathname);
      return url.href;
    } catch (e) {
      return href;
    }
  }

  function syncLangUrl(code) {
    if (window.JKCAR_FORCE_LANG) return;
    if (langFromPath()) return;
    try {
      var url = new URL(location.href);
      if (code === "en") url.searchParams.delete("lang");
      else url.searchParams.set("lang", code);
      var next = url.pathname + url.search + url.hash;
      var current = location.pathname + location.search + location.hash;
      if (next !== current) history.replaceState(null, "", next);
    } catch (e) {}
  }

  try {
    var savedLang = localStorage.getItem(STORAGE_LANG);
    var savedCur = localStorage.getItem(STORAGE_CUR);
    var pathLang = langFromPath();
    var urlLang = langFromUrl();
    if (pathLang) state.lang = pathLang;
    else if (urlLang) state.lang = urlLang;
    else if (savedLang && LANGS.some(function (l) { return l.code === savedLang; })) state.lang = savedLang;
    else {
      var nav = (navigator.language || "en").slice(0, 2).toLowerCase();
      if (LANGS.some(function (l) { return l.code === nav; })) state.lang = nav;
    }
    if (savedCur && CURRENCIES.some(function (c) { return c.code === savedCur; })) state.currency = savedCur;
  } catch (e) {}
  /* Pages can pin a language (the back office is French only) without touching the saved visitor preference. */
  if (window.JKCAR_FORCE_LANG && LANGS.some(function (l) { return l.code === window.JKCAR_FORCE_LANG; })) state.lang = window.JKCAR_FORCE_LANG;

  function emit() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
    document.dispatchEvent(new CustomEvent("jkcar:locale", { detail: { lang: state.lang, currency: state.currency } }));
  }

  function t(key, vars) {
    var s = state.dict[key];
    if (s == null && state.lang !== "en") s = (window.JKCAR_I18N_EN || {})[key];
    if (s == null) s = key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        s = String(s).split("{" + k + "}").join(String(vars[k]));
      });
    }
    return s;
  }

  /** Round UP to the next multiple of 5 (52→55, 57→60, 55→55). */
  function ceilTo5(n) {
    if (!isFinite(n) || n <= 0) return 0;
    return Math.ceil(n / 5) * 5;
  }

  function convertFromTnd(amountTnd) {
    var n = Number(amountTnd) || 0;
    if (state.currency === "TND") return Math.round(n);
    var rate = state.rates[state.currency] || FALLBACK_RATES[state.currency] || 1;
    return ceilTo5(n * rate);
  }

  function money(amountTnd, opts) {
    opts = opts || {};
    var cur = CURRENCIES.filter(function (c) { return c.code === state.currency; })[0] || CURRENCIES[0];
    var value = convertFromTnd(amountTnd);
    if (opts.plus) {
      if (!value) return "+0 " + cur.symbol;
      return "+" + value + " " + cur.symbol;
    }
    return value + " " + cur.symbol;
  }

  function curSymbol() {
    var cur = CURRENCIES.filter(function (c) { return c.code === state.currency; })[0];
    return cur ? cur.symbol : "DT";
  }

  async function loadDict(lang) {
    try {
      var res = await fetch(new URL("locales/" + lang + ".json", ASSET_BASE).href + "?v=9", { cache: "no-cache" });
      if (!res.ok) throw new Error(String(res.status));
      state.dict = await res.json();
      if (lang === "en") window.JKCAR_I18N_EN = state.dict;
      else if (!window.JKCAR_I18N_EN) {
        try {
          var enRes = await fetch(new URL("locales/en.json", ASSET_BASE).href + "?v=1");
          if (enRes.ok) window.JKCAR_I18N_EN = await enRes.json();
        } catch (e2) {}
      }
    } catch (e) {
      console.warn("[JKCAR] locale load failed", lang, e);
      state.dict = window.JKCAR_I18N_EN || {};
    }
  }

  async function loadRates(force) {
    if (!force && state.ratesAt && Date.now() - state.ratesAt < 60 * 60 * 1000) return;
    var urls = [
      "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/tnd.json",
      "https://latest.currency-api.pages.dev/v1/currencies/tnd.json"
    ];
    for (var i = 0; i < urls.length; i++) {
      try {
        var res = await fetch(urls[i], { cache: "no-cache" });
        if (!res.ok) continue;
        var data = await res.json();
        var tnd = data.tnd || data.TND;
        if (!tnd) continue;
        state.rates = {
          TND: 1,
          EUR: Number(tnd.eur) || FALLBACK_RATES.EUR,
          USD: Number(tnd.usd) || FALLBACK_RATES.USD,
          GBP: Number(tnd.gbp) || FALLBACK_RATES.GBP
        };
        state.ratesAt = Date.now();
        try { localStorage.setItem("jkcar_rates", JSON.stringify({ rates: state.rates, at: state.ratesAt })); } catch (e) {}
        return;
      } catch (e) {}
    }
  }

  try {
    var cached = JSON.parse(localStorage.getItem("jkcar_rates") || "null");
    if (cached && cached.rates && cached.at && Date.now() - cached.at < 24 * 60 * 60 * 1000) {
      state.rates = cached.rates;
      state.ratesAt = cached.at;
    }
  } catch (e) {}

  function normText(s) {
    return String(s || "")
      .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u00A0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function pageTextMap() {
    return {
      "Car rental in Hammamet, Tunisia": "home.hero",
      "JK Car rents cars in Hammamet, Tunisia. Choose your dates and pick-up place to see the available cars and the total price.": "home.lead",
      "JK Car rents cars from Hammamet for trips in Tunisia": "home.featuresTitle",
      "Well maintained vehicles": "home.f1Title",
      "All our cars are well-maintained and regularly serviced, ensuring safe and smooth driving.": "home.f1Body",
      "Easy online booking": "home.f2Title",
      "Book your car in minutes with our user-friendly online platform. Fast, simple, and convenient!": "home.f2Body",
      "Affordable pricing": "home.f3Title",
      "Enjoy competitive rates with no hidden fees. Rent the perfect car without breaking the bank.": "home.f3Body",
      "Hammamet office hours": "home.f4Title",
      "The Hammamet office is open Monday to Saturday, 8:00 AM to 8:00 PM, and Sunday, 9:00 AM to 6:00 PM. Call +216 22 349 888.": "home.f4Body",
      "Where JK Car operates": "home.areaTitle",
      "JK Car is based at Avenue Habib Bourguiba, Hammamet 8050, Tunisia. The search form offers pick-up in Hammamet, at Enfidha-Hammamet Airport, Tunis-Carthage Airport, and Monastir Airport, and in Tunis, Sousse, Djerba, and Sfax. You can also search other places in Tunisia.": "home.areaBody",
      "Our rental car collection": "home.fleetTitle",
      "View all vehicles": "fleet.viewAll",
      "Rent your car in 3 easy steps": "home.stepsTitle",
      "Choose your car": "home.step1Title",
      "Browse our wide selection of vehicles, from compact city cars to spacious SUVs. Pick the perfect ride that suits your needs.": "home.step1Body",
      "Book online": "home.step2Title",
      "Reserve your car in just a few clicks with our user-friendly booking system. Select your dates, and locations, and confirm your reservation instantly.": "home.step2Body",
      "Pick up & drive": "home.step3Title",
      "Head to the nearest pickup location and grab your keys. Enjoy a smooth ride through the city with our reliable and well-maintained vehicles.": "home.step3Body",
      "What documents do I need to rent a car?": "faq.q1",
      "You need a valid driver’s license and a valid ID. Please bring both when you pick up the car, and have your license number ready when you book.": "faq.a1",
      "How do I book a car?": "faq.q2",
      "You book with the search box on the homepage. Choose your pick-up and return places in Tunisia, then your dates and times. You will see the cars available for that period with the total price. Pick your car and confirm your reservation with us.": "faq.a2",
      "Can I return the car at a different place?": "faq.q3",
      'Yes. You can return the car at a different place in Tunisia. In the search box, untick “Return the car at the same location” and choose another return place.': "faq.a3",
      "How is the rental price calculated?": "faq.q4",
      "The rental price is the daily price of the car multiplied by the number of rental days, counting the pick-up day and the return day. The minimum rental is 2 days. The total for your dates is shown with each available car.": "faq.a4",
      "What is the minimum rental period?": "faq.q18",
      "The minimum rental is 2 days. The rental price counts the pick-up day and the return day.": "faq.a18",
      "Are your cars manual or automatic?": "faq.q5",
      "Every car in the JK Car fleet has a manual gearbox.": "faq.a5",
      "Why does a car show as not available?": "faq.q6",
      "A car shows as not available when it is already booked for part of the dates you selected. Try other dates, or choose one of the other cars available for your period.": "faq.a6",
      "Insurance, extra drivers or travelling abroad?": "faq.q7",
      "These conditions depend on the car and the rental. Contact us before you book and we will confirm everything for your dates.": "faq.a7",
      "A valid driving licence is required to rent a car.": "car.licenceRule",
      "Full payment is due at booking.": "car.payRule",
      "Terms & conditions": "terms.title",
      "Last updated: 25 December 2026": "terms.updated",
      "Introduction": "terms.introTitle",
      "These terms apply to car rental bookings with JK Car in Hammamet, Tunisia. JK Car is at Avenue Habib Bourguiba, Hammamet 8050, Tunisia.": "terms.intro",
      "Booking": "terms.bookingTitle",
      "You book with the search box on the homepage. Choose your pick-up and return places in Tunisia, then your dates and times.": "terms.booking",
      "The minimum rental is 2 days. The rental price is the daily price of the car multiplied by the number of rental days, counting the pick-up day and the return day.": "terms.price",
      "Full payment is due at booking.": "terms.pay",
      "Driver": "terms.driverTitle",
      "A valid driving licence is required to rent a car.": "terms.licence",
      "You also need a valid ID. Bring both when you pick up the car.": "terms.id",
      "Pickup and return": "terms.pickupTitle",
      "You can pick up a JK Car rental at places listed in the search box, including Hammamet, Enfidha-Hammamet Airport, and Tunis-Carthage Airport.": "terms.pickup",
      "You can return the car at a different place in Tunisia.": "terms.return",
      "Every car in the JK Car fleet has a manual gearbox.": "terms.gearbox",
      "Insurance": "terms.insuranceTitle",
      "All rentals include basic insurance, covering third-party liability.": "terms.insurance",
      "Optional coverage, such as Collision Damage Waiver (CDW) and Personal Accident Insurance (PAI), can be purchased at an additional cost.": "terms.cover",
      "In the event of an accident, the renter may be liable for an excess fee unless additional coverage has been purchased.": "terms.excess",
      "Cancellation": "terms.cancelTitle",
      "Cancellations made at least 24 hours before the pick-up time are eligible for a full refund.": "terms.cancelFree",
      "If the cancellation is made less than 24 hours before the pick-up time, a one-day rental fee will be charged.": "terms.cancelLate",
      "Failure to collect the car without prior notification will result in the full booking fee being charged.": "terms.noShow",
      "Deposit and fuel": "terms.depositTitle",
      "JK Car does not publish a deposit amount on this website. Contact JK Car before you book to confirm the deposit.": "terms.deposit",
      "JK Car does not publish a fuel policy on this website. Ask the agency at pickup how the car should be returned.": "terms.fuel",
      "Other drivers and travel outside Tunisia": "terms.otherTitle",
      "An extra driver depends on the car and the rental. Contact JK Car before you book and confirm whether another driver can be added for your dates.": "terms.extra",
      "JK Car does not publish a rule that allows or refuses a trip to Libya. Travel outside Tunisia depends on the car and the rental. Contact JK Car before you book and ask for your dates.": "terms.abroad",
      "Contact": "terms.contactTitle",
      "Call +216 22 349 888 or email contact@carrentalhammamet.com. The office is open Monday to Saturday, 8:00 AM to 8:00 PM, and Sunday, 9:00 AM to 6:00 PM.": "terms.contact",
      "Privacy policy": "privacy.title",
      "Last updated: 25 December 2026": "privacy.updated",
      "Information you give JK Car": "privacy.collectTitle",
      "The booking form asks for your full name, email, WhatsApp number, nationality, date of birth, and ID or passport number. A car booking also asks for your driving licence number.": "privacy.booking",
      "The contact form asks for your name, email address, phone number, and message.": "privacy.contactForm",
      "The newsletter form asks for an email address.": "privacy.newsletter",
      "How JK Car uses this information": "privacy.useTitle",
      "JK Car uses booking details to confirm the reservation and to contact you about the pickup, the return, or the booking.": "privacy.use",
      "Questions about your information": "privacy.askTitle",
      "To ask about information you sent to JK Car, call +216 22 349 888 or email contact@carrentalhammamet.com. The office is at Avenue Habib Bourguiba, Hammamet 8050, Tunisia.": "privacy.ask",
      "Review your quote, enter your details and confirm. Full payment is due at booking.": "booking.lead",
      "Where can I pick up a JK Car rental?": "faq.q17",
      "You can pick up a JK Car rental at places listed in the search box, including Hammamet, Enfidha-Hammamet Airport, and Tunis-Carthage Airport.": "faq.a17",
      "Can I pick up the car at Enfidha-Hammamet or Tunis-Carthage airport?": "faq.q8",
      "Yes. You can pick up the car at Enfidha-Hammamet Airport or Tunis-Carthage Airport. The search box lists those airports, with Hammamet and other places in Tunisia. Choose the airport, your dates, and the car. Airport transfers are a separate JK Car service with fixed prices.": "faq.a8",
      "Can I take the rental car to Libya?": "faq.q9",
      "JK Car does not publish a rule that allows or refuses a trip to Libya. Travel outside Tunisia depends on the car and the rental. Contact JK Car before you book and ask for your dates.": "faq.a9",
      "Is insurance included?": "faq.q10",
      "Every rental includes basic insurance covering third-party liability, according to the car pages. Optional cover, such as a collision damage waiver or personal accident insurance, can be added at an extra cost. Confirm the cover for your car before you book.": "faq.a10",
      "What deposit do you take?": "faq.q11",
      "Full payment is due at booking. JK Car does not publish a deposit amount on this website. Contact JK Car before you book to confirm the deposit.": "faq.a11",
      "What is the fuel policy?": "faq.q12",
      "JK Car does not publish a fuel policy on this website. Ask the agency at pickup how the car should be returned.": "faq.a12",
      "What is the minimum driver age?": "faq.q13",
      "You need a valid driving licence. That is the driver requirement.": "faq.a13",
      "Can someone else drive the car?": "faq.q14",
      "An extra driver depends on the car and the rental. Contact JK Car before you book and confirm whether another driver can be added for your dates.": "faq.a14",
      "Are cars available in every season?": "faq.q15",
      "A car is available when it is free for the dates you choose. A car shows as not available when it is already booked for part of those dates. The website does not publish a separate seasonal rule. Search your dates to see which cars are free.": "faq.a15",
      "What are the office hours in Hammamet?": "faq.q16",
      "JK Car in Hammamet is open Monday to Saturday, 8:00 AM to 8:00 PM, and Sunday, 9:00 AM to 6:00 PM. The office is at Avenue Habib Bourguiba, Hammamet 8050, Tunisia.": "faq.a16",
      "Is it safe to drive in Tunisia as a tourist?": "faq.qt1",
      "Many visitors drive in Tunisia, including around Hammamet. Town traffic can be busy, and driving at night outside towns needs extra care. Use normal caution, follow local rules, and check your government’s current travel advice.": "faq.at1",
      "Do I need an international driving permit?": "faq.qt2",
      "Bring your national driving licence and a passport or ID. An international driving permit is recommended for visitors, especially if the licence is not in French or Arabic.": "faq.at2",
      "Which side of the road do they drive on in Tunisia?": "faq.qt3",
      "Tunisia uses right-hand traffic. Drive on the right and overtake on the left.": "faq.at3",
      "Are toll roads common in Tunisia?": "faq.qt4",
      "Some motorways in Tunisia are toll roads, including main autoroutes. Many other roads have no toll. Carry cash, because not every booth takes cards.": "faq.at4",
      "Can I drive a rental car to nearby countries?": "faq.qt5",
      "Do not assume a rental car can leave Tunisia. Crossing into Libya, Algeria, or another country depends on written permission from the rental company. JK Car has not published that permission, so ask before you plan a border crossing.": "faq.at5",
      "Where can I buy fuel, and how do I pay?": "faq.qt6",
      "Fuel stations are common in towns and on main roads, and less frequent on remote desert routes. Fill up before long desert drives. Cash is widely used, and card payment is not guaranteed at every station.": "faq.at6",
      "What speed limits and traffic rules apply to foreign drivers?": "faq.qt7",
      "Foreign visitors follow the same road rules as local drivers. Commonly published limits are 50 km/h in built-up areas, 90 km/h on many open roads, and 110 km/h on motorways. Always follow the posted signs. Wear seat belts and do not use a handheld phone while driving.": "faq.at7",
      "When is the best time to visit, and what are the roads like?": "faq.qt8",
      "Spring and autumn are popular for driving, with milder weather than midsummer. July and August are hot, especially inland and in the south. Main roads around Hammamet are generally paved. Desert and mountain roads can be narrower or rougher, so check the route before you go.": "faq.at8",
      "Are there areas I should avoid driving?": "faq.qt9",
      "Check your government’s current travel advice before you drive. Border areas, including the Libya border region, have been subject to restrictions. Do not enter a zone that advice marks as restricted.": "faq.at9",
      "Frequently asked questions": "faq.pageTitle",
      "See all car rental questions": "faq.more",
      "Renting from JK Car in Hammamet": "faq.jkTitle",
      "Driving in Tunisia as a visitor": "faq.tnTitle",
      "These answers are general information about driving in Tunisia. They are not JK Car rental rules.": "faq.tnLead",
      "About JK Car": "about.hero",
      "JK Car is a car rental agency founded in Hammamet, Tunisia. The agency rents cars, arranges airport transfers, and offers excursions from Hammamet.": "about.lead",
      "Office in Tunisia": "about.years",
      "Rental fleet": "about.fleet",
      Transfers: "about.clients",
      Excursions: "about.destinations",
      "Our Story": "about.storyTitle",
      "We understand that exploring Tunisia requires reliable transportation and expert guidance. That's why we've built a company that combines cutting-edge technology with traditional Tunisian hospitality, offering both modern vehicles and authentic cultural experiences.": "about.storyBody",
      "Our mission": "about.missionTitle",
      "Our mission is simple: to provide transparent, affordable, and exceptional service that makes your journey through Tunisia unforgettable. From the Mediterranean coast to the Sahara Desert, we're with you every mile of the way.": "about.missionBody",
      "Our Values": "about.valuesTitle",
      "The principles that guide everything we do.": "about.valuesLead",
      "Trust & Safety:": "about.v1Title",
      "Your safety is our top priority. All vehicles undergo rigorous maintenance checks.": "about.v1Body",
      "Excellence:": "about.v2Title",
      "We strive for excellence in every aspect of our service delivery.": "about.v2Body",
      "Customer First:": "about.v3Title",
      "Your satisfaction drives everything we do. We go the extra mile for you.": "about.v3Body",
      "Innovation:": "about.v4Title",
      "Embracing technology to provide seamless booking and rental experiences.": "about.v4Body",
      "Pickup places": "about.coverageTitle",
      "The search form accepts pick-up places across Tunisia. The office is in Hammamet.": "about.coverageLead",
      "Rental cars in Hammamet": "fleet.hero",
      "Daily prices in Tunisian dinars for every car in the Hammamet fleet.": "fleet.lead",
      Cars: "fleet.hero",
      Excursions: "excursions.hero",
      "Explore the rich heritage and stunning landscapes of Tunisia with our curated excursions.": "excursions.lead",
      Destination: "tour.meta.destination",
      Duration: "tour.meta.duration",
      Group: "tour.meta.group",
      "Full Day": "tour.fullDay",
      "Half Day": "tour.halfDay",
      "1-7 persons": "tour.groupSize",
      "1-3 persons": "tour.persons13",
      "4-7 persons": "tour.persons47",
      Highlights: "tour.highlights",
      "What's included": "tour.included",
      "You may also like": "tour.alsoLike",
      Transportation: "tour.inc.transport",
      "Museum Entrance": "tour.inc.museum",
      "Entrance Fees": "tour.inc.fees",
      "Entrance Ticket": "tour.inc.ticket",
      "Tunis Medina & Carthage Heritage Tour": "tour.tunis-medina-carthage-heritage-tour.title",
      "Explore the historic heart of Tunisia through the UNESCO-listed Medina of Tunis and the ancient ruins of Carthage.": "tour.tunis-medina-carthage-heritage-tour.description",
      "Tunis & Carthage": "tour.tunis-medina-carthage-heritage-tour.destination",
      "UNESCO World Heritage Medina": "tour.tunis-medina-carthage-heritage-tour.h1",
      "Ancient Carthage Ruins": "tour.tunis-medina-carthage-heritage-tour.h2",
      "Bardo Museum Visit": "tour.tunis-medina-carthage-heritage-tour.h3",
      "Sousse City & Medina": "tour.sousse-city-medina.title",
      "Discover Sousse: wander through its historic medina and visit the old palace.": "tour.sousse-city-medina.description",
      "Sousse Palace": "tour.sousse-city-medina.h1",
      Medina: "tour.sousse-city-medina.h2",
      "Sousse & Monastir": "tour.sousse-monastir.title",
      "Discover the charming city of Monastir, known for its beautiful beaches and historic sites.": "tour.sousse-monastir.description",
      "Sousse/Monastir": "tour.sousse-monastir.destination",
      "Kairouan & El Jem Colosseum": "tour.kairouan-el-jem-colosseum.title",
      "Visit the holy city of Kairouan and the impressive Roman amphitheater of El Jem, both UNESCO World Heritage sites.": "tour.kairouan-el-jem-colosseum.description",
      "Kairouan & El Jem": "tour.kairouan-el-jem-colosseum.destination",
      "Great Mosque of Kairouan": "tour.kairouan-el-jem-colosseum.h1",
      "El Jem Roman Amphitheater": "tour.kairouan-el-jem-colosseum.h2",
      "Traditional Carpet Workshops": "tour.kairouan-el-jem-colosseum.h3",
      "Local Market Experience": "tour.kairouan-el-jem-colosseum.h4",
      "Dougga Roman Ruins Exploration": "tour.dougga-roman-ruins-exploration.title",
      "Step back in time at Tunisia's best-preserved Roman city, featuring temples, theaters, and stunning mosaics.": "tour.dougga-roman-ruins-exploration.description",
      "Capitol Temple": "tour.dougga-roman-ruins-exploration.h1",
      "Roman Theater": "tour.dougga-roman-ruins-exploration.h2",
      "Ancient Mosaics": "tour.dougga-roman-ruins-exploration.h3",
      "Panoramic Valley Views": "tour.dougga-roman-ruins-exploration.h4",
      "Friguia Zoo Park": "tour.friguia-zoo-park.title",
      "Visit the Friguia Zoo Park, one of the largest zoos in Tunisia, and see a variety of animals from around the world.": "tour.friguia-zoo-park.description",
      "Zoo Park": "tour.friguia-zoo-park.h1",
      "Animal Shows": "tour.friguia-zoo-park.h2",
      "Interactive Exhibits": "tour.friguia-zoo-park.h3",
      Playgrounds: "tour.friguia-zoo-park.h4",
      "Airport transfers from Enfidha-Hammamet and Tunis-Carthage": "transfers.hero",
      "Fixed-price transfers to Hammamet from Enfidha-Hammamet airport and Tunis-Carthage airport. Monastir transfers are also available.": "transfers.lead",
      "Our transfer rates": "transfers.ratesTitle",
      "Tunis-Carthage Airport": "transfers.tunis",
      "Enfidha-Hammamet Airport": "transfers.enfidha",
      "Monastir Airport": "transfers.monastir",
      "Office hours": "transfers.f1Title",
      "Monday to Saturday 8:00 AM to 8:00 PM, Sunday 9:00 AM to 6:00 PM": "transfers.f1Body",
      "Pickup guarantee": "transfers.f2Body",
      "On-time service": "transfers.f3Body",
      "Get in Touch": "contact.hero",
      "Have questions? We'd love to hear from you. Send us a message and we'll respond as soon as possible.": "contact.lead",
      "Contact Information": "contact.infoTitle",
      Phone: "contact.phone",
      Email: "contact.email",
      Address: "contact.address",
      "Business Hours": "contact.hours",
      "Monday - Saturday: 8:00 AM - 8:00 PM": "contact.hoursWeek",
      "Sunday: 9:00 AM - 6:00 PM": "contact.hoursSun",
      "Your Name": "contact.name",
      "Email Address": "contact.emailLabel",
      "Phone number": "contact.phoneLabel",
      Message: "contact.message",
      "Send Message": "contact.send",
      "Thank you for your message! We will get back to you soon.": "contact.success",
      "Oops! Something went wrong while submitting the form.": "contact.error",
      "Thank you! Your submission has been received!": "footer.formThanks",
      Seat: "fleet.seat",
      Gearbox: "fleet.gearbox",
      Luggage: "fleet.luggage",
      Manual: "common.manual",
      Automatic: "common.automatic"
    };
  }

  function applyMappedLeaf(el, map) {
    if (!el || el.children.length) return false;
    var raw = el.getAttribute("data-i18n-src");
    if (raw == null) {
      raw = normText(el.textContent);
      el.setAttribute("data-i18n-src", raw);
    } else {
      raw = normText(raw);
    }
    if (!raw) return false;

    var bags = raw.match(/^(\d+)\s+bags$/i);
    if (bags) {
      el.textContent = bags[1] + " " + t("fleet.bags");
      return true;
    }

    if (/^Sedan for 1-3\./i.test(raw) || el.getAttribute("data-i18n-key") === "transfers.rateNote") {
      el.setAttribute("data-i18n-key", "transfers.rateNote");
      el.textContent = t("transfers.rateNote", { amount: money(60) });
      return true;
    }

    var key = map[raw];
    if (!key) return false;
    el.textContent = t(key);
    return true;
  }

  function applyStaticText() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (!key) return;
      var val = t(key);
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        if (el.hasAttribute("data-i18n-placeholder")) el.placeholder = val;
        else el.value = val;
      } else {
        el.textContent = val;
      }
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-placeholder");
      if (key) el.placeholder = t(key);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      if (key) el.setAttribute("aria-label", t(key));
    });

    var navMap = {
      Home: "nav.home",
      About: "nav.about",
      Fleet: "nav.fleet",
      Cars: "nav.fleet",
      Excursions: "nav.excursions",
      "Airport Transfers": "nav.transfers",
      Contact: "nav.contact",
      FAQs: "nav.faqs",
      "Terms & Conditions": "nav.terms",
      "Privacy Policy": "nav.privacy",
      Pages: "footer.pages",
      "Subscribe to our newsletter": "footer.subscribe",
      "Subscribe!": "footer.subscribeBtn",
      "Enter your email address": "footer.emailPlaceholder"
    };
    document.querySelectorAll(".nav-link, .footer-link, .footer-title, .footer-subscribe-wrap h2, .footer-form input[type=submit], .footer-form-wrap input[type=submit], input.button-submit").forEach(function (el) {
      var fromDom = el.tagName === "INPUT" ? (el.value || "") : (el.textContent || "");
      var raw = normText(el.getAttribute("data-i18n-src") || fromDom);
      if (!el.getAttribute("data-i18n-src")) el.setAttribute("data-i18n-src", raw);
      var key = navMap[normText(el.getAttribute("data-i18n-src"))] || navMap[raw];
      if (key) {
        if (el.tagName === "INPUT") el.value = t(key);
        else el.textContent = t(key);
      }
    });
    document.querySelectorAll(".footer-form input[type=email], .footer-form-wrap input[type=email], input.w-input[placeholder], textarea.w-input[placeholder], textarea[placeholder]").forEach(function (el) {
      if (!el.getAttribute("data-i18n-ph-src")) el.setAttribute("data-i18n-ph-src", el.placeholder || "");
      var ph = normText(el.getAttribute("data-i18n-ph-src"));
      if (ph === "Enter your email address") el.placeholder = t("footer.emailPlaceholder");
      if (ph === "Tell us how we can help you...") el.placeholder = t("contact.messagePh");
    });

    var map = pageTextMap();
    var contentSel = [
      "h1", "h2", "h3", "h4", "h5", "p", "label",
      ".hero-bg-title", ".feature-title", ".step-title", ".accordion-title",
      ".car-hero-title", ".car-detail-title", ".car-detail-description", ".car-title",
      ".jk-hero-lead", ".jk-section-lead", ".mission-title", ".heading-lg", ".heading-h5",
      ".text-small", ".car-meta-value", ".car-category-text", ".button-icon-text",
      ".contaact-meta-title", ".value-list-title",
      ".success-message div", ".error-message div",
      "input[type=submit].w-button"
    ].join(",");

    document.querySelectorAll(contentSel).forEach(function (el) {
      if (el.closest(".nav-menu, .footer-link-wrap, .jk-locale-bar, script, style")) return;
      if (el.matches("h2.no-margin-bottom") && normText(el.getAttribute("data-i18n-src") || el.textContent) === "FAQs") {
        if (!el.getAttribute("data-i18n-src")) el.setAttribute("data-i18n-src", "FAQs");
        el.textContent = t("home.faqTitle");
        return;
      }
      if (el.tagName === "INPUT") {
        var rawBtn = normText(el.getAttribute("data-i18n-src") || el.value || "");
        if (!el.getAttribute("data-i18n-src")) el.setAttribute("data-i18n-src", rawBtn);
        if (map[rawBtn]) el.value = t(map[rawBtn]);
        if (el.getAttribute("data-wait")) {
          if (!el.getAttribute("data-i18n-wait-src")) el.setAttribute("data-i18n-wait-src", el.getAttribute("data-wait"));
          if (normText(el.getAttribute("data-i18n-wait-src")) === "Please wait...") {
            el.setAttribute("data-wait", t("contact.wait"));
          }
        }
        return;
      }
      applyMappedLeaf(el, map);
    });

    // About values: <li><span class="value-list-title">…</span> body</li>
    document.querySelectorAll("li.value-list-item").forEach(function (li) {
      var titleEl = li.querySelector(".value-list-title");
      if (!titleEl) return;
      var titleSrc = normText(titleEl.getAttribute("data-i18n-src") || titleEl.textContent);
      if (!titleEl.getAttribute("data-i18n-src")) titleEl.setAttribute("data-i18n-src", titleSrc);
      var titleKey = map[titleSrc];
      var bodyKey =
        titleSrc.indexOf("Trust") === 0 ? "about.v1Body" :
        titleSrc.indexOf("Excellence") === 0 ? "about.v2Body" :
        titleSrc.indexOf("Customer") === 0 ? "about.v3Body" :
        titleSrc.indexOf("Innovation") === 0 ? "about.v4Body" : null;
      if (!titleKey || !bodyKey) return;
      li.innerHTML = "";
      var span = document.createElement("span");
      span.className = "value-list-title";
      span.setAttribute("data-i18n-src", titleSrc);
      span.textContent = t(titleKey);
      li.appendChild(span);
      li.appendChild(document.createTextNode(" " + t(bodyKey)));
    });

    // Sousse destination place name only (keep as-is if already proper noun key missing)
    document.querySelectorAll(".car-meta-value, .car-category-text").forEach(function (el) {
      var raw = normText(el.getAttribute("data-i18n-src") || "");
      if (raw === "Sousse") el.textContent = t("tour.sousse-city-medina.destination");
      if (raw === "Dougga") el.textContent = t("tour.dougga-roman-ruins-exploration.destination");
      if (raw === "Friguia Zoo Park") el.textContent = t("tour.friguia-zoo-park.destination");
    });
  }

  function applyPrices() {
    document.querySelectorAll("[data-tnd]").forEach(function (el) {
      var n = Number(el.getAttribute("data-tnd"));
      if (!isFinite(n)) return;
      var suffix = el.getAttribute("data-tnd-suffix") || "";
      var prefix = el.getAttribute("data-tnd-prefix") || "";
      el.textContent = prefix + money(n) + suffix;
    });

    document.querySelectorAll(".car-rent-price, .jk-tour-price h2, .jk-rate .car-rent-price, h2.car-price").forEach(function (el) {
      if (el.hasAttribute("data-tnd")) return;
      var m = String(el.textContent || "").match(/(\d+(?:[.,]\d+)?)\s*DT/i);
      if (!m) return;
      el.setAttribute("data-tnd", m[1].replace(",", "."));
      el.textContent = money(el.getAttribute("data-tnd"));
    });
    document.querySelectorAll(".car-rent-text").forEach(function (el) {
      var src = normText(el.getAttribute("data-i18n-src") || el.textContent || "");
      if (!el.getAttribute("data-i18n-src")) el.setAttribute("data-i18n-src", src);
      if (/per day/i.test(src)) el.textContent = t("money.perDay");
      else if (/per group/i.test(src)) el.textContent = t("money.perGroup");
      else if (/per transfer/i.test(src)) el.textContent = t("money.perTransfer");
    });

    document.querySelectorAll("[data-i18n-key='transfers.rateNote']").forEach(function (el) {
      el.textContent = t("transfers.rateNote", { amount: money(60) });
    });
  }

  function refresh() {
    applyStaticText();
    applyPrices();
    emit();
  }

  async function setLang(code) {
    if (!LANGS.some(function (l) { return l.code === code; })) return;
    if (window.JKCAR_FORCE_LANG) return;
    try {
      var url = new URL(location.href);
      url.searchParams.delete("lang");
      if (code === "fr" && !langFromPath()) {
        url.pathname = frenchPath(url.pathname);
        location.assign(url.pathname + url.search + url.hash);
        return;
      }
      if (code !== "fr" && langFromPath()) {
        url.pathname = englishPath(url.pathname);
        if (code !== "en") url.searchParams.set("lang", code);
        location.assign(url.pathname + url.search + url.hash);
        return;
      }
    } catch (e) {}
    state.lang = code;
    try { localStorage.setItem(STORAGE_LANG, code); } catch (e) {}
    syncLangUrl(code);
    await loadDict(code);
    refresh();
  }

  async function setCurrency(code) {
    if (!CURRENCIES.some(function (c) { return c.code === code; })) return;
    state.currency = code;
    try { localStorage.setItem(STORAGE_CUR, code); } catch (e) {}
    if (code !== "TND") await loadRates(false);
    refresh();
  }

  async function boot() {
    if (!window.JKCAR_FORCE_LANG && state.lang === "fr" && !langFromPath()) {
      try {
        var frenchUrl = new URL(location.href);
        frenchUrl.pathname = frenchPath(frenchUrl.pathname);
        frenchUrl.searchParams.delete("lang");
        location.replace(frenchUrl.pathname + frenchUrl.search + frenchUrl.hash);
        return;
      } catch (e) {}
    }
    await Promise.all([loadDict(state.lang), loadRates(false)]);
    state.ready = true;
    if (!window.JKCAR_FORCE_LANG) {
      try { localStorage.setItem(STORAGE_LANG, state.lang); } catch (e) {}
      syncLangUrl(state.lang);
    }
    refresh();
  }

  window.JKCAR = window.JKCAR || {};
  Object.assign(window.JKCAR, {
    LANGS: LANGS,
    CURRENCIES: CURRENCIES,
    t: t,
    money: money,
    convertFromTnd: convertFromTnd,
    ceilTo5: ceilTo5,
    curSymbol: curSymbol,
    getLang: function () { return state.lang; },
    getCurrency: function () { return state.currency; },
    getRates: function () { return Object.assign({}, state.rates); },
    setLang: setLang,
    pageUrl: pageUrl,
    setCurrency: setCurrency,
    refreshLocale: refresh,
    ready: function () { return state.ready; },
    whenReady: function (cb) {
      if (state.ready) cb();
      else document.addEventListener("jkcar:locale", function onFirst() {
        document.removeEventListener("jkcar:locale", onFirst);
        cb();
      });
    }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
