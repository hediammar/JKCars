"use strict";

const fs = require("fs");
const path = require("path");
const carRender = require("./car-render");
const fleetHtml = require("./fleet-html");
const frHtml = require("./fr-html");

const ROOT = path.join(__dirname, "..");
const CANONICAL_HOST = "www.carrentalhammamet.com";

const STATIC_PAGES = {
  "/about/": "about/index.html",
  "/contact/": "contact/index.html",
  "/faqs/": "faqs/index.html",
  "/excursions/": "excursions/index.html",
  "/excursions/tunis-medina-carthage-heritage-tour/": "excursions/tunis-medina-carthage-heritage-tour/index.html",
  "/excursions/sousse-city-medina/": "excursions/sousse-city-medina/index.html",
  "/excursions/sousse-monastir/": "excursions/sousse-monastir/index.html",
  "/excursions/kairouan-el-jem-colosseum/": "excursions/kairouan-el-jem-colosseum/index.html",
  "/excursions/dougga-roman-ruins-exploration/": "excursions/dougga-roman-ruins-exploration/index.html",
  "/excursions/friguia-zoo-park/": "excursions/friguia-zoo-park/index.html",
  "/airport-transfers/": "airport-transfers/index.html",
  "/terms-conditions/": "terms-conditions/index.html",
  "/privacy-policy/": "privacy-policy/index.html",
  "/search/": "search/index.html",
  "/booking/": "booking/index.html"
};

function siteOrigin(requestUrl) {
  const host = requestUrl.hostname;
  if (host === "carrentalhammamet.com" || host === CANONICAL_HOST) return "https://" + CANONICAL_HOST;
  return requestUrl.origin;
}

function normalizePath(pathname) {
  let value = pathname || "/";
  try { value = decodeURIComponent(value); } catch (e) { /* keep */ }
  if (!value.startsWith("/")) value = "/" + value;
  if (value.length > 1 && !value.endsWith("/")) value += "/";
  return value;
}

function splitLang(pathname) {
  const pathName = normalizePath(pathname);
  if (pathName === "/fr/") return { french: true, englishPath: "/" };
  if (pathName.indexOf("/fr/") === 0) return { french: true, englishPath: pathName.slice(3) || "/" };
  return { french: false, englishPath: pathName };
}

function readPage(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function hreflangTags(pagePath) {
  const base = "https://" + CANONICAL_HOST;
  const canon = base + pagePath;
  const fr = base + frHtml.frenchPath(pagePath);
  const langs = ["en", "fr", "it", "es", "de", "pl", "ar"];
  return langs.map(function (code) {
    const href = code === "en" ? canon : code === "fr" ? fr : canon + "?lang=" + code;
    return '<link rel="alternate" hreflang="' + code + '" href="' + href + '"/>';
  }).join("") + '<link rel="alternate" hreflang="x-default" href="' + canon + '"/>';
}

function applyEnglishHead(html, pagePath) {
  const canon = "https://" + CANONICAL_HOST + pagePath;
  let out = html.replace(/<link rel="alternate" hreflang="[^"]+" href="[^"]*"\/>/g, "");
  if (/rel="canonical"/.test(out)) {
    out = out.replace(/<link rel="canonical" href="[^"]*"\/>/, '<link rel="canonical" href="' + canon + '"/>');
  }
  out = out.replace("</title>", "</title>" + hreflangTags(pagePath));
  return out;
}

async function renderHome(origin) {
  let html = frHtml.absolutize(readPage("templates/home-view.html"));
  html = applyEnglishHead(html, "/");
  try {
    const cars = await carRender.loadActiveCars();
    html = html.replace('<div class="car-mask w-slider-mask" data-jk-fleet-slides></div>', '<div class="car-mask w-slider-mask" data-jk-fleet-slides data-jk-ssr="1">' + fleetHtml.fleetSlidesHtml(cars, origin) + "</div>");
  } catch (e) { /* the browser script can still load the fleet */ }
  return html;
}

async function renderFleet(origin) {
  let html = frHtml.absolutize(readPage("templates/fleet-view.html"));
  html = applyEnglishHead(html, "/car/");
  try {
    const cars = await carRender.loadActiveCars();
    html = html.replace('<div role="list" class="grid-car w-dyn-items" data-jk-fleet-grid></div>', '<div role="list" class="grid-car w-dyn-items" data-jk-fleet-grid data-jk-ssr="1">' + fleetHtml.fleetGridHtml(cars, origin) + "</div>");
    html = html.replace("</head>", '<script type="application/ld+json">' + fleetHtml.fleetListJson(cars) + "</script></head>");
  } catch (e) { /* the browser script can still load the fleet */ }
  return html;
}

function notFound() {
  let html = readPage("404/index.html");
  html = html.replace(/(href|src)="\.\.\//g, '$1="/');
  return { status: 404, html: html, headers: { "Cache-Control": "no-store" } };
}

async function englishHtml(englishPath, requestUrl) {
  const origin = siteOrigin(requestUrl);
  if (englishPath === "/") return { status: 200, html: await renderHome(origin) };
  if (englishPath === "/car/") return { status: 200, html: await renderFleet(origin) };
  const carMatch = englishPath.match(/^\/car\/([a-z0-9]+(?:-[a-z0-9]+)*)\/$/);
  if (carMatch) {
    const carUrl = new URL("/car/" + carMatch[1] + "/", requestUrl.origin);
    requestUrl.searchParams.forEach(function (value, key) {
      if (key !== "path" && key !== "slug" && key !== "lang") carUrl.searchParams.set(key, value);
    });
    const rendered = await carRender.renderCarRequest(carUrl);
    return rendered;
  }
  const file = STATIC_PAGES[englishPath];
  if (!file) return null;
  return { status: 200, html: frHtml.absolutize(readPage(file)) };
}

async function renderPageRequest(requestUrl) {
  const rawPath = requestUrl.searchParams.get("path") || requestUrl.pathname;
  const split = splitLang(rawPath);
  const englishPath = split.englishPath === "/car" ? "/car/" : split.englishPath;

  if (!split.french && englishPath !== "/" && englishPath !== "/car/" && !/^\/car\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(englishPath)) {
    return notFound();
  }

  const rendered = await englishHtml(englishPath, requestUrl);
  if (!rendered) return notFound();
  if (rendered.status !== 200) {
    if (split.french && rendered.html) rendered.html = frHtml.toFrenchHtml(rendered.html, englishPath);
    return rendered;
  }
  if (!split.french) {
    return {
      status: 200,
      html: rendered.html,
      headers: rendered.headers || { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" }
    };
  }
  return {
    status: 200,
    html: frHtml.toFrenchHtml(rendered.html, englishPath),
    headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" }
  };
}

function frenchRedirect(requestUrl) {
  if (requestUrl.searchParams.get("lang") !== "fr") return null;
  const split = splitLang(requestUrl.pathname);
  if (split.french) return null;
  const next = new URL(frHtml.frenchPath(split.englishPath), requestUrl.origin);
  requestUrl.searchParams.forEach(function (value, key) {
    if (key !== "lang") next.searchParams.set(key, value);
  });
  return next.pathname + next.search;
}

module.exports = {
  renderPageRequest: renderPageRequest,
  frenchRedirect: frenchRedirect,
  splitLang: splitLang
};
