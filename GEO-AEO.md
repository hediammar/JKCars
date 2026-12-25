# JK Car GEO and AEO

Site: [https://www.carrentalhammamet.com](https://www.carrentalhammamet.com)  
French site: [https://www.carrentalhammamet.com/fr/](https://www.carrentalhammamet.com/fr/)  
Apex [https://carrentalhammamet.com](https://carrentalhammamet.com) redirects to `www`.  
Project: `C:\Users\youss\Desktop\OrcaTech\JKCar`  
Date: 25 December 2026

This file is the working note for generative engine optimization and answer engine optimization. `SEO-GEO-PLAN.md` remains the older SEO sequence. Use this file when a search engine, map result, or AI answer needs to say who JK Car is and what a renter should do.

## What GEO and AEO mean here

GEO, generative engine optimization, is the work that helps ChatGPT, Gemini, Perplexity, Claude, and similar tools identify JK Car as the Hammamet rental agency and quote the same facts the website publishes.

AEO, answer engine optimization, is the work that makes those facts easy to quote: a direct first sentence, the same rule on every page, crawlable HTML, and schema that matches the visible text.

The two jobs share one rule. Publish only facts the agency has confirmed, and publish them in the first HTML response.

## Confirmed facts

Use these values everywhere. Do not invent a second phone, email, age rule, or payment rule.

| Fact | Published value |
| --- | --- |
| Name | JK Car |
| Website | https://www.carrentalhammamet.com/ |
| French website | https://www.carrentalhammamet.com/fr/ |
| Address | Avenue Habib Bourguiba, Hammamet 8050, Tunisia |
| Phone | +216 22 349 888 |
| Email | contact@carrentalhammamet.com |
| Hours | Monday to Saturday, 8:00 AM to 8:00 PM. Sunday, 9:00 AM to 6:00 PM |
| Service | Car rental in Hammamet, Tunisia. Airport transfers and excursions are separate services |
| Minimum rental | 2 days |
| Price | Daily price multiplied by the number of rental days, counting the pick-up day and the return day |
| Gearbox | Every car in the fleet has a manual gearbox |
| Documents | A valid driving licence and a valid ID |
| Driver requirement | A valid driving licence |
| Payment | Full payment is due at booking |
| One-way return | The car can be returned at a different place in Tunisia |
| Pickup | Hammamet office, plus the places offered in the search box, including Enfidha-Hammamet Airport and Tunis-Carthage Airport |

Airport transfer prices, which are separate from car rental:

| Airport | Sedan price |
| --- | --- |
| Tunis-Carthage | 150 DT |
| Enfidha-Hammamet | 110 DT |
| Monastir | 200 DT |

A sedan is for 1 to 3 passengers. A 7-seat vehicle adds 60 DT from 4 passengers. Two sedans are used from 7 passengers.

## Facts the site does not publish

Answer engines should not fill these gaps. The FAQ already says the website does not publish them.

- Deposit amount
- Fuel policy
- Google reviews or a star rating
- A Libya travel rule
- Written permission to take a rental car into another country
- Owner name
- Social profile URLs
- Card brands

Google reviews must come from the Google Business Profile. Do not add `AggregateRating` or invented review text.

## Current status

The local project already contains the corrected GEO and AEO facts. The live site on 25 December 2026 still shows an older version.

Live site, checked today:

- `https://www.carrentalhammamet.com/llms.txt` still lists `+216 72 123 456`, `+216 98 765 432`, and `info@jkcars.tn`.
- `https://www.carrentalhammamet.com/faqs/` still says the deposit and payment method must be confirmed, because the booking page and the car page disagreed.
- The live driver-age answer still says JK Car does not publish one minimum age for every car.
- The live FAQ footer still shows the old phone numbers and `info@jkcars.tn`.

Local project:

- Phone, email, licence rule, full payment at booking, and the 2-day minimum are in the homepage, FAQ, car template, booking copy, locales, and `llms.txt`.
- French URLs under `/fr/` are in the local sitemap.
- These local changes are unpublished until they are committed and deployed.

## Where the facts live

| Surface | What an answer engine should read |
| --- | --- |
| Homepage `/` and `/fr/` | Who JK Car is, Hammamet, hours, phone, email, 17 rental FAQs |
| `/faqs/` and `/fr/faqs/` | 17 rental FAQs plus 9 visitor driving questions |
| `/car/` and each `/car/<slug>/` | Fleet names, daily prices, car facts, licence and payment rules |
| `/contact/` | Address, phone, email, hours |
| `/about/` | Agency in Hammamet, pickup places |
| `/airport-transfers/` | Fixed transfer prices |
| `/llms.txt` | Short English and French fact sheet |
| `robots.txt` | Public pages allowed for search and AI crawlers, `/admin/` blocked |

The visitor driving questions on `/faqs/` are general Tunisia driving information. They are not JK Car rental rules.

## Answer-ready rental questions

Each answer starts with a sentence that can be quoted on its own.

1. What documents do I need to rent a car?
2. How do I book a car?
3. Where can I pick up a JK Car rental?
4. Can I return the car at a different place?
5. How is the rental price calculated?
6. What is the minimum rental period?
7. Are your cars manual or automatic?
8. Why does a car show as not available?
9. Can I pick up the car at Enfidha-Hammamet or Tunis-Carthage airport?
10. Can I take the rental car to Libya?
11. Is insurance included?
12. What deposit do you take?
13. What is the fuel policy?
14. What is the minimum driver age?
15. Can someone else drive the car?
16. Are cars available in every season?
17. What are the office hours in Hammamet?

Current local answers that must stay aligned:

- Driver age question: `You need a valid driving licence. That is the driver requirement.`
- Deposit question: `Full payment is due at booking. JK Car does not publish a deposit amount on this website. Contact JK Car before you book to confirm the deposit.`
- Minimum rental: `The minimum rental is 2 days.`

Car pages use the same rental rules:

- `A valid driving licence is required to rent a car.`
- `Full payment is due at booking.`

## Schema already in the local project

Schema text must match the visible page. French pages localize the JSON-LD in `lib/fr-html.js`.

| Page | Schema |
| --- | --- |
| Homepage, contact, about, FAQ, airport transfers, car template | `AutoRental` + `LocalBusiness`, plus `Organization` |
| Homepage | `FAQPage` with 17 questions |
| `/faqs/` | `FAQPage` with 26 questions, plus breadcrumbs and business schema |
| `/car/` | `ItemList` of the current fleet |
| Each car page | `Product`, daily `Offer` in TND, seller `AutoRental`, breadcrumbs |
| `/airport-transfers/` | `Service` with the three fixed offers |

Business schema uses `@id` `https://www.carrentalhammamet.com/#autorental`, the confirmed phone, email, Hammamet address, opening hours, and `areaServed` for Hammamet, Enfidha-Hammamet Airport, Tunis-Carthage Airport, Monastir Airport, Tunis, Sousse, Djerba, Sfax, and Tunisia.

Do not add review schema.

## Files

- `llms.txt`
- `robots.txt`
- `templates/home-view.html`
- `templates/fleet-view.html`
- `templates/car-view.html`
- `faqs/index.html`
- `contact/index.html`
- `about/index.html`
- `airport-transfers/index.html`
- `lib/car-render.js`
- `lib/page-render.js`
- `lib/fleet-html.js`
- `lib/fr-html.js`
- `assets/jkcar/locales/en.json` and the other locale files
- `assets/jkcar/i18n.js`
- `sitemap.xml`

## Rules for later edits

1. Change a rental fact in every place it appears: visible HTML, FAQ schema, locales, car template, booking copy, and `llms.txt`.
2. Keep the FAQ schema text identical to the visible FAQ text.
3. Keep English and French answers equivalent.
4. Leave `/booking/` and `/search/` on `noindex`.
5. Keep AI crawlers allowed on public pages. `robots.txt` already allows GPTBot, ChatGPT-User, Google-Extended, Anthropic-AI, ClaudeBot, and PerplexityBot.
6. Do not publish jkrentcar.com. That old domain is unused.
7. After a fact changes, restart the local server if a French page still shows the previous sentence. The French renderer caches locale phrases in the running process.

## Remaining work

Local GEO and AEO copy is in place. These items are still open:

1. Publish the local project so the live site uses `+216 22 349 888`, `contact@carrentalhammamet.com`, the licence rule, full payment at booking, the 2-day minimum, and the fuller `llms.txt`.
2. `/terms-conditions/` now states the confirmed rental rules. `/privacy-policy/` now states the booking, contact, and newsletter details the site actually asks for.
3. Collect real Google reviews on the Business Profile. The profile must use `https://www.carrentalhammamet.com` and `+216 22 349 888`. Reviews cannot be written by the website.
4. After publish, inspect the homepage, `/faqs/`, `/car/kia-rio/`, `/contact/`, `/llms.txt`, and the matching `/fr/` URLs in Search Console.
5. Crawlable URLs for Italian, Spanish, German, Polish, and Arabic can follow later. French already has `/fr/`.

## Local check

```bash
node scripts/car-ssr-server.mjs
```

Then confirm the raw HTML, not only the browser view:

```bash
curl -s http://localhost:4173/ | findstr /C:"Hammamet" /C:"+216 22 349 888" /C:"FAQPage" /C:"AutoRental" /C:"valid driving licence" /C:"Full payment is due at booking"
curl -s http://localhost:4173/faqs/ | findstr /C:"valid driving licence" /C:"Full payment is due at booking" /C:"minimum rental is 2 days" /C:"FAQPage"
curl -s http://localhost:4173/fr/faqs/ | findstr /C:"permis de conduire valide" /C:"paiement intégral"
curl -s http://localhost:4173/llms.txt
curl -s http://localhost:4173/car/kia-rio/ | findstr /C:"A valid driving licence is required" /C:"Full payment is due at booking" /C:"Product"
curl -s http://localhost:4173/airport-transfers/ | findstr /C:"150" /C:"110" /C:"200" /C:"Service"
```

Done locally when:

- Homepage, FAQ, car, contact, and `llms.txt` use the same name, phone, email, hours, licence rule, payment rule, and 2-day minimum.
- FAQ schema matches the visible answers.
- No public page states a 21 or 25 driver age, or a pay-at-the-agency rule.
- `/terms-conditions/` states the licence rule, full payment at booking, the 2-day minimum, insurance, and cancellation rules already published on the car pages.
