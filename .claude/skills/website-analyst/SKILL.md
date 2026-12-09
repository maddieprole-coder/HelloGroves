---
name: website-analyst
description: Analyse a live website's layout, on-page and technical SEO, and its local presence / Google Business Profile (GBP), then give a prioritised fix list. Use when the user gives a URL and asks to review, audit, analyse or improve a website, its design or layout, its Google ranking, its SEO, or its Google Business Profile / Google Maps listing.
---

# Website analyst: layout, SEO and GBP

Produce an evidence-based review of one website, grounded in what the page actually renders, not guesses. Three lenses: **Layout & UX**, **SEO**, **Local / Google Business Profile**.

## 1. Collect evidence

Run the collector (Playwright and Chromium are already installed in cloud sessions). Put output in the scratchpad, not the repo:

```bash
node .claude/skills/website-analyst/scripts/audit.js <url> <scratchpad>/site-audit
```

It writes `report.json` plus `desktop-fold.png`, `desktop-full.png`, `mobile-fold.png` and `mobile-full.png`.

- **Look at the screenshots** with the Read tool. Layout judgement comes from seeing the page, not only from numbers.
- If the site has several key pages (services, contact, location pages), run the script on 2–4 of them from `seo.links.internal`. Don't crawl the whole site.
- If the URL fails to load, say so and stop; don't invent findings.

## 2. Layout & UX: what to check

Use the screenshots plus `views.*.layout`:

- **First impression (above the fold):** is it immediately clear what the business does, where, and what to do next? Is there a clear primary call to action (call, book, quote, visit)? On mobile, is the phone number or CTA visible without scrolling? (`aboveFold`)
- **Visual hierarchy:** one obvious H1, scannable sections, consistent spacing, alignment and type scale, no walls of text, sensible contrast.
- **Mobile:** no horizontal scroll (`horizontalOverflow`), tap targets ≥ 44×44 px (`smallTapTargets`), body text ≥ 16px ideally and never < 14px (`tinyText`), menus usable, nothing cut off.
- **Trust:** reviews/testimonials, photos of real work/people/premises, accreditations, clear contact details, up-to-date copyright/content.
- **Speed:** `perf.lcpMs` (good < 2500ms), `transferKB` (heavy > 3000KB), `oversized` images, `consoleErrors`, `failedRequests`.
- **Accessibility basics:** alt text, contrast, readable fonts, labelled form fields.

## 3. SEO: what to check

From `views.desktop.seo` and the top-level fields:

- **Title:** present, unique, 30–60 chars, includes main service + location + brand.
- **Meta description:** 70–160 chars, written to earn the click, includes a CTA.
- **Headings:** exactly one H1 that states the service/location; logical H2/H3 outline; no skipped levels used for styling.
- **Content:** enough substance (thin if < ~300 words on a key page); target service + town terms used naturally; dedicated pages per main service and per area served.
- **Technical:** HTTPS; `canonical` set and correct; no accidental `noindex` (`robotsMeta`, `headers.x-robots-tag`); `robots.txt` doesn't block the site; `sitemap.xml` exists; `lang` set; viewport meta present; favicon.
- **Images:** `missingAltCount`, oversized images, lazy loading below the fold.
- **Internal linking:** key pages reachable from the homepage; descriptive link text.
- **Social sharing:** Open Graph title/description/image.
- **Structured data:** `structuredDataTypes` should include `LocalBusiness` (or a specific subtype such as `Restaurant`, `Store`, `HomeAndConstructionBusiness`) with name, address, telephone, openingHours, geo, url, sameAs (GBP + socials). Suggest a ready-to-paste JSON-LD block if missing or incomplete.

## 4. Local presence / Google Business Profile

The site can be checked directly; the GBP listing itself usually can't be read from here (Google blocks automated access and the GBP API needs the owner's login). So:

**On the website (from `views.*.local`):**
- **NAP consistency:** business Name, Address and Phone identical everywhere on the site, and matching GBP exactly (same format, same number, same suite/unit).
- Click-to-call `tel:` links; address in text (not only in an image); opening hours on the site.
- Google Map embed or directions link; a "leave us a review" link to Google (`reviewLinks`).
- `LocalBusiness` schema matching the GBP details; `sameAs` linking to the GBP/Maps URL.
- A contact/location page per location; area/service pages for towns served.

**On the GBP listing:** ask the user for their GBP / Google Maps link, or to paste or screenshot the listing. If they do, try a web search for the business name + town to see what Google shows publicly. Then review against this checklist:
- Correct primary category (most important ranking factor you control) and relevant secondary categories.
- Name matches real-world signage (no keyword stuffing, which risks suspension).
- Address/service area, phone and website URL correct; the website link ideally tagged with UTM (`?utm_source=google&utm_medium=organic&utm_campaign=gbp`) so GBP traffic shows in analytics.
- Hours, special/holiday hours, attributes, services/products filled in with descriptions.
- Business description (750 chars) uses natural service + location wording.
- Photos: logo, cover, exterior, interior, team, work; recent uploads.
- Reviews: count, average rating, recency, and whether the owner replies to them all.
- Posts (offers, updates, events) in the last 30 days; Q&A answered.

If the user can't provide the listing, give the checklist as "things to verify in your GBP dashboard" rather than claiming facts about it.

## 5. Report

Write the report as a shareable artifact or doc if the user wants to pass it on; otherwise reply in chat. Structure:

1. **Summary:** 3–5 sentences, an overall score out of 10 for each of Layout, SEO and Local/GBP, and the single most valuable fix.
2. **Top priorities:** the 5–10 highest-impact fixes, ordered by impact ÷ effort. For each: what's wrong (with evidence: the measured value, screenshot observation or element), why it matters, and exactly how to fix it.
3. **Detailed findings:** grouped by Layout, SEO and Local/GBP; each item ✅ good / ⚠️ improve / ❌ problem.
4. **Ready-to-use fixes:** rewritten title and meta description, suggested H1, a LocalBusiness JSON-LD block, GBP description draft — whatever applies.
5. **What I couldn't check:** e.g. GBP insights, Search Console data, rankings, backlinks.

Rules:
- Every finding cites evidence. Don't report a problem you didn't observe.
- Be specific to this business and its location; avoid generic SEO advice.
- Never promise rankings.
- Keep the user's private data out of anything sent to external services.
