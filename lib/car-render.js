/*
 * Server-side render for JK Car detail pages.
 * The public template stays templates/car-view.html. This fills that template with
 * one car from Supabase so the first HTML response already contains the title,
 * description, price, specs, features, and structured data.
 */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const TEMPLATE_PATH = path.join(ROOT, "templates", "car-view.html");
const NOT_FOUND_PATH = path.join(ROOT, "404", "index.html");
const CONFIG_PATH = path.join(ROOT, "assets", "jkcar", "config.js");
const SITE_NAME = "JK Car";
const CANONICAL_HOST = "www.carrentalhammamet.com";
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ICON = {
  list: "/assets/cdn_prod_website-files_com/66dc179a1d6aa88848a4efac/67540ae437014405c0e5c837_list-icon.svg"
};

function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
  });
}

function readConfig() {
  const src = fs.readFileSync(CONFIG_PATH, "utf8");
  const url = src.match(/supabaseUrl:\s*"([^"]+)"/);
  const key = src.match(/supabaseAnonKey:\s*"([^"]+)"/);
  if (!url || !key) throw new Error("Supabase public config is missing");
  return { supabaseUrl: url[1].replace(/\/$/, ""), supabaseAnonKey: key[1] };
}

function normalize(row) {
  return {
    id: String(row.id),
    slug: row.slug,
    name: row.name,
    brand: row.brand || "",
    model: row.model || "",
    year: row.year || null,
    description: row.description || "",
    price: Number(row.price) || 0,
    seats: Number(row.seats) || 0,
    transmission: row.transmission || "Manual",
    luggage: Number(row.luggage) || 0,
    fuel: row.fuel || "Petrol",
    image: row.image || "",
    features: Array.isArray(row.features) ? row.features : [],
    gallery: Array.isArray(row.gallery) ? row.gallery : [],
    active: row.active !== false,
    sort_order: row.sort_order || 0
  };
}

async function supabaseGet(pathname) {
  const cfg = readConfig();
  const res = await fetch(cfg.supabaseUrl + pathname, {
    headers: {
      apikey: cfg.supabaseAnonKey,
      Authorization: "Bearer " + cfg.supabaseAnonKey
    }
  });
  if (!res.ok) throw new Error("cars " + res.status);
  return res.json();
}

async function loadActiveCars() {
  const rows = await supabaseGet("/rest/v1/cars?select=*&active=eq.true&order=sort_order.asc,name.asc");
  return rows.map(normalize);
}

function assetUrl(origin, assetPath) {
  if (!assetPath) return "";
  if (/^(https?:)?\/\//i.test(assetPath)) return assetPath;
  let clean = String(assetPath).replace(/^\/+/, "");
  try { clean = encodeURI(decodeURI(clean)); } catch (e) { /* keep original */ }
  return origin + "/" + clean;
}

function siteOrigin(requestUrl) {
  const host = requestUrl.hostname;
  if (host === "carrentalhammamet.com" || host === CANONICAL_HOST) {
    return "https://" + CANONICAL_HOST;
  }
  return requestUrl.origin;
}

function carPath(slug) {
  return "/car/" + encodeURIComponent(slug) + "/";
}

function slugFromRequest(requestUrl) {
  const querySlug = requestUrl.searchParams.get("slug");
  if (querySlug) return querySlug.trim();
  const parts = requestUrl.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (parts[0] !== "car") return "";
  const last = parts[parts.length - 1] || "";
  if (!last || last === "car" || last === "view") return "";
  try { return decodeURIComponent(last); } catch (e) { return last; }
}

function isQueryCarUrl(requestUrl) {
  const pathName = requestUrl.pathname.replace(/\/+$/, "") || "/";
  return pathName === "/car/view";
}

function metaDescription(car) {
  const base = (car.description || car.name).replace(/\s+/g, " ").trim();
  const suffix = " Rent the " + car.name + " from " + SITE_NAME + " in Hammamet, Tunisia, from " + car.price + " DT per day.";
  const text = base + suffix;
  return text.length > 300 ? text.slice(0, 297).replace(/\s+\S*$/, "") + "..." : text;
}

function replaceMeta(html, attr, key, value) {
  const re = new RegExp("(<meta content=\")[^\"]*(\" " + attr + "=\"" + key + "\"\\s*/>)");
  if (!re.test(html)) throw new Error("Missing meta " + key);
  return html.replace(re, "$1" + esc(value) + "$2");
}

function absolutizeCarHtml(html) {
  return html
    .replace(/(href|src)="\.\.\/\.\.\//g, '$1="/')
    .replace(/(href|src)="\.\.\//g, '$1="/');
}

function relatedHtml(cars, car, origin) {
  const index = cars.findIndex(function (item) { return item.id === car.id; });
  const others = [];
  for (let step = 1; step < cars.length && others.length < 2; step++) {
    others.push(cars[(index + step) % cars.length]);
  }
  return others.map(function (item) {
    return '<div role="listitem" class="w-dyn-item"><a href="' + esc(carPath(item.slug)) + '" class="car-item w-inline-block">' +
      '<div class="car-image-wrap"><img src="' + esc(assetUrl(origin, item.image)) + '" loading="lazy" alt="' + esc(item.name) + '" class="car-image"/></div>' +
      "<div><div class=\"car-title-wrap\"><h3 class=\"car-title\">" + esc(item.name) + "</h3><div class=\"car-price-wrap\"><div class=\"car-rent-price\" data-tnd=\"" + item.price + "\">" + item.price + " DT</div><div class=\"car-rent-text\">/Per day</div></div></div></div></a></div>";
  }).join("");
}

function schemaOrigin() {
  return "https://" + CANONICAL_HOST;
}

function businessAddress() {
  return {
    "@type": "PostalAddress",
    streetAddress: "Avenue Habib Bourguiba",
    addressLocality: "Hammamet",
    postalCode: "8050",
    addressCountry: "TN"
  };
}

function jsonLd(car, description) {
  const origin = schemaOrigin();
  const canonical = origin + carPath(car.slug);
  const product = {
    "@type": "Product",
    "@id": canonical + "#product",
    name: car.name,
    description: description,
    sku: car.slug,
    brand: { "@type": "Brand", name: car.brand || SITE_NAME },
    model: car.model || car.name,
    image: assetUrl(origin, car.image),
    additionalProperty: [
      { "@type": "PropertyValue", name: "Seats", value: String(car.seats) },
      { "@type": "PropertyValue", name: "Gearbox", value: car.transmission },
      { "@type": "PropertyValue", name: "Luggage", value: car.luggage + " bags" },
      { "@type": "PropertyValue", name: "Fuel", value: car.fuel }
    ],
    offers: {
      "@type": "Offer",
      url: canonical,
      priceCurrency: "TND",
      price: String(car.price),
      availability: "https://schema.org/InStock",
      seller: {
        "@type": "AutoRental",
        "@id": origin + "/#autorental",
        name: SITE_NAME,
        url: origin + "/",
        telephone: "+216 22 349 888",
        email: "contact@carrentalhammamet.com",
        address: businessAddress(),
        areaServed: [
          { "@type": "City", name: "Hammamet" },
          { "@type": "Airport", name: "Enfidha-Hammamet Airport", iataCode: "NBE" },
          { "@type": "Airport", name: "Tunis-Carthage Airport", iataCode: "TUN" },
          { "@type": "Airport", name: "Monastir Airport", iataCode: "MIR" },
          { "@type": "City", name: "Tunis" },
          { "@type": "City", name: "Sousse" },
          { "@type": "AdministrativeArea", name: "Djerba" },
          { "@type": "City", name: "Sfax" },
          { "@type": "Country", name: "Tunisia" }
        ]
      }
    }
  };
  if (car.year) product.modelDate = String(car.year);
  const breadcrumbs = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: origin + "/" },
      { "@type": "ListItem", position: 2, name: "Cars", item: origin + "/car/" },
      { "@type": "ListItem", position: 3, name: car.name, item: canonical }
    ]
  };
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [product, breadcrumbs]
  }).replace(/</g, "\\u003c");
}

function frenchPath(pagePath) {
  return pagePath === "/" ? "/fr/" : "/fr" + pagePath;
}

function hreflangTags(pagePath) {
  const base = "https://www.carrentalhammamet.com";
  const canon = base + pagePath;
  const langs = ["en", "fr", "it", "es", "de", "pl", "ar"];
  return langs.map(function (code) {
    const href = code === "en" ? canon : code === "fr" ? base + frenchPath(pagePath) : canon + "?lang=" + code;
    return '<link rel="alternate" hreflang="' + code + '" href="' + esc(href) + '"/>';
  }).join("") + '<link rel="alternate" hreflang="x-default" href="' + esc(canon) + '"/>';
}

function renderCarHtml(car, cars, origin) {
  let html = fs.readFileSync(TEMPLATE_PATH, "utf8");
  const title = car.name + " rental in Hammamet | " + SITE_NAME;
  const description = metaDescription(car);
  const canonical = origin + carPath(car.slug);
  const image = assetUrl(origin, car.image);

  html = html.replace(/<title>[^<]*<\/title>/, "<title>" + esc(title) + "</title>");
  html = replaceMeta(html, "name", "description", description);
  html = replaceMeta(html, "property", "og:title", title);
  html = replaceMeta(html, "property", "og:description", description);
  html = replaceMeta(html, "property", "og:image", image);
  html = replaceMeta(html, "name", "twitter:title", title);
  html = replaceMeta(html, "name", "twitter:description", description);
  html = replaceMeta(html, "name", "twitter:image", image);
  html = html.replace(/data-wf-item-slug="[^"]*"/, 'data-wf-item-slug="' + esc(car.slug) + '"');
  html = html.replace("<html ", '<html data-car-ssr="' + esc(car.slug) + '" ');
  html = html.replace(/<link rel="alternate" hreflang="[^"]+" href="[^"]*"\/>/g, "");
  html = html.replace(
    "</head>",
    '<link rel="canonical" href="' + esc(canonical) + '"/>' +
      hreflangTags(carPath(car.slug)) +
      '<meta property="og:url" content="' + esc(canonical) + '"/>' +
      '<script type="application/ld+json">' + jsonLd(car, description) + "</script>" +
      "</head>"
  );

  html = html.replace('data-car-root style="visibility:hidden"', 'data-car-root data-car-ssr="' + esc(car.slug) + '"');
  html = html.replace(
    /<img src="data:image\/gif;base64,[^"]+" loading="eager" alt="" class="car-detail-image" data-car="image"\/>/,
    '<img src="' + esc(image) + '" loading="eager" alt="' + esc(car.name) + '" class="car-detail-image" data-car="image"/>'
  );
  html = html.replace('<h1 class="car-detail-title" data-car="name"></h1>', '<h1 class="car-detail-title" data-car="name">' + esc(car.name) + "</h1>");

  const info = [car.brand, car.model].filter(Boolean)
    .map(function (value) { return '<div class="car-category-text">' + esc(value) + "</div>"; })
    .join("");
  const year = car.year ? '<div class="car-category-text last-border-removed">' + esc(car.year) + "</div>" : "";
  html = html.replace('<div class="car-info-wrap" data-car="info"></div>', '<div class="car-info-wrap" data-car="info">' + info + year + "</div>");
  html = html.replace('<p class="car-detail-description" data-car="description"></p>', '<p class="car-detail-description" data-car="description">' + esc(car.description) + "</p>");
  html = html.replace('<h2 class="car-price" data-car="price"></h2>', '<h2 class="car-price" data-car="price" data-tnd="' + car.price + '">' + car.price + " DT</h2>");
  html = html.replace(
    '<div class="jk-book-card" id="book" data-await-car="1">',
    '<div class="jk-book-card" id="book" data-car-id="' + esc(car.id) + '" data-car-name="' + esc(car.name) + '" data-car-price="' + car.price + '" data-car-image="' + esc(car.image) + '">'
  );
  html = html.replace('<div class="car-meta-value" data-car="seat"></div>', '<div class="car-meta-value" data-car="seat">' + esc(car.seats) + "</div>");
  html = html.replace('<div class="car-meta-value" data-car="gearbox"></div>', '<div class="car-meta-value" data-car="gearbox">' + esc(car.transmission) + "</div>");
  html = html.replace('<div class="car-meta-value" data-car="luggage"></div>', '<div class="car-meta-value" data-car="luggage">' + esc(car.luggage) + " bags</div>");
  html = html.replace('<div class="car-meta-value" data-car="fuel"></div>', '<div class="car-meta-value" data-car="fuel">' + esc(car.fuel) + "</div>");
  html = html.replace(
    '<div data-w-id="008a0945-a587-ab03-92d1-04ea53c11401" style="opacity:0" class="w-layout-grid grid-car-feature" data-car="features"></div>',
    '<div data-w-id="008a0945-a587-ab03-92d1-04ea53c11401" style="opacity:0" class="w-layout-grid grid-car-feature" data-car="features">' +
      car.features.map(function (feature) {
        return '<div class="car-feature-item"><img src="' + ICON.list + '" loading="eager" alt="" class="car-feature-icon"/><div>' + esc(feature) + "</div></div>";
      }).join("") +
      "</div>"
  );

  if (!car.gallery.length) {
    html = html.replace('<section class="vehicle-gallery-section section-spacing">', '<section class="vehicle-gallery-section section-spacing" hidden>');
  } else {
    const slides = car.gallery.map(function (photo, index) {
      return '<div class="jkcar-gallery-slide w-slide"><div class="jkcar-gallery-frame"><img src="' + esc(assetUrl(origin, photo)) + '" loading="' + (index ? "lazy" : "eager") + '" alt="' + esc(car.name) + " - photo " + (index + 1) + '" class="jkcar-gallery-image"/></div></div>';
    }).join("");
    html = html.replace('<div class="jkcar-gallery-mask w-slider-mask" data-car="gallery"></div>', '<div class="jkcar-gallery-mask w-slider-mask" data-car="gallery">' + slides + "</div>");
  }

  const related = relatedHtml(cars, car, origin);
  if (related) {
    html = html.replace('<section class="recent-car-section section-spacing-bottom" data-car-related-section hidden>', '<section class="recent-car-section section-spacing-bottom" data-car-related-section>');
    html = html.replace('<div role="list" class="grid-car w-dyn-items" data-car="related"></div>', '<div role="list" class="grid-car w-dyn-items" data-car="related">' + related + "</div>");
  }

  const payload = JSON.stringify(car).replace(/</g, "\\u003c");
  html = html.replace(
    '<script src="../../assets/jkcar/car-view.js"></script>',
    "<script>window.JKCAR_CAR=" + payload + ";</script><script src=\"/assets/jkcar/car-view.js\"></script>"
  );
  // The template script tag is rewritten by absolutize below if the replace above did not match.
  html = absolutizeCarHtml(html);
  if (html.indexOf("window.JKCAR_CAR=") === -1) {
    html = html.replace(
      '<script src="/assets/jkcar/car-view.js"></script>',
      "<script>window.JKCAR_CAR=" + payload + ";</script><script src=\"/assets/jkcar/car-view.js\"></script>"
    );
  }
  return html;
}

function renderNotFoundHtml() {
  let html = fs.readFileSync(NOT_FOUND_PATH, "utf8");
  html = html.replace(/<title>[^<]*<\/title>/, "<title>Car not found | " + SITE_NAME + "</title>");
  html = html.replace(
    /<meta content="[^"]*" name="description"\/>/,
    '<meta content="This car is not in the JK Car fleet. See the available rental cars in Hammamet." name="description"/>'
  );
  if (html.indexOf('name="robots"') === -1) {
    html = html.replace("</title>", '</title><meta name="robots" content="noindex"/>');
  }
  html = html.replace("Page Not Found", "Car not found");
  html = html.replace(
    "The page you are looking for doesn&#x27;t exist or has been moved",
    "This car is not available. See the cars JK Car rents in Hammamet."
  );
  html = html.replace('href="../"', 'href="/car/"');
  html = html.replace("Back to home", "See all cars");
  return html.replace(/(href|src)="\.\.\//g, '$1="/');
}

function renderErrorHtml() {
  return "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\"/><title>Car unavailable | " + SITE_NAME + "</title><meta name=\"robots\" content=\"noindex\"/></head><body><h1>Car unavailable</h1><p>We could not load this car. Please try again.</p><p><a href=\"/car/\">See all cars</a></p></body></html>";
}

async function renderCarRequest(requestUrl) {
  const slug = slugFromRequest(requestUrl);
  if (!slug || !SLUG_RE.test(slug) || slug === "view") {
    return { status: 404, html: renderNotFoundHtml(), headers: { "Cache-Control": "no-store" } };
  }

  let cars;
  try {
    cars = await loadActiveCars();
  } catch (err) {
    return { status: 503, html: renderErrorHtml(), headers: { "Cache-Control": "no-store" } };
  }

  const car = cars.find(function (item) { return item.slug === slug; });
  if (!car) {
    return { status: 404, html: renderNotFoundHtml(), headers: { "Cache-Control": "no-store" } };
  }

  if (isQueryCarUrl(requestUrl)) {
    const next = new URL(carPath(car.slug), siteOrigin(requestUrl));
    requestUrl.searchParams.forEach(function (value, key) {
      if (key !== "slug") next.searchParams.append(key, value);
    });
    return {
      status: 308,
      html: "",
      headers: { Location: next.pathname + next.search, "Cache-Control": "public, max-age=0, must-revalidate" }
    };
  }

  const origin = siteOrigin(requestUrl);
  return {
    status: 200,
    html: renderCarHtml(car, cars, origin),
    headers: {
      "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300"
    }
  };
}

module.exports = {
  renderCarRequest: renderCarRequest,
  slugFromRequest: slugFromRequest,
  loadActiveCars: loadActiveCars
};
