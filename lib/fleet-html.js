"use strict";

const ICON = {
  seat: "/assets/cdn_prod_website-files_com/66dc179a1d6aa88848a4efac/6750396b4ddf4c46d50f6cc4_car-seat.svg",
  gearbox: "/assets/cdn_prod_website-files_com/66dc179a1d6aa88848a4efac/6750396bcc42b344a21c720d_gearbox.svg",
  luggage: "/assets/cdn_prod_website-files_com/66dc179a1d6aa88848a4efac/6750396bef54164e709fd920_luggage.svg"
};

function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
  });
}

function assetUrl(origin, assetPath) {
  if (!assetPath) return "";
  if (/^(https?:)?\/\//i.test(assetPath)) return assetPath;
  let clean = String(assetPath).replace(/^\/+/, "");
  try { clean = encodeURI(decodeURI(clean)); } catch (e) { /* keep original */ }
  return origin + "/" + clean;
}

function cardHtml(car, origin, heading) {
  const h = heading || "h2";
  const href = "/car/" + encodeURIComponent(car.slug) + "/";
  return '<a href="' + esc(href) + '" class="car-item w-inline-block">' +
    '<div class="car-image-wrap"><img src="' + esc(assetUrl(origin, car.image)) + '" loading="eager" alt="' + esc(car.name) + '" class="car-image"/></div>' +
    "<div>" +
      '<div class="car-title-wrap"><' + h + ' class="car-title">' + esc(car.name) + "</" + h + '><div class="car-price-wrap"><div class="car-rent-price" data-tnd="' + car.price + '">' + car.price + ' DT</div><div class="car-rent-text">/Per day</div></div></div>' +
      '<div class="car-divider"></div>' +
      '<div class="grid-car-meta">' +
        '<div class="car-meta-item"><img src="' + esc(origin + ICON.seat) + '" loading="lazy" alt="" class="car-meta-icon"/><div><div class="text-small">Seat</div><div class="car-meta-value">' + car.seats + "</div></div></div>" +
        '<div class="car-meta-item"><img src="' + esc(origin + ICON.gearbox) + '" loading="lazy" alt="" class="car-meta-icon"/><div><div class="text-small">Gearbox</div><div class="car-meta-value">' + esc(car.transmission) + "</div></div></div>" +
        '<div class="car-meta-item"><img src="' + esc(origin + ICON.luggage) + '" loading="lazy" alt="" class="car-meta-icon"/><div><div class="text-small">Luggage</div><div class="car-meta-value">' + car.luggage + " bags</div></div></div>" +
      "</div>" +
    "</div></a>";
}

function fleetGridHtml(cars, origin) {
  if (!cars.length) return '<div class="jk-empty" style="grid-column:1/-1"><h3>No cars available at the moment.</h3></div>';
  return cars.map(function (car) {
    return '<div role="listitem" class="w-dyn-item">' + cardHtml(car, origin, "h2") + "</div>";
  }).join("");
}

function fleetSlidesHtml(cars, origin) {
  return cars.map(function (car) {
    return '<div class="car-slide w-slide"><div class="car-collection-list-wrapper w-dyn-list"><div role="list" class="car-collection-list w-dyn-items">' +
      '<div role="listitem" class="car-collection-item w-dyn-item">' + cardHtml(car, origin, "h3") + "</div></div></div></div>";
  }).join("");
}

function fleetListJson(cars) {
  const origin = "https://www.carrentalhammamet.com";
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "JK Car rental fleet in Hammamet",
    itemListElement: cars.map(function (car, index) {
      return {
        "@type": "ListItem",
        position: index + 1,
        name: car.name,
        url: origin + "/car/" + car.slug + "/"
      };
    })
  }).replace(/</g, "\\u003c");
}

module.exports = {
  fleetGridHtml: fleetGridHtml,
  fleetSlidesHtml: fleetSlidesHtml,
  fleetListJson: fleetListJson
};
