# JK Car

Static website for JK Car — car rental, excursions, and airport transfers in Tunisia.

## Serve locally

From this folder:

```bash
node scripts/car-ssr-server.mjs
```

Then open http://localhost:4173

`npx serve` still shows the other pages, but car URLs need the Node server above so the first HTML includes the car.

## Layout

- `index.html`, `about/`, `car/`, `excursions/`, `airport-transfers/`, `booking/`, `contact/`, `faqs/`, `search/`, `terms-conditions/`, `privacy-policy/`, `404/` — site pages
- `assets/jkcar/` — booking UI, excursions data, branding. The car fleet lives in Supabase (`cars` table, see `supabase/supabase_cars.sql`); `fleet-api.js` loads it for the public pages and the back office. Car pages use the template `car/view/`. On Vercel, `/car/<slug>/` and `/car/view/?slug=` are rendered by `api/car.js`, which fills the template from Supabase before the HTML is sent. Unknown slugs return HTTP 404.
- `assets/carsCovers/` — car images
- `supabase/` — database schema and availability SQL (already applied on the JK Cars Supabase project)

Keep the folder structure intact so Webflow CSS/JS and animations resolve correctly.
