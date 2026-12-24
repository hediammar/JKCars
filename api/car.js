const { renderCarRequest } = require("../lib/car-render");

function requestUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
  const proto = req.headers["x-forwarded-proto"] || "http";
  return new URL(req.url, proto + "://" + host);
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET, HEAD");
    res.end("Method Not Allowed");
    return;
  }

  try {
    const result = await renderCarRequest(requestUrl(req));
    res.statusCode = result.status;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    Object.keys(result.headers || {}).forEach(function (key) {
      res.setHeader(key, result.headers[key]);
    });
    res.end(req.method === "HEAD" ? "" : result.html);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end("<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\"/><title>Car unavailable | JK Car</title></head><body><h1>Car unavailable</h1><p>We could not load this car.</p></body></html>");
  }
};
