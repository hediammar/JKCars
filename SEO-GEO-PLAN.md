# JK Car SEO and GEO master plan

Site: [https://www.carrentalhammamet.com](https://www.carrentalhammamet.com)  
Apex [https://carrentalhammamet.com](https://carrentalhammamet.com) permanently redirects to `www`.  
Project: `C:\Users\youss\Desktop\OrcaTech\JKCar`  
Audit date: 24 December 2026

This plan follows the live audit and the car-page server render already built in this repo. Work the phases in order. Do not publish phone numbers, hours, or “24/7” claims in schema until the agency confirms the contact details currently shown on `/contact/`.

## Current state

Already working:

- HTTPS is on, and the apex host redirects to `www`.
- Public pages return HTTP 200.
- `/booking/` and `/search/` send `noindex`. `/admin/` sends `noindex, nofollow`.
- Contact details exist only as visible text on `/contact/`: `+216 72 123 456`, `+216 98 765 432`, `info@jkcars.tn`, `Avenue Habib Bourguiba, Hammamet 8050, Tunisia`, Monday–Saturday 8:00–20:00, Sunday 9:00–18:00.
- About, excursions, and airport-transfer pages already name Tunisia places.
- Homepage FAQs already answer real booking questions. `/faqs/` still uses the Webflow template.
- AI crawlers are not blocked. Googlebot, GPTBot, ClaudeBot, PerplexityBot, and Google-Extended received the homepage HTML.

Still broken on the live site:

- `/car/kia-rio/` still returns the template title `Car | JK Car`. The server render exists only in this local project.
- Homepage title is `JK Car — Car Rentals`. Open Graph title is `Carent - Webflow HTML website template`.
- `robots.txt` and `sitemap.xml` return 404.
- No page has LocalBusiness or Organization JSON-LD. Car pages have Product JSON-LD only in the local renderer.
- The homepage never says Hammamet, and it claims 24/7 support while `/contact/` lists limited hours.
- Brand is split between JK Car and JK Cars.
- `/car/` still fills the fleet with JavaScript, so the raw fleet HTML has no car names.

Local car render files already in the repo:

- `api/car.js`
- `lib/car-render.js`
- `vercel.json`
- `assets/jkcar/car-view.js`
- `assets/jkcar/fleet-api.js`
- `scripts/car-ssr-server.mjs`

## Phase 1 — Ship the car page SSR fix

Goal: production car URLs return the real car in the first HTML response, and unknown slugs return HTTP 404.

### Tasks

1. Confirm the local renderer still works before deploy.
2. Deploy the current project to the Vercel project that serves `www.carrentalhammamet.com`.
3. Confirm the production function can read `car/view/index.html`, `404/index.html`, `assets/jkcar/config.js`, and `lib/car-render.js`.
4. Keep `/car/` as the fleet list. Do not let the `:slug` rewrite catch `/car` or `/car/`.
5. After deploy, record the remaining gap: `/car/` raw HTML still has no vehicle names because `assets/jkcar/fleet-pages.js` loads the fleet in the browser. Schedule a fleet-list render after this phase if crawlable car names on `/car/` are required before the sitemap work.

### Files

- `api/car.js`
- `lib/car-render.js`
- `vercel.json`
- `car/view/index.html`
- `404/index.html`
- `assets/jkcar/config.js`
- `assets/jkcar/car-view.js`
- `assets/jkcar/fleet-api.js`
- `scripts/car-ssr-server.mjs`

### Verify

Local:

```bash
node scripts/car-ssr-server.mjs
curl -s http://localhost:4173/car/kia-rio/ | findstr /C:"Kia Rio | JK Car" /C:"120 DT" /C:"Air conditioning" /C:"application/ld+json"
curl -I "http://localhost:4173/car/view/?slug=nonexistent"
curl -I "http://localhost:4173/car/not-a-real-car/"
```

Production, after deploy:

```bash
curl -s https://www.carrentalhammamet.com/car/kia-rio/ | findstr /C:"Kia Rio | JK Car" /C:"120 DT" /C:"application/ld+json"
curl -s https://www.carrentalhammamet.com/car/hyundai-i10/ | findstr /C:"Hyundai i10 | JK Car"
curl -I "https://www.carrentalhammamet.com/car/view/?slug=nonexistent"
curl -I https://www.carrentalhammamet.com/car/not-a-real-car/
curl -I "https://www.carrentalhammamet.com/car/view/?slug=kia-rio"
```

Done when:

- Live `/car/kia-rio/` HTML contains `Kia Rio`, the daily price, features, and Product JSON-LD.
- Live `/car/hyundai-i10/` is a different page, titled `Hyundai i10 | JK Car`.
- Unknown slugs return 404 and the body says `Car not found`.
- Valid `/car/view/?slug=kia-rio` redirects to `/car/kia-rio/`.
- A browser visit to `/car/kia-rio/` still shows the booking form and gallery after load.

## Phase 2 — Homepage title and meta tag cleanup

Goal: every public page has a real title, meta description, Open Graph title, and Twitter title. Remove the Webflow template strings.

### Tasks

1. Replace homepage tags in `index.html`.
   - Title: `Car rental in Hammamet | JK Car`
   - Description: name JK Car, Hammamet, Tunisia, airport pickup, and the fleet.
   - `og:title` and `twitter:title` must match the page title. Remove `Carent - Webflow HTML website template`.
2. Rewrite every page that still uses `Elegant and efficient car rental website template`.
3. Make `og:title`, `og:description`, `twitter:title`, and `twitter:description` match the page title and description.
4. Use absolute image URLs for `og:image` and `twitter:image`, for example `https://www.carrentalhammamet.com/assets/...`.
5. Add `rel=canonical` on each indexable page, pointing at the `https://www.carrentalhammamet.com/...` URL.
6. Leave `/booking/`, `/search/`, and `/admin/` on `noindex`. Still replace their template descriptions so shared links are not template copy.
7. Replace excursion Open Graph images that currently reuse `car-01.avif`.

### Target titles and descriptions

| File | URL | Title | Description focus |
| --- | --- | --- | --- |
| `index.html` | `/` | Car rental in Hammamet \| JK Car | JK Car, Hammamet, Tunisia, fleet, booking |
| `about/index.html` | `/about/` | About JK Car \| Car rental in Hammamet | Keep the Hammamet origin story. Use JK Car, not JK Cars, unless the legal name is confirmed as JK Cars |
| `car/index.html` | `/car/` | Rental cars in Hammamet \| JK Car | Fleet of manual cars, daily prices in DT |
| `contact/index.html` | `/contact/` | Contact JK Car in Hammamet | Phone, address, hours, after the details are confirmed |
| `faqs/index.html` | `/faqs/` | Hammamet car rental FAQ \| JK Car | Documents, deposit, age, airport pickup, one-way return |
| `excursions/index.html` | `/excursions/` | Tunisia excursions from Hammamet \| JK Car | Keep the destination list already in the description |
| `airport-transfers/index.html` | `/airport-transfers/` | Airport transfers to Hammamet \| JK Car | Keep Enfidha-Hammamet, Tunis-Carthage, Monastir |
| `terms-conditions/index.html` | `/terms-conditions/` | Rental terms \| JK Car | JK Car rental conditions in Tunisia |
| `privacy-policy/index.html` | `/privacy-policy/` | Privacy policy \| JK Car | How JK Car uses booking and contact data |
| `booking/index.html` | `/booking/` | Complete Booking \| JK Car | Keep the booking description; also fix the template Open Graph description |
| `search/index.html` | `/search/` | Available cars \| JK Car | Replace the template description; keep `noindex` |
| `404/index.html` | `/404/` | Page not found \| JK Car | Replace the template description |

Excursion detail pages already have usable titles and descriptions. Update only their Open Graph images and add canonicals:

- `excursions/tunis-medina-carthage-heritage-tour/index.html`
- `excursions/sousse-city-medina/index.html`
- `excursions/sousse-monastir/index.html`
- `excursions/kairouan-el-jem-colosseum/index.html`
- `excursions/dougga-roman-ruins-exploration/index.html`
- `excursions/friguia-zoo-park/index.html`

Car detail titles are already produced by `lib/car-render.js` as `{Car name} | JK Car`. After Phase 1, change that renderer only if the title should also say Hammamet, for example `Kia Rio rental in Hammamet | JK Car`.

### Files

- `index.html`
- `about/index.html`
- `car/index.html`
- `contact/index.html`
- `faqs/index.html`
- `excursions/index.html`
- `excursions/*/index.html`
- `airport-transfers/index.html`
- `terms-conditions/index.html`
- `privacy-policy/index.html`
- `booking/index.html`
- `search/index.html`
- `404/index.html`
- `lib/car-render.js`

### Verify

```bash
curl -s https://www.carrentalhammamet.com/ | findstr /C:"<title>" /C:"og:title" /C:"name=\"description\""
curl -s https://www.carrentalhammamet.com/car/ | findstr /C:"template" /C:"<title>"
curl -s https://www.carrentalhammamet.com/faqs/ | findstr /C:"template"
curl -s https://www.carrentalhammamet.com/privacy-policy/ | findstr /C:"template"
curl -s https://www.carrentalhammamet.com/terms-conditions/ | findstr /C:"template"
curl -s https://www.carrentalhammamet.com/booking/ | findstr /C:"template"
```

Done when:

- No public HTML contains `Carent`, `Webflow HTML website template`, or `Elegant and efficient car rental website template`.
- Homepage HTML title and description both contain `Hammamet`.
- Each indexable page has one canonical URL on `www.carrentalhammamet.com`.

## Phase 3 — Add robots.txt and sitemap.xml

Goal: crawlers can find the public pages, and private or utility URLs stay out of the index.

### Tasks

1. Add `robots.txt` at the site root.
2. Allow `/`. Disallow `/admin/`. Do not disallow CSS, JS, or car pages.
3. Point `Sitemap:` at `https://www.carrentalhammamet.com/sitemap.xml`.
4. Add `sitemap.xml` with the canonical `www` URLs only.
5. Include homepage, about, fleet, contact, FAQs, excursions, each excursion detail, airport transfers, terms, and privacy.
6. Include each active car URL from the current fleet:
   - `/car/kia-rio/`
   - `/car/hyundai-i20/`
   - `/car/hyundai-i10/`
   - `/car/dacia-sandero-stepway/`
   - `/car/mg-5/`
   - `/car/suzuki-swift/`
   - `/car/dacia-sandero/`
   - `/car/dacia-logan/`
   - `/car/suzuki-ertiga/`
7. Omit `/booking/`, `/search/`, `/admin/`, `/car/view/`, `/404/`, and query-string car URLs.
8. If the fleet changes often, generate the car URLs from Supabase in a small script or in `api/car.js`’s sibling function rather than editing the sitemap by hand after every car change.
9. Keep serving these files as static files on Vercel. Do not rewrite them to the car function.

### Files

- `robots.txt`
- `sitemap.xml`
- `vercel.json` only if a rewrite would catch these paths

### Verify

```bash
curl -I https://www.carrentalhammamet.com/robots.txt
curl -s https://www.carrentalhammamet.com/robots.txt
curl -I https://www.carrentalhammamet.com/sitemap.xml
curl -s https://www.carrentalhammamet.com/sitemap.xml
curl -I https://carrentalhammamet.com/robots.txt
curl -I https://carrentalhammamet.com/sitemap.xml
```

Done when:

- Both files return 200 on `www`.
- Apex requests redirect to the `www` files.
- `robots.txt` contains the sitemap URL.
- The sitemap contains `/car/kia-rio/` and does not contain `/admin/`, `/booking/`, or `/car/view/`.
- `https://www.carrentalhammamet.com/car/` still returns the fleet page, not a car 404.

## Phase 4 — Add structured data site-wide

Goal: the homepage identifies the business, car pages identify each rental car, and the FAQ page can expose real questions.

### Tasks

1. Confirm the public business name, phone, email, street address, and hours before writing schema. The values below are what `/contact/` currently shows. Do not publish them in JSON-LD until they are confirmed.
2. Add one JSON-LD block to `index.html` with `AutoRental` or `LocalBusiness`, plus `Organization`.
   - Name: JK Car
   - URL: `https://www.carrentalhammamet.com/`
   - Telephone and email from the confirmed contact details
   - Address: Avenue Habib Bourguiba, Hammamet 8050, Tunisia
   - Area served: Hammamet, and the pickup places the booking form actually offers
   - Opening hours matching the confirmed contact hours
3. Keep Product JSON-LD on car pages in `lib/car-render.js`. After Phase 1 this already emits name, description, image, price in TND, seats, gearbox, luggage, and fuel. Extend the seller block only with confirmed business details.
4. Add FAQPage JSON-LD only after Phase 5 replaces the template questions. The schema text must match the visible FAQ text exactly.
5. Do not add FAQ schema to the current `/faqs/` page. Those answers mention a free trial, a mobile app, and state borders.
6. Do not add review or aggregateRating markup. The site has no verified review feed.

### Files

- `index.html`
- `lib/car-render.js`
- `faqs/index.html` after Phase 5
- `contact/index.html` if the confirmed NAP is repeated there in schema as well

### Verify

```bash
curl -s https://www.carrentalhammamet.com/ | findstr /C:"application/ld+json" /C:"AutoRental" /C:"Hammamet"
curl -s https://www.carrentalhammamet.com/car/kia-rio/ | findstr /C:"\"@type\":\"Product\"" /C:"TND"
curl -s https://www.carrentalhammamet.com/faqs/ | findstr /C:"FAQPage" /C:"free trial"
```

Done when:

- Homepage HTML contains one LocalBusiness or AutoRental block with the confirmed name, address, and phone.
- `/car/kia-rio/` Product schema price matches the visible daily price.
- `/faqs/` contains FAQPage only after the visible questions are the real Hammamet questions.
- Google’s Rich Results Test, or an equivalent JSON parse of the script tag, accepts the homepage and one car page.

## Phase 5 — Replace the template FAQ page

Goal: `/faqs/` answers the questions customers actually ask about renting from JK Car in Hammamet, and it matches the homepage FAQ.

### Tasks

1. Replace the template questions in `faqs/index.html`. Remove:
   - free trial
   - mobile app
   - state or international borders as a generic template answer
   - vague “typically 21” and “depends on the rental company” wording
2. Use the homepage FAQ as the starting set, then add the missing rental questions:
   - What documents do I need to rent a car?
   - How do I book a car with JK Car?
   - Can I pick up the car at Enfidha-Hammamet airport?
   - Can I return the car in a different city in Tunisia?
   - How is the rental price calculated?
   - Are the cars manual or automatic?
   - Why does a car show as unavailable?
   - What is the minimum driver age?
   - Is insurance included?
   - Can someone else drive the car?
   - What deposit or payment method do you take?
   - What are the office hours in Hammamet?
3. Answer only with facts the agency confirms. The car template currently says full payment at booking, the booking page says pay at the agency, and the homepage says insurance depends on the car. Resolve those conflicts before publishing the answers.
4. Keep the answers in the HTML. The accordion in `assets/jkcar/faq.js` can still collapse them, but the answer text must be present without JavaScript.
5. Update the homepage FAQ in `index.html` so both pages say the same thing.
6. Add a visible link from the homepage FAQ section to `/faqs/`.
7. Write the Phase 2 FAQ title and description as part of this replacement if Phase 2 has not already done it.

### Files

- `faqs/index.html`
- `index.html`
- `assets/jkcar/faq.js`
- `assets/jkcar/locales/en.json` and the other locale files if the FAQ strings are translated there
- `terms-conditions/index.html` if an answer depends on a term that is still template text
- `car/view/index.html` if the payment or insurance wording on car pages conflicts with the FAQ

### Verify

```bash
curl -s https://www.carrentalhammamet.com/faqs/ | findstr /C:"free trial" /C:"mobile app" /C:"state or international" /C:"Enfidha" /C:"Hammamet"
curl -s https://www.carrentalhammamet.com/ | findstr /C:"What documents do I need"
```

Done when:

- `/faqs/` HTML contains none of the template questions.
- `/faqs/` HTML contains Hammamet or Enfidha, the document rules, and the confirmed hours.
- Homepage FAQ answers and `/faqs/` answers do not contradict each other.
- A browser check still opens and closes the accordion.

## Phase 6 — GEO entity signals and answer-ready content

Goal: an answer engine can state who JK Car is, where it operates, how to contact it, and what a renter should do, using the same facts on every page.

### Tasks

1. Choose one public name. Use `JK Car` everywhere unless the registered name is confirmed as `JK Cars`. Update `about/index.html`, which currently says JK Cars.
2. Put the confirmed name, address, phone, email, and hours in the homepage footer and on `/contact/`. Today the homepage has no phone, address, or hours.
3. Rewrite the homepage H1 and intro in `index.html`. Replace `Quick and affordable car rentals` and `city car rentals` with copy that says JK Car rents cars in Hammamet, Tunisia.
4. Resolve the support claim. The homepage says `24/7 support`. `/contact/` lists Monday–Saturday 8:00–20:00 and Sunday 9:00–18:00. Publish one version.
5. Add a short service-area paragraph: Hammamet office, Enfidha-Hammamet airport, and the other pickup places the search form supports.
6. Link the main entities in plain HTML:
   - homepage to `/car/`, `/faqs/`, `/contact/`, `/airport-transfers/`
   - each car page already links related cars after Phase 1
   - `/faqs/` to `/contact/` and `/car/`
7. Format each FAQ as a question heading followed by a direct first sentence, then the conditions. Example shape: `You need a valid driver’s license and a valid ID.` Then the pickup reminder.
8. Keep authoritative pages specific:
   - `/about/` : who runs the agency, founded in Hammamet, what is actually offered
   - `/airport-transfers/` : airports, fixed prices already shown on the page
   - `/excursions/` : destination, duration, group size, price in DT
   - car pages: model, year, seats, gearbox, luggage, fuel, daily price
9. Remove or replace footer credits that identify the site as a Webflow template. Several pages still say `Designed by Webestica, Powered by Webflow`. Social icons currently point at the generic Facebook, Instagram, LinkedIn, and Twitter home pages. Point them at the real profiles or remove them.
10. Optional after the entity facts are stable: add `llms.txt` with the business name, Hammamet address, confirmed phone, canonical URL, and links to `/car/`, `/faqs/`, and `/contact/`. This is secondary to the HTML facts.
11. Do not add hreflang until each language has its own URL. The current language switch changes text in the browser only, and `html lang` stays `en`.

### Files

- `index.html`
- `about/index.html`
- `contact/index.html`
- `faqs/index.html`
- `car/index.html`
- `car/view/index.html`
- `lib/car-render.js`
- `airport-transfers/index.html`
- `excursions/index.html`
- footer markup in the public `index.html` files
- `llms.txt` if added
- `site.webmanifest`

### Verify

```bash
curl -s https://www.carrentalhammamet.com/ | findstr /C:"Hammamet" /C:"+216" /C:"24/7" /C:"JK Cars"
curl -s https://www.carrentalhammamet.com/about/ | findstr /C:"JK Cars" /C:"JK Car"
curl -s https://www.carrentalhammamet.com/contact/ | findstr /C:"Avenue Habib Bourguiba" /C:"8:00"
curl -s https://www.carrentalhammamet.com/faqs/ | findstr /C:"driver"
```

Done when:

- Homepage HTML contains Hammamet, the confirmed phone, and the confirmed hours.
- Homepage HTML no longer claims 24/7 support unless that is the confirmed policy.
- About, contact, and homepage use the same business name.
- `/faqs/` answers start with a direct sentence an answer engine can quote.
- Footer credits no longer describe the site as the Webflow template.

## Phase 7 — Verify with curl checks and re-crawl

Goal: prove the live HTML, not the JavaScript-rendered page, now carries the SEO and GEO facts.

### Tasks

1. Run the curl checks below against production after Phases 1–6 are deployed.
2. Re-check both hosts: `https://carrentalhammamet.com` and `https://www.carrentalhammamet.com`.
3. Fetch the homepage as GPTBot and Googlebot and confirm the Hammamet text is in that HTML.
4. Open `/car/kia-rio/` in a browser and confirm booking, gallery, and currency switching still work.
5. Submit `https://www.carrentalhammamet.com/sitemap.xml` in Google Search Console after the file returns 200.
6. Re-crawl the homepage, one car page, `/faqs/`, and `/contact/` and compare them with this checklist.

### Files

No new source files. This phase checks the deployed site.

### Verify

```bash
curl -I https://carrentalhammamet.com/
curl -s https://www.carrentalhammamet.com/ | findstr /C:"<title>" /C:"Hammamet" /C:"application/ld+json" /C:"Carent" /C:"template"
curl -s https://www.carrentalhammamet.com/car/kia-rio/ | findstr /C:"Kia Rio | JK Car" /C:"120 DT" /C:"application/ld+json"
curl -I "https://www.carrentalhammamet.com/car/view/?slug=nonexistent"
curl -I https://www.carrentalhammamet.com/robots.txt
curl -s https://www.carrentalhammamet.com/robots.txt
curl -s https://www.carrentalhammamet.com/sitemap.xml
curl -s https://www.carrentalhammamet.com/faqs/ | findstr /C:"free trial" /C:"Hammamet"
curl -s https://www.carrentalhammamet.com/contact/ | findstr /C:"Hammamet" /C:"+216"
curl -s -A "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)" https://www.carrentalhammamet.com/ | findstr /C:"Hammamet"
curl -s -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" https://www.carrentalhammamet.com/car/kia-rio/ | findstr /C:"Kia Rio"
```

Done when all of these are true:

- Apex `/` redirects to `https://www.carrentalhammamet.com/`.
- Homepage title and description mention Hammamet, and the template strings are gone.
- `/car/kia-rio/` raw HTML contains the model, price, and Product schema.
- Unknown car slugs return 404.
- `robots.txt` and `sitemap.xml` return 200 and list the public URLs.
- Homepage JSON-LD names the confirmed business and Hammamet address.
- `/faqs/` has the real questions and no template questions.
- GPTBot and Googlebot receive the same Hammamet and Kia Rio HTML.
- Search Console has the sitemap, and the inspected homepage and one car URL show the new title.

## Out of scope for this sequence

These showed up in the audit and can follow Phase 7:

- Server-render the `/car/` fleet list, which is still filled by `assets/jkcar/fleet-pages.js`.
- Compress or defer `assets/jkcar/intro.mp4` (about 4.4 MB, about 8.6 seconds).
- Make unknown non-car URLs use the branded `404/index.html` with status 404. Today those URLs return Vercel’s plain 404 text.
- Add crawlable language URLs before any hreflang work.
