"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const ORIGIN = "https://www.carrentalhammamet.com";

const PAGE_META = {
  "/": {
    title: "Location de voiture à Hammamet | JK Car",
    description: "Louez une voiture à Hammamet, en Tunisie, avec JK Car. Consultez la flotte, réservez en ligne et organisez la prise en charge à Hammamet ou à l'aéroport d'Enfidha-Hammamet."
  },
  "/car/": {
    title: "Voitures de location à Hammamet | JK Car",
    description: "Voyez la flotte JK Car à louer à Hammamet, en Tunisie. Comparez les voitures manuelles, les prix journaliers en dinars tunisiens, les places et les bagages."
  },
  "/airport-transfers/": {
    title: "Transferts Enfidha-Hammamet et Tunis-Carthage | JK Car",
    description: "Réservez un transfert JK Car vers Hammamet depuis Enfidha-Hammamet, Tunis-Carthage et Monastir, à prix fixe."
  },
  "/about/": {
    title: "À propos de JK Car | Location de voiture à Hammamet",
    description: "JK Car est une agence de location de voiture fondée à Hammamet, en Tunisie."
  },
  "/contact/": {
    title: "Contact JK Car | Location de voiture à Hammamet",
    description: "Contactez JK Car à Hammamet pour une location de voiture, un transfert aéroport ou une excursion."
  },
  "/faqs/": {
    title: "Questions fréquentes | Location de voiture à Hammamet",
    description: "Réponses sur la location de voiture à Hammamet avec JK Car."
  },
  "/excursions/": {
    title: "Excursions depuis Hammamet | JK Car",
    description: "Excursions JK Car depuis Hammamet en Tunisie."
  },
  "/terms-conditions/": {
    title: "Conditions de location | JK Car",
    description: "Conditions de location JK Car à Hammamet : réservation, permis, paiement, assurance et annulation."
  },
  "/privacy-policy/": {
    title: "Politique de confidentialité | JK Car",
    description: "Comment JK Car utilise les informations de réservation, de contact et du site à Hammamet, en Tunisie."
  }
};

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
}

function extractPairs(source, startMarker) {
  const start = source.indexOf(startMarker);
  if (start < 0) return [];
  const slice = source.slice(start, start + 20000);
  const end = slice.indexOf("};");
  const body = end > 0 ? slice.slice(0, end) : slice;
  const pairs = [];
  const re = /(?:"((?:\\.|[^"\\])*)"|([A-Za-z][A-Za-z0-9]*))\s*:\s*"([^"]+)"/g;
  let match;
  while ((match = re.exec(body))) {
    pairs.push([match[1] != null ? match[1].replace(/\\"/g, '"') : match[2], match[3]]);
  }
  return pairs;
}

let phraseCache = null;

function phraseMap() {
  if (phraseCache) return phraseCache;
  const en = readJson("assets/jkcar/locales/en.json");
  const fr = readJson("assets/jkcar/locales/fr.json");
  const i18n = fs.readFileSync(path.join(ROOT, "assets", "jkcar", "i18n.js"), "utf8");
  const map = new Map();

  Object.keys(en).forEach(function (key) {
    if (typeof en[key] === "string" && typeof fr[key] === "string" && en[key] !== fr[key]) {
      map.set(en[key], fr[key]);
    }
  });

  extractPairs(i18n, "function pageTextMap").forEach(function (pair) {
    if (fr[pair[1]]) map.set(pair[0], fr[pair[1]]);
  });
  extractPairs(i18n, "var navMap").forEach(function (pair) {
    if (fr[pair[1]]) map.set(pair[0], fr[pair[1]]);
  });

  map.set("/Per day", fr["money.perDay"] || "/Par jour");
  map.set("Per day", "Par jour");
  map.set("Manual", fr["common.manual"] || "Manuelle");
  map.set("Automatic", fr["common.automatic"] || "Automatique");
  map.set("Petrol", fr["common.petrol"] || "Essence");
  map.set("See all our cars", "Voir toutes nos voitures");
  map.set("No cars available at the moment.", "Aucune voiture disponible pour le moment.");
  map.set("Airport transfers", "Transferts aéroport");
  map.set("Rental terms", "Conditions de location");
  map.set("Privacy policy", "Politique de confidentialité");
  map.set("JK Car rental fleet in Hammamet", "Flotte de location JK Car à Hammamet");
  map.set("JK Car is a car rental agency in Hammamet, Tunisia.", "JK Car est une agence de location de voiture à Hammamet, en Tunisie.");
  map.set("Airport transfers from Enfidha-Hammamet, Tunis-Carthage, and Monastir", "Transferts aéroport depuis Enfidha-Hammamet, Tunis-Carthage et Monastir");
  map.set("Airport transfer", "Transfert aéroport");
  map.set("Tunis-Carthage Airport transfer", "Transfert aéroport Tunis-Carthage");
  map.set("Enfidha-Hammamet Airport transfer", "Transfert aéroport Enfidha-Hammamet");
  map.set("Monastir Airport transfer", "Transfert aéroport Monastir");
  map.set("Sedan for 1-3. 7 seats (+60 DT) from 4. 2 Sedans from 7.", fr["transfers.rateNote"] ? fr["transfers.rateNote"].replace("{amount}", "60 DT") : "Berline pour 1-3. 7 places (+60 DT) à partir de 4. 2 berlines à partir de 7.");
  map.set("Seats", "Places");
  map.set("Gearbox", "Boîte");
  map.set("Luggage", "Bagages");
  map.set("Fuel", "Carburant");
  map.set("Home", fr["nav.home"] || "Accueil");
  map.set("About", fr["nav.about"] || "À propos");
  map.set("Cars", fr["nav.fleet"] || "Flotte");
  map.set("FAQs", fr["nav.faqs"] || "FAQ");
  map.set("Contact", fr["nav.contact"] || "Contact");
  map.set("Excursions", fr["nav.excursions"] || "Excursions");

  phraseCache = Array.from(map.entries()).sort(function (a, b) { return b[0].length - a[0].length; });
  return phraseCache;
}

function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
  });
}

function translateText(html) {
  let out = html;
  phraseMap().forEach(function (pair) {
    const from = pair[0];
    const to = pair[1];
    if (!from || from === to) return;
    out = out.split(">" + from + "<").join(">" + to + "<");
    const escapedFrom = esc(from);
    const escapedTo = esc(to);
    if (escapedFrom !== from) out = out.split(">" + escapedFrom + "<").join(">" + escapedTo + "<");
  });
  out = out.replace(/>(\d+) bags</g, ">$1 " + (readJson("assets/jkcar/locales/fr.json")["fleet.bags"] || "valises") + "<");
  return out;
}

function frenchPath(englishPath) {
  if (!englishPath || englishPath === "/") return "/fr/";
  return "/fr" + (englishPath.endsWith("/") ? englishPath : englishPath + "/");
}

function absolutize(html) {
  return html
    .replace(/(href|src|action)="\.\.\/\.\.\//g, '$1="/')
    .replace(/(href|src|action)="\.\.\//g, '$1="/')
    .replace(/(href|src|action)="\.\//g, '$1="/');
}

function prefixFrenchLinks(html) {
  return html.replace(/\b(href|action)="(\/[^"]*)"/g, function (full, attr, href) {
    if (href.indexOf("//") === 0) return full;
    if (href === "/fr" || href.indexOf("/fr/") === 0) return full;
    if (href.indexOf("/assets/") === 0 || href.indexOf("/api/") === 0) return full;
    const pathOnly = href.split("?")[0].split("#")[0];
    if (/\.[a-z0-9]+$/i.test(pathOnly)) return full;
    if (href === "/") return attr + '="/fr/"';
    return attr + '="/fr' + href + '"';
  });
}

function hreflangBlock(englishPath) {
  const en = ORIGIN + englishPath;
  const fr = ORIGIN + frenchPath(englishPath);
  const others = ["it", "es", "de", "pl", "ar"].map(function (code) {
    return '<link rel="alternate" hreflang="' + code + '" href="' + en + "?lang=" + code + '"/>';
  }).join("");
  return '<link rel="alternate" hreflang="en" href="' + en + '"/>' +
    '<link rel="alternate" hreflang="fr" href="' + fr + '"/>' +
    others +
    '<link rel="alternate" hreflang="x-default" href="' + en + '"/>';
}

function carMeta(html) {
  const slug = (html.match(/data-car-ssr="([^"]+)"/) || [])[1];
  const name = (html.match(/<h1 class="car-detail-title" data-car="name">([^<]*)<\/h1>/) || [])[1];
  const price = (html.match(/data-car="price" data-tnd="(\d+)"/) || [])[1];
  if (!slug || !name) return null;
  return {
    title: "Location " + name + " à Hammamet | JK Car",
    description: "Louez la " + name + " à Hammamet avec JK Car" + (price ? ", à partir de " + price + " DT par jour" : "") + "."
  };
}

function replaceMeta(html, attr, key, value) {
  const re = new RegExp("(<meta content=\")[^\"]*(\" " + attr + "=\"" + key + "\"\\s*/>)");
  if (!re.test(html)) return html;
  return html.replace(re, "$1" + esc(value) + "$2");
}

function phraseLookup() {
  const map = new Map(phraseMap());
  return map;
}

function isBusinessIdentity(value) {
  return typeof value === "string" && (value.indexOf("#autorental") >= 0 || value.indexOf("#organization") >= 0);
}

function toFrenchAbsUrl(url) {
  if (typeof url !== "string" || url.indexOf(ORIGIN) !== 0 || isBusinessIdentity(url)) return url;
  const rest = url.slice(ORIGIN.length);
  if (!rest || rest === "/") return ORIGIN + "/fr/";
  if (rest === "/fr" || rest.indexOf("/fr/") === 0) return url;
  const hashAt = rest.indexOf("#");
  const pathPart = hashAt >= 0 ? rest.slice(0, hashAt) : rest;
  const frag = hashAt >= 0 ? rest.slice(hashAt) : "";
  if (!pathPart || pathPart === "/") return ORIGIN + "/fr/" + frag;
  return ORIGIN + "/fr" + pathPart + frag;
}

function localizeJsonValue(value, key, parentType, phrases) {
  if (Array.isArray(value)) {
    return value.map(function (item) { return localizeJsonValue(item, key, parentType, phrases); });
  }
  if (value && typeof value === "object") {
    const type = value["@type"];
    const out = {};
    Object.keys(value).forEach(function (childKey) {
      out[childKey] = localizeJsonValue(value[childKey], childKey, type, phrases);
    });
    return out;
  }
  if (typeof value !== "string") return value;
  const businessParent = parentType === "AutoRental" || parentType === "LocalBusiness" || parentType === "Organization" ||
    (Array.isArray(parentType) && parentType.indexOf("AutoRental") >= 0);
  if ((key === "url" || key === "@id" || key === "item" || key === "image" || key === "logo") && value.indexOf(ORIGIN) === 0) {
    if (businessParent && (key === "url" || key === "@id")) return value;
    if (key === "image" || key === "logo") return value;
    return toFrenchAbsUrl(value);
  }
  return phrases.get(value) || value;
}

function localizeJsonLd(html) {
  const phrases = phraseLookup();
  return html.replace(/<script type="application\/ld\+json"([^>]*)>([\s\S]*?)<\/script>/g, function (full, attrs, json) {
    try {
      const localized = localizeJsonValue(JSON.parse(json), "", null, phrases);
      return '<script type="application/ld+json"' + attrs + ">" + JSON.stringify(localized).replace(/</g, "\\u003c") + "</script>";
    } catch (e) {
      return full;
    }
  });
}

function toFrenchHtml(html, englishPath) {
  let out = absolutize(html);
  const meta = PAGE_META[englishPath] || carMeta(out);
  if (meta) {
    out = out.replace(/<title>[^<]*<\/title>/, "<title>" + esc(meta.title) + "</title>");
    out = replaceMeta(out, "name", "description", meta.description);
    out = replaceMeta(out, "property", "og:title", meta.title);
    out = replaceMeta(out, "property", "og:description", meta.description);
    out = replaceMeta(out, "name", "twitter:title", meta.title);
    out = replaceMeta(out, "name", "twitter:description", meta.description);
  }
  out = translateText(out);
  out = localizeJsonLd(out);
  out = prefixFrenchLinks(out);
  const frUrl = ORIGIN + frenchPath(englishPath);
  out = out.replace(/<html\b([^>]*)>/, function (full, attrs) {
    if (/\blang="/.test(attrs)) return "<html" + attrs.replace(/\blang="[^"]*"/, 'lang="fr"') + ">";
    return '<html lang="fr"' + attrs + ">";
  });
  if (/rel="canonical"/.test(out)) {
    out = out.replace(/<link rel="canonical" href="[^"]*"\/>/, '<link rel="canonical" href="' + frUrl + '"/>');
  } else {
    out = out.replace("</title>", '</title><link rel="canonical" href="' + frUrl + '"/>');
  }
  out = out.replace(/<link rel="alternate" hreflang="[^"]+" href="[^"]*"\/>/g, "");
  out = out.replace("</title>", "</title>" + hreflangBlock(englishPath));
  out = replaceMeta(out, "property", "og:url", frUrl);
  return out;
}

module.exports = {
  toFrenchHtml: toFrenchHtml,
  frenchPath: frenchPath,
  absolutize: absolutize,
  localizeJsonLd: localizeJsonLd
};
