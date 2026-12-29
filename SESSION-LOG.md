# Session log

## 2026-10-02 → 10-03 — rebuild of portfolio-han.figma.site

**Done**
- Recon: 7 pages × 3 Figma breakpoint frames; assets (103), fonts, behaviours pulled from the page JSON and runtime.
- Built all pages as static HTML/CSS/JS (no build step) and verified them against the live site with `tools/` (specdiff, textdiff, appeardiff, motiondiff, compare, sitecheck).
- Content decisions: desktop copy everywhere, More projects = home cards, typos fixed, god-of-war mobile order fixed, duplicated others collage dropped.
- Fixed the original's mobile bugs (ai title clip, kits-invest captions, others 80% opacity), rewrote alt text.
- Optimised assets: images 130→40MB (responsive WebP, SSIM ≥0.95 for 83/84), videos 149→34MB.
- First commit `20d4725` pushed to `main`.

**Next**: `TODO.md` (Grok URL, noindex, og:image, Pages setup).

**Resume**: start the local server with `npx http-server -p 8765 -c-1` from the repo root (Range support needed for video), then run the tools from `tools/`. Original snapshots and source media are in `.source/` (gitignored, local only).

## 2026-10-03 — deploy, then merge with the case-study site

**Done**
- Deployed to GitHub Pages; repo renamed `visual` → `portfolio`; work email scrubbed from history; commits now as Hannnnnnnnnnnn.
- Merged the three case studies from the (frozen) root site into `/portfolio/`: nav Product / Visual / About, root = Product list, AI read buttons (Claude / ChatGPT / Grok) on both lists, product-first About, `llms.txt`. Plan and checks in `MERGE-PLAN.md`. Live at `e13e348`.
- Fixed existing bugs found on the way: AI step titles clipped on mobile, About sr-only h1 overflow.

**Next**: `TODO.md` → product card media from Han, résumé years.

**Lessons**
- The checker only saw top-level pages; nested `product/*/` pages were silently skipped. Re-check what a tool enumerates whenever the site structure changes.
- Comparing rendered text across a restyle confounds itself (`text-transform` changes `innerText`); diff with the skin file blocked, then review the skin separately.

## 2026-10-03 (evening) — after cutover: polish and design system

**Done** (all live, last commit below)
- Design-system pass from extracted computed styles: one underline token (`--ul`), case type on the site scale, one secondary grey `#313131`, one 14px small size, case quotes at body size, site-wide focus ring, desktop nav gap 28px. Rules written up in `DESIGN-SYSTEM.md`.
- Fonts: compared current vs Source Serif 4 / Newsreader + Geist Mono / Instrument Serif + Geist on a private comparison page (https://claude.ai/artifact/HscWoArFH9mQHyRgz6kTyg); Han chose **Source Serif 4** — official unmodified variable WOFF2 (OFL Reserved Font Name, so no subset), licence in `assets/fonts/`.
- Product cards: desktop + phone recording pair from 800px (as on the case pages); phones show the phone recording at its own ratio; desktop clip never requested on phones.
- AI read row: "Read with" label above buttons named Claude / ChatGPT / Grok; grid from 1280 so it stays flush right.
- About bio in the rows' mono at label size (72ch cap). Labels above titles no longer underlined.
- KITS BF PLP banners stack on phones (were three 96px columns). God of War moved to the end of the Visual list, More projects and llms.txt.
- Résumé PDF replaced (five years, single portfolio link).

**Next**: `TODO.md` → "Waiting on Han" (five questions) and the Pre-order card media.

**Lessons**
- Before shipping a font, check its licence for a Reserved Font Name: subsetting an OFL font with an RFN makes a modified version that must be renamed. Ship the official file, or rename the subset.
- "Different heights" reports can point at the wrong pair of pages: measure the obvious pair first, and if it's identical, report the numbers and the likely other pair instead of guessing a fix.

## Lessons

1. **Read the source before measuring.** The page JSON (`behaviors`) and runtime code gave exact animation values; measuring alone got the appear curve and the easing wrong (`OUT_CUBIC` is played as CSS `ease-out`, not the bezier in the data).
2. **Verify the verifier.** Two tool bugs produced passing results that meant nothing: a patch that compared the mobile tree with itself, and a screenshot step that silently undid the patch. Guards (throw when the comparison target is wrong, re-check the patch right before capture) and a deliberate-regression test caught them.
3. **Never write off a diff without attributing it in code.** One-row pixel diffs I called "antialiasing" were missing underlines; a "hazy" image was an 80% opacity layer. Each became a new property in the code diff (decoration, effective opacity).
4. **Check what the comparison can't see.** Content changes shift layout, so the original is patched with the same decisions before comparing; fold position decides which blocks start armed, so appear checks union "at load" and "after scrolling".
5. **Figma Sites specifics**: borders are drawn inside the box; single-line text gets `-letter-spacing` padding; many frames have fractional fixed sizes; the runtime keeps only the visible breakpoint frame in the DOM; videos play only on screen.

## 2026-10-08 — Header & Homepage case (unlisted)

**Done**
- `product/header/` = the root site's `work-4.html` (same day) in this site's frame: head/nav/footer from the PLP page, `.frame*` → `.snap*`, assets in `assets/case/04-header/`, its CSS appended to `css/case.css`, its demo JS (6f0–6i) appended to `js/case.js`; the reduced-motion block no longer gives a demo's background video controls.
- **Unlisted**: `noindex, nofollow`, no canonical/OG, linked from nowhere (Product list, More projects, llms.txt). To list it: drop the robots line, add a card to the list, a More projects entry and an llms.txt section.
- `tools/sitecheck.mjs` skips `data:` URIs (the SVG lens map was reported as a missing file).
- Checks: sitecheck 0 problems on 12 pages; Playwright at 1440 and 375 — no page errors, no horizontal overflow, all four demos rendered and exercised; below 800px the demos open on Phone.
- Han decided to keep the root site's `work-4.html` as well ("일단 그대로 두자"), so this case exists twice: any edit goes to both. MERGE-PLAN's "root is frozen" still holds for the three original cases.

**Next**: hero recordings for this case (Han), desktop menu decision (Han), real-phone check of the phone product page.

## 2026-10-08 (later) — header case: Before / After, desktop and phone side by side

All in `product/header/` and the root site's `work-4.html` (kept in step, per the two-copies decision).

**Done**
- Decision 04: a paragraph on the sticky add to cart riding under the bar on product pages (owner: "important for sales"), and a **Before (live) / After** toggle in its demo. Before = the live theme as configured: `enable_sticky_header` is **off** on live (`188602614064`, read from `sections/header-group.json`), so the header scrolls away and there is no sticky ATC. The body sentence that said the vendor header "hides on scroll down" was corrected to match.
- Decisions 02 and 04: **desktop and phone at once** instead of a Device toggle. One copy of the markup; JS clones the frame for the phone (`6f0` in `js/case.js`). Device selectors moved from the radio to a `.dev--desk` class; both frames drawn at real size and scaled (1440 / 360) so they are the same height (columns 2.489 : 1). From 900px the demo widens past the 46rem text column (`.demo--wide`, `100vw − 374px` from 1200px). Decision 02 lost "Pointer on it": hover the desktop frame instead; the phone frame always holds the hover tint.
- Decision 01: real homepage captures, live vs draft (`188817080624`), 390px @2x, in two scrolling phone frames under the order diagram (`assets/case/04-header/home-{before,after}.jpg`, 0.8 + 0.56 MB). Region-modal and Klaviyo scripts were blocked during capture (the region modal redirected mid-scroll); the caption says pop-ups are hidden.
- Checks: Playwright at 1440 / 1024 / 390 on both sites — no page errors, no horizontal overflow, equal frame heights, Before/After and sticky ATC states as expected.

**Next**: `TODO.md` → "Header & Homepage case".

**Lessons**
- A "Before" is the live store as configured, not the vendor default. The vendor header hides on scroll; live has sticky switched off entirely. Read the live theme's settings before drawing or describing the old state.
- Don't hand-type the account name in URLs (`hannnnnnnnnnnn`): a wrong `n` count gave the owner two dead links. Copy it from `git remote -v`, and `curl` a link before giving it out.
- Side-by-side frames in a 46rem column make a 1440 canvas unreadable; widen the demo into the free right margin instead of shrinking both.

## 2026-10-22 — Header Revamp case split out (branch `case/header-revamp`, not on `main`)

**Done**
- New unlisted case `product/header-revamp/` (05), split from `product/header/` so it can carry the A/B test (23 Oct – 12 Nov 2026). Option A chosen by Han: header only; the homepage stays in the old case.
- Kept: problem (header paragraphs), device split, the counter-research, Decisions 02–05 → 01–04 with their demos. Dropped: carousel data, homepage stack, bottle, footer (Han: leave the footer out).
- Every value in Decisions 01–04 checked against the variant theme `189168779568`: its `header.liquid` / `header-drawer.liquid` are byte-identical to `feature/header-liquid-glass` `2f854c6`; live (control) still has `enable_sticky_header: false`.
- One sentence changed: the desktop menu button is decided **after** the A/B result (Han), not "watched after launch".
- New sections: 4 How I'm testing it, 5 Outcome (pending), What I can't claim (prefilled), 6 What's next. `sitecheck` passes.

**Next**: `TODO.md` → "Header Revamp case".

**Lessons**
- Chained string replacements for renumbering (5→4, then 4→3 …) collapse every number into 1. Renumber in one regex pass.

## 2026-10-23 — Header Revamp case deployed (unlisted) and demo fixes

**Done** (all on `main` and `case/header-revamp`, live)
- Merged to `main` (`e5797b9`), still unlisted: noindex, no Product-list card, not in `llms.txt`.
- Decision 02: phone frame capped at 360px (`b4b2c4c`) — it was stretching to the stage width and read as a tablet.
- Decision 01 hover: the site's fixed `.nav` (180px tall from 800px, its bottom 100px a see-through fade) swallowed pointer events over the demo's bar. `.nav` is now `pointer-events: none`, its children `auto` (`5a67756`). Headless tests passed throughout; only probing Han's real Chrome found it.
- Decisions 01–02: the page behind the glass scrolls (`2047914`), and is now the live atacz.com homepage, captured with its header and announcement bar hidden, 1440 for desktop and 360 @2x for phone (`fabbf68`, `assets/case/05-header-revamp/home-{desk,mob}.jpg`, ~0.8 MB each). Hero = still image in place of the video (Han). The "Behind it" control was removed.
- Captures blocked GA4, Shopify analytics, Clarity, Klaviyo and the A/B script so the running header test got no events.
- Decision 03's Version toggle: no change needed (Han confirmed).

**Next**: `TODO.md` → "Header Revamp case" (baseline numbers need the kickoff deck PDF; poppler is not installed).

**Lessons**
- A pointer bug that headless tests cannot reproduce: check what sits on top in the real browser (`elementFromPoint`) before touching the demo's own CSS. A fixed, partly transparent element above the content is the usual suspect.
- Capturing the live store while an A/B test runs: block analytics and the A/B tool, or every capture is a session in the results.

## 2026-11-21 — Impeccable critique and fixes (site-wide)

Critique (dual-agent): 16/24 (67%, Acceptable), P1 ×3, P2 ×2; snapshot in `.impeccable/critique/` (untracked). Han: fix P1 + P2, keep the "Read with" row in the hero, use the conversion number.

**Done**
- Nav: one row on phones (~190 → 72px; wraps under ~330px). From 800 an opaque paper band behind the text with a 40px fade below — the old 40%→0% gradient let headings overprint "Han Kim" and the links. Current section underlined (`aria-current`) on every page.
- Home: intro line under "Product Design" ("I'm Han, a product designer in Vancouver… lifted conversion 23%"); the AI row one step quieter (`--hair` border, `--ink-soft`); card labels now client · dates; the Pre-order card shows its own hero sentence on `--paper-alt` (`.card__type`) instead of an empty slot.
- Product/Visual made one site: `.t-body` = case reading text (400, 17/18px, lh 1.55, was 300/16/20); captions = Small (14px); text column 46rem with paragraphs at 38rem like `.prose p`; visual heroes use a `.cs-meta` list (mono label | serif value) like the case `.meta`; no 100px right inset on phones.
- Tracking in em, floor −0.04em (fixed −2.25px was −0.08em on phones). `text-wrap: balance` on headings, `pretty` on paragraphs.
- Cases: before/after `.cmp` breaks out of the column like `.demo--wide`; tags without borders; the metrics row no longer inherits the prose `ul` inset (its rule was 128px shorter than the meta table's). PLP's four h4 → `h3.h-minor`. Brought over from `case/tricity-popup` the PDP h-minor fix, the About section titles (Title role) and the toc timing — those had never reached `main`.
- More projects: lists the other four projects, not the current one; subgrid lines up label / title / button / media; full row width.
- About bio set as serif reading text (was 12–16px mono); wrapping skill rows lh 1.6. Footer © at label size.
- DESIGN-SYSTEM.md updated.

**Checks**: sitecheck all ok. 13 pages × 390/800/1024/1440: no horizontal overflow, no page errors; the only text outside a box is the AI page's chapter-2 head (+50px, same on the old CSS). Detector after: home, visual, about 0 at both widths (before: tracking/leading hits at 390); kits-bf 2 heading-rhythm; PDP only demo-store false positives and the em-dash advisory.

**Not done**: the heatmap figure is left full height (cropping would cut the "nobody reached the bottom" evidence); the avatar keeps its shadow (identity from the original).

## 2026-11-21 (later) — critique rerun (16/24, P1 ×2) and second round of fixes

Rerun scored 16/24 again (17 with the guide re-check), with new P1s: the work doesn't lead, and the Visual copy reads like another author. Han: do everything at once; use existing images; demote Visual to evidence.

**Done**
- Cards: media 7/12 from 800; phones stack media first, full width, the phone recording centred on a `--paper-alt` stage (was a ~150px side thumbnail).
- Case heroes: recordings on a `--tint` stage at the demo width (`min(70rem, 100vw − 374px)` from 1200).
- Visual as evidence: the home page gets an "Also: visual work" row (the More projects cards, five projects, "All visual work" link). `/visual/` and the nav link stay because links went out.
- Visual copy, form only (no new claims): sentence case subtitles, bold run-ins with periods, curly quotes, "After Effects", "visual", "Step 1–4", chapter colons; labels client · kind (KITS · Campaign / Event identity / Generative AI, Several clients · Packaging and 3D, Self-directed · Game UI). About "McDonald's".
- God of War card: new square crop of the mock-up panel and Kratos (`card-god-of-war-sq-{480,800,828}.webp`), no cut text or black band. The God of War page keeps the 16:9 originals.
- Captions: one role (serif 14, muted, left) for figure, comparison and demo captions. PDP heatmap shows its top at 16:9 with "Show the full scroll" for the whole image.
- Guide: also settles on the last section above the 45% line 150ms after scrolling stops (jumps skipped the 5% band). Rerun's "stuck on Decisions" did not reproduce with continuous scrolling.
- About: label and value rows share leading (label sat 4px high); photo shadow removed. Next-case arrow spaced (the leading space collapsed inside the inline-block).

**Checks**: sitecheck all ok; 13 pages × 390/800/1024/1440 no overflow, no page errors. Detector: home 3 heading-rhythm on subgrid card titles (false positive), visual and about 0, PDP only demo-store hits and the em-dash advisory.

**Not done**: a captured pre-order badge for the Pre-order card (needs a product currently on pre-order); the baked-in sans "Before / After" inside `01-pdp/03.jpg`.

## 2026-11-22 — critique run 3 (26/32, P1 ×2) and fixes

Run 3 scored 26/32 (7 and 10 n/a; earlier runs scored 16/24 with four n/a). Han: the image's KITS numbers are right; compact list for the phone Visual row; fix all P1 + P2.

**Done**
- KITS Black Friday: text matched to its own image ($5.8M week +22% YoY; 16,800 glasses units +35%, $1.2M glasses revenue; was +35% / 16,900 / +47%). Copy rewritten in the product-case voice: says what Han made, reports sales as company results, drops "led", "directly contributing", "maximized engagement", "proving". Same fix on the /visual/ card subtitle and llms.txt.
- Home Visual row: below 1280 a list (88px thumb, label, title, no button). Phone: 840px, was 3554px.
- Home product card labels: one outcome instead of dates (+23% conversion / +8.2% product click-through / Self-initiated).
- Captions: sentence captions marked `figcaption.label.muted` (PDP 5, PLP 7, Pre-order 4, Header 3) now use the caption role; short device labels stay mono. `.cs-caption` left-aligned on Visual pages. PDP metafield note merged into its caption.
- "What I can't claim" is section 6 in PDP and PLP (was an h3 at 36px inside Outcome); section guides on all cases use the heading text.

**Checks**: sitecheck all ok; no overflow at 390/1024/1440 on home.

**Not done**: About résumé link size, Pre-order card empty space, PLP hero metric order, Investors Deck subtitle (minor observations).

## 2026-11-05 – 11-21 — Pre-order placeholder, root vs /portfolio diff, HK favicon, Visual tab dropped

**Done**
- Pre-order card: grey placeholder removed (`8253770`), text-only card. Desktop hover fades only `.card__media`, so the rule is now `.card:has(.card__media):hover`: a card without media keeps the whole-card fade.
- Root site vs `/portfolio/`: the four case pairs (work-1–4 ↔ pdp / plp / preorder / header) have the same visible and hidden text (textContent) and byte-identical media. Differences are style only: the root uppercases labels in Helvetica Neue, here they keep their case in Source Code Pro. Both copies of Header & Homepage still print the hero video paths as placeholder text (recordings pending).
- Favicon: HK initials (#0a0a0a rounded square, white Helvetica Neue bold), rendered in Chrome to 64px `favicon.png` + 180px `apple-touch-icon.png`. Same bytes on both sites: root `~/P` (`651465b`, Han asked to touch the root for this) and here `assets/img/` on all 13 pages (`f2b634d`).
- Nav: Visual tab removed from all 13 pages (`73ade24`); nav is Product / About. The home "Also: visual work" row links all five projects + "All visual work". `/visual/` stays for links already sent out.

**Checks**: sitecheck all ok after each change; Pages builds `built`, live bytes = local for the changed files; nav one row and no overflow at 1440 / 390 on home, KITS BF, `/visual/`, PDP.

**Lessons**
- Text diffs from `innerText` pick up `text-transform`: the first root-vs-portfolio diff was all uppercase noise. Diff case-insensitively, or `textContent`, which also covers hidden demo states.
- In zsh, `for f in $VAR` does not split on newlines: a loop over a file list ran once with the whole list as one name and reported every page as "no icon". Pipe to `xargs` or `while read`.

**Next**: the favicon and the root's Header case are now shared with `~/P`: change them in both.

**Later (2026-11-22)**: pushed another session's root-repo commit `a86a703` (CLAUDE.md slimmed into `.claude/skills/`, now public via Pages) at Han's go-ahead; build `built`, live CLAUDE.md bytes = local. Both repos clean and in sync with origin; `tools/critA.mjs` is gone.

## 2026-11-22 (later) — critique run 4 (23/32, P1 ×1) and fixes

Run 4 checked the numbers harder and scored 23/32. Earlier fixes all held. Han: PLP card label "43-day split test"; drop +9.4% from the PLP hero; fix P1 + P2 except case length.

**Done**
- Home PLP label "+8.2% product click-through" → "43-day split test" (the +8.2% is not significant, CI −18% to +35%, as the case itself says).
- PLP hero metrics: "+9.4% actual scroll distance" removed (page-length arithmetic; raw scroll 37.74% vs 37.76%).
- PDP: "+51%" scroll depth no longer bold in the Engagement table (Decision 02 already explains the page got ~4× shorter).
- Outcome opens with a statement h3 like Problem: PDP "Conversion rose 23%, from checkout completion, not add-to-cart." PLP "The result matched the prediction. The test couldn't confirm it."
- "4 · What shipped" has `id="shipped"` and a guide entry (PDP, PLP).
- Résumé link in the footer of every page. About: "this year" (was "last year" for 2026 work), "Five years into my career".
- Double captions merged (PLP metafield figure, Pre-order email chain).
- Statement h3 after body text gets 2.5rem above (PLP "It is not…" h3s had 16px above and below).
- DESIGN-SYSTEM.md: nav is Product / About (Visual tab dropped 2026-11-21).

**Checks**: sitecheck all ok; 13 pages × 390/800/1024/1440 no overflow, no page errors.

**Open (Han)**: PDP Problem says top-3 product pages had 1.0–1.7% search CTR, the Outcome table starts mobile search CTR at 7.47%. The scope of the 7.47% (all queries? all PDPs?) isn't recorded anywhere; state it once known. Not done by choice: "In short" summaries and shorter Try-it boxes (case length).

## 2026-11-22 — Case length (left over from critique run 4)

- "In short" under the meta list on PDP, PLP, Pre-order: Problem / Decisions / Result / Caveat, each one sentence or two, all taken from the case's own copy. `.meta.meta--brief`, no top rule so it reads as part of the facts block. Header cases (unlisted, outcome pending) skipped.
- Try-it captions cut to one sentence (PDP pairs, reviews, stock; PLP card, badge). What they used to explain moved into the decision prose: PLP Add to cart appears only after a colour is picked; PLP card and product-page badges are one component at two sizes; PDP reviews are an accordion row, not a block; PDP badges share one slot and the first matching rule wins (from the Liquid).

**Checks**: sitecheck all ok; 13 pages × 390/800/1024/1440 no overflow, no page errors.

## 2026-11-23 — Critique run 5 (23/32): fixes

- PDP 7.47% traced: atacz.com property-wide mobile search CTR (Drive GSC export devices tab matches the After column). Han: TODO for now. Résumé PDF still carries +51% / +33% — TODO.
- PLP "this store is 97% mobile" → "97% of this page's visits came from phones" (MEDIA-MAP draft ties 97% to the test page, desktop 7 vs 11 sessions; Drive Clarity snapshots for /collections/miffy-ads-ca agree).
- PLP Decision 03: dead clicks −14% / bounce-backs −9% marked as a direction, each within chance.
- Pre-order: hero and home card are now recordings of Miffy Urban Twist Bag (Cloud) on pre-order, US store. Capture notes: atacz.com geo-redirects a Canadian IP to .ca (server on first hit, then `region-redirect-modal` submits the localization form) — load twice, block the localization submit, hide the modal. Phone video is frame-by-frame screenshots at DPR 2 (Playwright recordVideo pads DPR 2 to a quarter frame). `.card__type` and `.hero-type` styles removed.
- Phones: `.case-open` puts the hero recording right under the lead below 800.
- Pre-order verification table stacks below 600 (Verdict was clipped).
- About "That work is under Visual" → "on the visual work page". Titles "Page — Han Kim" everywhere (header drafts untouched). `404.html` added.

- Pre-order demo button and its line in the store's Poppins.
- PDP Decision 03 demo matches the live "Pair well with" (Han: recently redesigned). Measured on atacz.ca twist-bag: accordion row with a rule above, sentence-case title 14/16px with 15px inset, 170px cards (180 on phones), name 12px (10 on phones) with "– colour" on desktop, price 14px (12) with small $ and superscript cents, 14px swatch dots (averaged from the live swatch images) + "+N", black "Add to Cart" 34px button. Eight pairings now (ATACZ x Paneco Keychain gone, image removed); Blue Plastic Letters shows "View product". "Pairs Well With" renamed to "Pair well with" in the case and llms.txt. The root site's work-1.html still has the old demo.
- Home "Also: visual work" down to three cards: KITS Black Friday, Generative AI, Packaging. God of War (2022, two-week self-directed game concept) and KITS Investors Deck stay on `/visual/` and their own URLs (Han, 2026-11-23).
- Home "Also: visual work" back to five cards: KITS Investors Deck and God of War restored in their original places (Han, 2026-11-24).
- Header Revamp (05) listed as the first home card; Outcome filled from the final A/B readout, hero recordings added; all cases now use rates only, no store counts (Han, 2026-11-24).

**Checks**: sitecheck all ok; 13 pages × 390/800/1024/1440 no overflow, no page errors. 404 verified live.

**Next session**: TODO "Critique follow-ups" — PDP search CTR scope (site-wide, Han deciding), résumé PDF (+51% / +33%). Not done: PLP hero recording shows the counter at 124,887.5 (re-record); root `~/P/work-1.html` still has the old Pairs Well With demo (ask Han whether to sync).

## 2026-11-27 — Header Revamp: the ver2 lens in the glass demo

**Done** (live, `139dacc` on `main` and `case/header-revamp`)
- Source: theme branch `feature/header-glass-curved-lens`, byte-identical to the `header.liquid` on draft `190697636144` (`2026_11_xx_Header revamp_ver2`).
- `LensBar` / `LensBox` now split red, green and blue (scale +4 / 0 / −4, screen-blended) before blur 3 + saturate 1.8, as in the theme.
- Per-box curved rim ported to `js/case.js` 6f2: a map drawn at each box's pixel size (squircle + Snell, index 1.5, after Aceternity UI's Liquid Glass), hung on the box as `--gl-box-filter`. Runs only where `#LensBox[data-rim]` exists (05), so 04 keeps the v1 lens. The theme's MutationObserver is left out: demo boxes never re-render.
- New paragraph in Decision 01: "A second pass on the lens, after the test."
- Checked in local Chromium: both menu boxes get their own lens; side by side with the shared lens the rim visibly bends the background (best seen on the desktop box with the tint removed). No console errors, `sitecheck` clean, Pages serves the new markers.

**Not done / open**
- Han to review the new paragraph's wording (it says what and how, no reason).
- ver2's `prefers-reduced-transparency` opaque fallback is not in the demo, and What's next still lists it as future. Add both when ver2 launches.
- The phone frame holds the 80% tint, so the rim barely shows there; the desktop menu box (45%) is where it reads.
- Hidden boxes in the 02 demo (menu/search/cart) get their map only when opened, the same as the theme.

## 2026-12-09 — PDP numbers re-checked against live data

Source: the leadership year-in-review deck re-check (Figma `826EqFSMdWvb53jTSrgGf1`, slides 19–21).
- Search Console (`https://atacz.com/`, device, Feb 25–Mar 31 vs Apr 1–May 5 2026) re-pulled: mobile 7.47% → **10.14% (+36%)**, desktop 7.34% (+35%), tablet 7.58% (+42%), mobile position 4.48; product snippets 2.59% → 3.27% unchanged. Google restated the after window since the May report (9.97%). Hero metric and table updated, with a one-line note under the table.
- "Cart sessions finishing checkout 20.8% → 25.3%" was mislabelled: it is Shopify `sessions_that_completed_checkout ÷ sessions_that_reached_checkout` (189/909 → 204/806). Completed ÷ added to cart is 12.2% → 15.0%. Wording now "sessions that reached checkout and finished it"; "Cart completion" → "Checkout completion". Same in `llms.txt`.
- Unchanged and confirmed: conversion 0.284% → 0.349% (+23%), cart rate flat, after window ~12% lighter. Clarity figures (scroll, dead clicks) can't be re-queried.
- Not done: résumé PDF still says +33% (TODO).
- Added (Han, same day): add-to-cart sessions ending in a purchase 12.2% → 15.0% (+23%; Shopify `sessions_that_completed_checkout ÷ sessions_with_cart_additions`, 189/1,550 → 204/1,359; cart rate 2.33% both windows). PDP Conversion section + `llms.txt`.

## 2026-12-09 — Header Revamp: second read (what carried the mobile lift)

GA4 re-analysis (script kept outside the repo; property 417022100, `ab_test = header_revamp_2026_10`, full days 10-24..11-11, mobile):
- Sessions with a product-page view, events fired on a product page: cart open 1.39% → 2.17% (p < 0.001), menu open 11.1% → 12.8% (p ≈ 0.001), search open 1.36% → 1.75% (p ≈ 0.05).
- Funnels (visitors, `run_funnel_report`, closed): PDP view → header use on PDP → `pdp_atc_click`: 7.5% → 11.0% (p ≈ 0.03); PDP view → ATC without prior header use (direct funnel minus header funnel): 1.94% → 1.84% (p ≈ 0.72). The whole lift sits with header users.
- Caveats written into the case: not causal (header use self-selected), no scroll position in the events, visitor-level/full-day figures don't match session rates.
- Case: new "So what did carry it? A second read" subsection, "Which change did it" and "What's next" (isolating test) updated; `llms.txt` updated. Counts left out per the rates-only rule.

## 2026-12-16 — Runner game (unlisted page)

**Done** (merged to `main` and pushed after Han's review)
- A one-minute runner game as a standalone, `noindex` page: vanilla JS + Canvas 2D, no build step, linked from nowhere. Own look on purpose (not `DESIGN-SYSTEM.md`): grey pixel world, the runner, an H in sunglasses (for Han; was a sneaker), is the only thing that gains colour, one stage per answer (sketch, line, colour, depth, finished).
- The answers live once in the HTML. Popups clone them; the skip list and the no-JS page are the same nodes.
- Answer 3 holds a small insight card (range, why, correct it, undo). Its data is made up and labelled so.
- `tools/runnercheck.mjs` plays the game on desktop and phone and checks the rules (order, misses, focus, jump window, long frames, no JS, reduced motion).

**Changed from the plan, and why**
- Item height 55–70 → 80–88 px: a full jump (93 px) sailed over the lower items. The jump window is now one gap-free 607 ms.
- The view width flexes (480 logical px on desktop, 292 on phones) so a logical pixel is always a whole number of device pixels.
- A popup ignores input for its first 350 ms, so a mashed jump can't close it.
- No coyote time (there are no ledges) and no obstacles.

**Next**: play it on a real phone. The résumé PDF it links to still says "+51% scroll depth" as a plain win, which Answer 3 calls inflated (see `TODO.md`, résumé PDF).

## 2026-12-29 — Korean pages at `/ko/`

**Done**
- 13 Korean pages live at https://hannnnnnnnnnnn.github.io/portfolio/ko/ (home, Visual, About, Header Revamp, Pre-order, PDP, PLP, AI, Atacz Holiday, KITS ×2, Others, God of War). Generated by `python3 tools/ko.py` from the English pages + `tools/ko/*.json`; never edit `ko/*.html`. A changed English sentence fails the build until it is translated.
- Type (Han): MaruBuri for Hangul, Pretendard for labels, body line-height 1.75. Everything inside a Try it box is Pretendard, store replicas included; only code stays monospaced (`css/ko.css`).
- Voice (Han): plain 합니다체. The first version was 해요체 and was rewritten. Headings are short phrases. The "Try it" label stays in English.
- No Korean link in the English menu (Han); the Korean pages carry an EN link. `makersights/` and `product/header/` are left out (noindex).
- Final review: numbers, percentages and links compared with the English text; all 13 live pages opened at 390 and 1280 (no overflow, no failed requests, no script errors); terms unified ("주장할 수 없는 것", "단독").
- Wording pass (Han approved the list): 27 literal translations replaced, e.g. "감수한 점" → "트레이드오프", "재고 0 이후 판매" → "품절 후 계속 판매", back-click rate → "빠른 이탈 비율". "투자자의 날" stays (Han).
- Second wording pass (Han approved): 33 more, mostly metaphors copied from English, e.g. menu "상자" → "패널", "게이트" → "검증 단계", "대가" → "부작용".
- Third wording pass (Han approved): 42 places, read against the rules of humanizer-ko (GitHub IsaacEryn/humanizer-ko, 2660fa6; not installed). Mostly repeated "A가 아니라 B" and pages that "say" things. Two were errors from the earlier bulk replace, live for a short time: "드로어으로", "알고 트레이드오프.".
- Han: apply these rules to every Korean translation from now on.
- Compared with the English sentence by sentence (Han approved): 21 fixes, 10 of them meaning that had drifted, e.g. words the English does not have ("곧", "가장 먼저"), "priority" read as order, a lost "my own". On `ai/` the Korean claims less than the English ("ensured maximum engagement"); the English could follow it.
- "small" removed from the Atacz description in the Korean and English About pages and `llms.txt` (Han). "Working somewhere this small" stays: it is about the team.
- `llms.txt` stays English only: the Korean "AI로 읽어 보기" buttons send the same file and ask for an answer in Korean. A second copy would have to be kept in step.

**Next**
- [ ] Safari and a real phone: MaruBuri loading, Try it buttons.
- [ ] Han reads the wording, first the Header Revamp outcome and the PLP A/B test.
- [ ] Optional: soften "ensured maximum engagement and viewer retention" on the English `ai/` page; no number supports it.
- The résumé PDF is English only.

**Lessons**
- Say which pages are not translated yet before deploying; the first six went live without that.
- After a bulk word replace, check the particles (로/으로, 은/는) and read the whole sentence again.
- Changing 해요체 to 합니다체 takes more than the endings: join the choppy sentences and drop the explaining tone.
