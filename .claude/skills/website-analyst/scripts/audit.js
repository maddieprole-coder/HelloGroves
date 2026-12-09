#!/usr/bin/env node
// Website evidence collector for the website-analyst skill.
// Usage: node audit.js <url> <outDir>
// Loads the page at desktop and mobile sizes, takes screenshots, and writes
// report.json with layout, SEO and local-business (GBP) signals.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [, , url, outDir = './site-audit'] = process.argv;
if (!url) { console.error('Usage: node audit.js <url> <outDir>'); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });

const VIEWPORTS = {
  desktop: { width: 1366, height: 900 },
  mobile: { width: 390, height: 844, isMobile: true, hasTouch: true },
};

// Runs inside the page.
function collect(vp) {
  const q = (s) => Array.from(document.querySelectorAll(s));
  const meta = (n) => (document.querySelector(`meta[name="${n}"]`) || document.querySelector(`meta[property="${n}"]`))?.content || null;
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const text = document.body ? document.body.innerText : '';

  // Layout: horizontal overflow, small tap targets, tiny text, above-the-fold content.
  const docW = document.documentElement.scrollWidth, winW = window.innerWidth;
  const overflowing = q('body *').filter(el => { const r = el.getBoundingClientRect(); return visible(el) && r.right > winW + 2; })
    .slice(0, 15).map(el => ({ tag: el.tagName.toLowerCase(), cls: el.className?.toString().slice(0, 60), right: Math.round(el.getBoundingClientRect().right) }));
  const tappables = q('a[href], button, input, select, textarea, [role=button]').filter(visible);
  const smallTargets = tappables.filter(el => { const r = el.getBoundingClientRect(); return r.width < 44 || r.height < 44; })
    .slice(0, 25).map(el => { const r = el.getBoundingClientRect(); return { tag: el.tagName.toLowerCase(), text: (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) }; });
  const tinyText = new Set();
  q('p, span, a, li, td, label, small, div').forEach(el => {
    if (!visible(el) || !el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < (vp === 'mobile' ? 14 : 12)) tinyText.add(`${fs}px: ${el.innerText.trim().slice(0, 40)}`);
  });
  const fold = window.innerHeight;
  const aboveFold = {
    headings: q('h1,h2').filter(e => visible(e) && e.getBoundingClientRect().top < fold).map(e => e.innerText.trim().slice(0, 80)),
    ctas: q('a,button').filter(e => visible(e) && e.getBoundingClientRect().top < fold && /book|call|contact|quote|order|buy|shop|enquir|get started|visit|directions/i.test(e.innerText)).map(e => e.innerText.trim().slice(0, 40)),
    phoneVisible: q('a[href^="tel:"]').some(e => visible(e) && e.getBoundingClientRect().top < fold),
  };

  // SEO
  const headings = q('h1,h2,h3,h4,h5,h6').map(h => ({ level: +h.tagName[1], text: h.innerText.trim().slice(0, 100) }));
  const imgs = q('img');
  const links = q('a[href]').map(a => a.href);
  const host = location.hostname;
  const jsonld = q('script[type="application/ld+json"]').map(s => { try { return JSON.parse(s.textContent); } catch { return { parseError: s.textContent.slice(0, 200) }; } });

  // Local business / GBP signals on the site
  const tel = [...new Set(q('a[href^="tel:"]').map(a => a.getAttribute('href').replace('tel:', '').trim()))];
  const phoneText = [...new Set((text.match(/(\+?\d[\d\s().-]{8,}\d)/g) || []).map(s => s.trim()))].slice(0, 10);
  const postcodes = [...new Set(text.match(/\b[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}\b/g) || [])];
  const zips = [...new Set(text.match(/\b[A-Z]{2} \d{5}(-\d{4})?\b/g) || [])];
  const mapEmbed = q('iframe').some(f => /google\.[^/]+\/maps|maps\.google/.test(f.src));
  const mapLinks = links.filter(h => /google\.[^/]+\/maps|maps\.app\.goo\.gl|g\.page|goo\.gl\/maps/.test(h));
  const reviewLinks = links.filter(h => /search\.google\.com\/local\/writereview|g\.page\/r\/|\/review/i.test(h));
  const social = links.filter(h => /facebook|instagram|linkedin|tiktok|twitter|x\.com|youtube/.test(h));
  const hours = /\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b.{0,30}\d{1,2}[:.]?\d{0,2}\s?(am|pm)?/i.test(text);

  return {
    viewport: vp,
    layout: { horizontalOverflow: docW > winW + 2, docWidth: docW, windowWidth: winW, overflowingElements: overflowing, smallTapTargets: smallTargets, smallTapTargetCount: tappables.filter(el => { const r = el.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).length, tappableCount: tappables.length, tinyText: [...tinyText].slice(0, 20), aboveFold, pageHeight: document.documentElement.scrollHeight },
    seo: {
      title: document.title, titleLength: document.title.length,
      metaDescription: meta('description'), metaDescriptionLength: (meta('description') || '').length,
      canonical: document.querySelector('link[rel=canonical]')?.href || null,
      robotsMeta: meta('robots'), lang: document.documentElement.lang || null,
      viewportMeta: meta('viewport'),
      openGraph: { title: meta('og:title'), description: meta('og:description'), image: meta('og:image'), url: meta('og:url') },
      twitterCard: meta('twitter:card'),
      favicon: !!document.querySelector('link[rel*=icon]'),
      headings, h1Count: headings.filter(h => h.level === 1).length,
      wordCount: text.split(/\s+/).filter(Boolean).length,
      images: { total: imgs.length, missingAlt: imgs.filter(i => !i.hasAttribute('alt')).map(i => i.currentSrc || i.src).slice(0, 20), missingAltCount: imgs.filter(i => !i.hasAttribute('alt')).length, noLazy: imgs.filter(i => i.loading !== 'lazy').length, oversized: imgs.filter(i => i.naturalWidth > 2 * i.clientWidth && i.clientWidth > 0 && i.naturalWidth > 1200).map(i => ({ src: (i.currentSrc || i.src).slice(0, 120), natural: i.naturalWidth, shown: i.clientWidth })).slice(0, 10) },
      links: { internal: [...new Set(links.filter(h => { try { return new URL(h).hostname === host; } catch { return false; } }))], externalCount: links.filter(h => { try { return new URL(h).hostname !== host; } catch { return false; } }).length },
      structuredData: jsonld,
      structuredDataTypes: jsonld.flatMap(j => [].concat(j['@graph'] || j)).map(j => j && j['@type']).filter(Boolean),
    },
    local: { telLinks: tel, phoneNumbersInText: phoneText, ukPostcodes: postcodes, usZips: zips, googleMapEmbed: mapEmbed, mapLinks: [...new Set(mapLinks)], reviewLinks: [...new Set(reviewLinks)], socialLinks: [...new Set(social)], openingHoursMentioned: hours },
  };
}

async function fetchText(ctx, u) {
  try { const r = await ctx.request.get(u, { timeout: 15000 }); return { status: r.status(), body: (await r.text()).slice(0, 5000) }; }
  catch (e) { return { error: String(e.message || e).slice(0, 200) }; }
}

(async () => {
  const browser = await chromium.launch();
  const report = { url, fetchedAt: new Date().toISOString(), views: {} };
  for (const [name, vp] of Object.entries(VIEWPORTS)) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const consoleErrors = [];
    page.on('console', m => m.type() === 'error' && consoleErrors.push(m.text().slice(0, 200)));
    const failed = [];
    page.on('requestfailed', r => failed.push(r.url().slice(0, 150)));
    const t0 = Date.now();
    const resp = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    const loadMs = Date.now() - t0;
    await page.waitForTimeout(1500);
    const perf = await page.evaluate(async () => {
      const n = performance.getEntriesByType('navigation')[0] || {};
      const res = performance.getEntriesByType('resource');
      const lcp = await new Promise(done => {
        try { new PerformanceObserver(l => done(l.getEntries().pop())).observe({ type: 'largest-contentful-paint', buffered: true }); } catch { done(null); }
        setTimeout(() => done(null), 1000);
      });
      return { domContentLoadedMs: Math.round(n.domContentLoadedEventEnd || 0), requests: res.length, transferKB: Math.round(res.reduce((a, r) => a + (r.transferSize || 0), 0) / 1024) + Math.round((n.transferSize || 0) / 1024), lcpMs: lcp ? Math.round(lcp.startTime) : null };
    });
    const data = await page.evaluate(collect, name);
    await page.screenshot({ path: path.join(outDir, `${name}-fold.png`) });
    await page.screenshot({ path: path.join(outDir, `${name}-full.png`), fullPage: true });
    report.views[name] = { status: resp && resp.status(), finalUrl: page.url(), loadMs, perf, consoleErrors: consoleErrors.slice(0, 10), failedRequests: failed.slice(0, 10), ...data };
    if (name === 'desktop' && /^https?:/.test(page.url())) {
      const origin = new URL(page.url()).origin;
      report.https = page.url().startsWith('https://');
      report.robotsTxt = await fetchText(ctx, origin + '/robots.txt');
      report.sitemapXml = await fetchText(ctx, origin + '/sitemap.xml');
      const hdrs = resp ? resp.headers() : {};
      report.headers = { 'x-robots-tag': hdrs['x-robots-tag'] || null, 'content-type': hdrs['content-type'] || null, server: hdrs['server'] || null };
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  console.log(`Wrote ${path.join(outDir, 'report.json')} and screenshots to ${outDir}`);
})().catch(e => { console.error('Audit failed:', e.message); process.exit(1); });
