# JK Car

Static website for JK Car — car rental, excursions, and airport transfers in Tunisia.

## Serve locally

From this folder:

```bash
npx --yes serve . -p 4173
```

Then open http://localhost:4173

## Layout

- `index.html`, `about/`, `car/`, `excursions/`, `airport-transfers/`, `booking/`, `contact/`, `faqs/`, `search/`, `terms-conditions/`, `privacy-policy/`, `404/` — site pages
- `assets/jkcar/` — booking UI, excursions data, branding. The car fleet lives in Supabase (`cars` table, see `supabase/supabase_cars.sql`); `fleet-api.js` loads it for the public pages and the back office. Car pages are served by the single template `car/view/` (`/car/<slug>/` is rewritten to it in `vercel.json` / `serve.json`).
- `assets/carsCovers/` — car images
- `supabase/` — database schema and availability SQL (already applied on the JK Cars Supabase project)

Keep the folder structure intact so Webflow CSS/JS and animations resolve correctly.
