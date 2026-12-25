/*
 * Write sitemap.xml from the public pages and the active Supabase fleet.
 * Usage: node scripts/generate-sitemap.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://www.carrentalhammamet.com";
const OUT = path.join(ROOT, "sitemap.xml");

const STATIC_PAGES = [
  { loc: "/", file: "templates/home-view.html" },
  { loc: "/about/", file: "about/index.html" },
  { loc: "/car/", file: "templates/fleet-view.html" },
  { loc: "/contact/", file: "contact/index.html" },
  { loc: "/faqs/", file: "faqs/index.html" },
  { loc: "/excursions/", file: "excursions/index.html" },
  { loc: "/excursions/tunis-medina-carthage-heritage-tour/", file: "excursions/tunis-medina-carthage-heritage-tour/index.html" },
  { loc: "/excursions/sousse-city-medina/", file: "excursions/sousse-city-medina/index.html" },
  { loc: "/excursions/sousse-monastir/", file: "excursions/sousse-monastir/index.html" },
  { loc: "/excursions/kairouan-el-jem-colosseum/", file: "excursions/kairouan-el-jem-colosseum/index.html" },
  { loc: "/excursions/dougga-roman-ruins-exploration/", file: "excursions/dougga-roman-ruins-exploration/index.html" },
  { loc: "/excursions/friguia-zoo-park/", file: "excursions/friguia-zoo-park/index.html" },
  { loc: "/airport-transfers/", file: "airport-transfers/index.html" },
  { loc: "/terms-conditions/", file: "terms-conditions/index.html" },
  { loc: "/privacy-policy/", file: "privacy-policy/index.html" }
];

function readConfig() {
  const src = fs.readFileSync(path.join(ROOT, "assets", "jkcar", "config.js"), "utf8");
  const url = src.match(/supabaseUrl:\s*"([^"]+)"/);
  const key = src.match(/supabaseAnonKey:\s*"([^"]+)"/);
  if (!url || !key) throw new Error("Supabase public config is missing");
  return { supabaseUrl: url[1].replace(/\/$/, ""), supabaseAnonKey: key[1] };
}

function day(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Invalid lastmod: " + value);
  return date.toISOString().slice(0, 10);
}

function fileDay(rel) {
  return day(fs.statSync(path.join(ROOT, rel)).mtime);
}

function escapeXml(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function loadCars() {
  const cfg = readConfig();
  const res = await fetch(cfg.supabaseUrl + "/rest/v1/cars?select=slug,active,updated_at&active=eq.true&order=sort_order.asc,name.asc", {
    headers: {
      apikey: cfg.supabaseAnonKey,
      Authorization: "Bearer " + cfg.supabaseAnonKey
    }
  });
  if (!res.ok) throw new Error("cars " + res.status);
  const rows = await res.json();
  return rows.filter(function (row) {
    return row && row.active !== false && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug);
  });
}

function urlEntry(loc, lastmod) {
  return "  <url>\n    <loc>" + escapeXml(ORIGIN + loc) + "</loc>\n    <lastmod>" + lastmod + "</lastmod>\n  </url>";
}

const cars = await loadCars();
function frenchLoc(loc) {
  return loc === "/" ? "/fr/" : "/fr" + loc;
}

const entries = STATIC_PAGES.map(function (page) {
  return urlEntry(page.loc, fileDay(page.file));
});
for (const car of cars) {
  entries.push(urlEntry("/car/" + car.slug + "/", day(car.updated_at)));
}
const englishCount = entries.length;
STATIC_PAGES.forEach(function (page) {
  entries.push(urlEntry(frenchLoc(page.loc), fileDay(page.file)));
});
for (const car of cars) {
  entries.push(urlEntry(frenchLoc("/car/" + car.slug + "/"), day(car.updated_at)));
}

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  entries.join("\n"),
  "</urlset>",
  ""
].join("\n");

fs.writeFileSync(OUT, xml);
console.log("Wrote " + entries.length + " URLs to sitemap.xml (" + englishCount + " English)");
for (const car of cars) console.log("car " + car.slug);
