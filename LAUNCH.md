# Pre-launch plan

Things that are knowingly unfinished, with enough context to pick each one up
cold. Nothing here is a bug to be surprised by — it is all deliberate, and it
all has to be resolved or consciously accepted before the product goes live.

Add to this file rather than leaving a limitation only in a commit message or
a handover, which is where they go to be forgotten.

Status: written 2026-09-01, when file uploads were wired to Cloudflare R2.

---

## Blockers — the product is broken or unsafe without these

### Hosted pages — built 2026-10-23; what is left

**`www.barcodesqr.com` still serves an older deployment with no `/q`
route, so every hosted code 404s when scanned** — runbook, checks and
rollback in docs/DOMAIN.md; `npm run -s domain:check -- <origin>` verifies it (Tami's iPhone QA,
2026-10-30: all ten hosted types). `barcodesqr.vercel.app` serves the
current build and its `/q` pages work. The fix is in Vercel, not the code:
attach `barcodesqr.com` and `www.barcodesqr.com` to this project. Codes
already printed then start working as they are — they point at the domain,
and their slugs are in the production database.

Hosted types (Multi-Link, PDF, Image, Video, Audio, Social Media,
Menu, Coupon, Business, App Link) now encode
`https://www.barcodesqr.com/q/<slug>` — an 8-character random code given
to every saved code (`qr_code.slug`, never changed: it is printed).
`app/q/[slug]` serves the page and counts the scan (dashboard "Scans").
A code not saved yet previews against `/q/preview`, which shows "This QR
code isn't active"; downloads only happen from the dashboard, after saving.

- **The pages are the creator's previews, in page mode** (Emo's call: no
  page mockups exist). Same markup, drawn at the preview's width and zoomed
  to the screen (capped at 480px wide), without the bar, frame, sample
  content or "Example preview" captions; rows and buttons are real links.
  Unmocked additions, all flagged: initials where there is no photo, a
  plain band where there is no cover, an "Open PDF" button (phones show
  PDFs inline badly), Business socials as a row of badges, no "View full
  menu" button (the page is the menu), no "Bella Italia" / "The Matcha
  Den" / café photo (samples the files hard-code). The QR and share chips
  on covers are still decorative.
- **vCard is direct again** (JB, 2026-10-30: restore the phone's own
  contact import). The code carries the contact, so the profile photo does
  not reach the phone — a QR code cannot hold an image; it shows in the
  creator's preview only. Asked JB whether to keep the photo field.
  vCards saved 2026-10-23 → 10-30 were hosted: those printed codes still
  open their page (`/q/<slug>`, whose "Add contact" serves a .vcf with the
  photo), but downloading one again gives the direct version.
- **App Link** redirects iPhones to the App Store link and Android to
  Google Play, falling back to the fallback URL; a desktop browser goes to
  the fallback, or sees the store buttons when there is none.
- **Scans are filtered since 2026-11-18** — bots, link previewers and
  prefetches are stored but not counted. Definitions under "Statistics".
- **No owner checks yet**: a page stays up whatever the owner's plan. When
  billing lands, decide what an expired subscription's codes show.
- **www.barcodesqr.com does not serve this deployment yet — blocker.** It
  answers with an older build of this app (the pre-2026-10-21 creator, no
  /q route), so a scanned hosted code gets a 404 there until the domain is
  attached to the current Vercel project. barcodesqr.vercel.app/q/<slug>
  works. For QA before then, `NEXT_PUBLIC_QR_BASE_URL` can point codes at
  barcodesqr.vercel.app — downloads re-encode from the slug, so codes
  downloaded again after switching back get the real domain (printed ones
  do not).
- **Uploads are still never deleted** (see below) — deleting a code leaves
  its files; its page goes 404 at once.

### Saved codes: what landed 2026-10-21, and what is still missing

Codes are saved now (Tami could pay but never got a code). The `qr_code`
table holds each code's step-2 values as JSON; what it encodes is re-derived
by `encodeQr` on every render, so an encoder fix reaches saved codes too.
A paying customer's Next saves straight away (`saveQrCode`, which checks the
session, the plan read fresh from the row, the type and a 64 KB cap). Anyone
else has the draft stashed in localStorage before the paywall
(`lib/pendingQr.ts`) and `ClaimPendingQr` saves it on arrival at
/dashboard — so email checkout, Google, and signing in to an existing account
all carry it over. A random `draftKey` + unique index makes a double claim a
no-op. The dashboard lists them with working search (by name), sort, PNG
download and SVG/JPEG from the ⋮ menu.

Still missing, in rough order:

- **Uploads are still orphaned.** A saved code references its files by URL,
  but nothing deletes an object no row references, and keys carry no user
  id. The reaper and the key decision above both still stand.
- **Edit and Delete landed 2026-10-22** (Tami), in the ⋮ menu. Edit
  reopens the creator on the saved values (`/create?type=…&edit=<id>`,
  owner-checked server-side) and saves back to the same row; Back returns to
  the dashboard. While editing, a note says what the edit does: a static
  code carries its content, so its image changes and must be downloaded
  again; a hosted one keeps its image. Delete asks first, and says the same
  distinction. Both unmocked. The type cannot be changed by editing.
- **Still no rename-in-place or password.** The pencil and the password
  switch stay out of the rows (rename is the name field while editing).
  Password reads "Off", Status "Active", Health "Good" (true of every code
  we draw), Scans is blank until short links exist.
- **The ⋮ menu renders at a fixed position in <body>**, opening upward when
  there is no room below: inside the table's horizontal scroller it was
  clipped on the last row. Scrolling closes it.
- **"Create QR code" is back in the toolbar**, as the mockup draws it. The
  PM had cut it, but the ready banner it relied on vanishes after a search
  or sort, and phones have no sidebar — there was no way to create.
- **Codes download in their step-3 design** since 2026-11-24 (`design`
  column). Codes saved before that, or made on a phone before 2026-12-09
  (when phones got their own step 3), download plain as they always did.
- **Hosted types show their short link and scan count** in the
  dashboard (since 2026-10-23).
- **The dashboard has no phone layout.** The table scrolls sideways below
  1100px; the ready banner's Download covers the new code. Needs a mobile
  mockup of member_main.html.
- **Unmocked:** the sort menu (the file draws only the closed "Date
  created" control), the no-search-results card (borrows the empty state),
  and the save-failed toast in the creator.
- **A draft stashed by a free account stays stashed** until that account
  starts a trial — deliberate, so paying later still brings the code — and
  expires after a day.

### `/api/uploads` is open and unthrottled

The route deliberately allows signed-out visitors, because the creator is
usable before the paywall — requiring a session would break the main path
through step 2. It validates type, size and extension against the field schema,
but there is no rate limiting, so anyone can mint signed URLs in a loop and
fill the bucket at our expense.

Needs a rate limit before launch. Per-IP is the obvious first cut.

### `r2.dev` is not supported for production traffic

`STORAGE_PUBLIC_BASE_URL` points at the bucket's `pub-*.r2.dev` address.
Cloudflare rate-limits it and explicitly does not support it for production.

Attach a custom domain to the bucket and change that one variable — the code
reads it in one place (`publicUrl` in `src/lib/storage.ts`). Do this in every
environment, and remember Vercel needs its own value.

---

### Waiting on others (Tami's QA, 2026-10-30)

- **Google Places key.** The Google Maps picker is built (Batch 4 notes)
  and offers only what was typed until `GOOGLE_PLACES_API_KEY` exists,
  locally and on Vercel.
- **Plain Text scans as text**, which an iPhone camera offers to search
  the web. The design shows a note page; that would make Text a hosted
  type. Recommended to JB; not built until they decide.

## Should fix, not release-blocking

### Bucket CORS is `allow-origin: *`

The preflight currently answers `*` for every origin. Uploads are still gated
by a signed URL that binds the exact key, content type and byte count, so this
is not an open door — but there is no reason for any origin other than ours to
be reaching the bucket. Narrow it to the real app origins in the Cloudflare
dashboard.

### The R2 API token cannot read bucket configuration

`GetBucketCors` returns `AccessDenied` — the token is scoped to object read and
write. That is correct least privilege and should stay, but it means
`npm run storage:check` verifies CORS by sending a real preflight rather than
reading the policy. Worth knowing before someone reads an `AccessDenied` as a
broken bucket.

--- SHELVED ---` comment blocks
against the PM changing their mind, and `StepCustomize.tsx` is still in the
tree but unreferenced. Either restore it or delete it before launch; leaving
dead UI in the bundle is how it gets half-restored later.

---

## Known divergences from the mockup

Per the fidelity contract in `AGENTS.md`, every difference is a defect unless
listed. These are the current ones, all from wiring uploads.

- **Upload progress states are unmocked.** The designer's file never uploads,
  so there was nothing to copy for: the `Uploading… N%` caption, the progress
  bar under the file name, the spinner in the multi-link logo tile, and the
  remove button relabelled `Cancel upload` while in flight. Built from the
  nearest existing patterns. Every state the mockup *does* show renders exactly
  as before.
- **`ImagePreview` shows the uploaded photo** in place of the designer's
  `sunset-hearts.jpg`, falling back to the sample when no file has been picked.
  This is the sanctioned "sample content → real data" divergence.
- **The PDF, Video and Audio previews still show sample content**, even though
  a real file now exists. Their titles and artwork come from a hosted page that
  does not exist yet — see the first blocker. Wire them up with that work, not
  before.

---

## Help Center

Three pages ported from the designer: `/help`, `/help/getting-started`, and
`/help/getting-started/download-and-test`.

All six categories exist and are linked from the Help Center's topic grid:
`getting-started`, `creating-managing`, `analytics-scans`, `account-login`,
`plans-billing`, `troubleshooting`. They share one template,
`src/app/help/[category]/page.tsx`, driven by `categories.ts`.

**Six articles exist**, at `/help/[category]/[article]`, sharing one template
driven by `articles.ts`. All six are linked from the Help Center's Popular
Articles list, and five are reachable from their category's article rows.

**The other 21 article rows are still inert.** `href: null` in `categories.ts`
marks each one; wiring them is filling in data, not new code.

**Five of the six articles ship with their screenshot commented out.** The
designer wraps it in `<!--shot … end shot-->`, and the five JPEGs behind those
comments are byte-identical 72002-byte placeholders. Only "How to download and
test your QR code" shows a real image. The commented-out markup is not
rendered, matching what they ship — when the designer supplies real screenshots
and uncomments them, `articles.ts` needs the image restored and the file copied
into `public/help/`.

**Two things in the designer's category files look like template artefacts.**
Both are reproduced rather than corrected, and both are worth raising:

  1. Every category reuses the SAME icon sequence for its article rows
     (qr-code, circle-question, copy-minus, pencil, download), so "How to log
     in to your account" carries a QR-code glyph and "What to do if you can't
     access your account" carries two stacked squares.
  2. Three different rows — Getting Started's "How to download and test your QR
     code", Creating & Managing's "How to archive or delete a QR code", and
     Plans & Billing's "How to cancel your subscription" — all point at
     `help_article.html`, the single article that exists. Only the first
     actually matches that page's content, so only it is linked. The other two
     are left inert rather than opening an article about something else.
  3. On the Analytics & Scans and Account & Login pages, the Troubleshooting
     card under "Explore more help topics" repeats its own wrench glyph in the
     trailing arrow slot, where every other card has an arrow.

**Search does nothing.** The hero and both sidebars render the designer's
search form, but there is no search backend, so submitting it does not
navigate. Their form has no action either.

**"Contact Support", "Browse All Articles" and the article's Yes/No vote are
inert.** No support routing or feedback store exists yet.

**The mockup has no webfont.** `help*.html` links no font and vendors no Inter,
so a headless capture of it falls back to Helvetica/Arial while the app renders
real Inter via `next/font`. Text blocks therefore wrap differently between the
two, which is why pixel diffs of these pages sit near 4% and why the sidebar's
support paragraph is 3 lines in the mockup and 2 in the port. Compare box
geometry, not text height, when checking these pages.

## Header is pinned, and the designer's own pages do not clear it

The designer's `#mainHdr` is `position: fixed`. Their file only compensates on
the homepage (`#mainHdr + section { margin-top }`); `help.html` and
`terms.html` get nothing, so in the mockup the first section of those pages
sits under the bar. Worth reporting upstream.

Here the offset is a spacer inside the `Header` component, so every page that
renders a Header clears it. Since the 2026-10-02 port the header is the
designer's own bar: 83px tall at 1300 and up, 74px from 1025 to 1299, 71px
below, against a 71px/83px page margin. **Between 1025 and 1299 their bar is
3px taller than the margin, so the first section tucks 3px under it.**
Reproduced, not fixed — raise it with the designer.

**The header sits at `z-40`, not the designer's `z-index: 12`.** The login
modal renders inside the header, and a fixed element with a z-index opens a
stacking context, so the modal's own `z-50` is capped at the header's level.
Keep page content below `z-40` and full-screen overlays at `z-50`.

## Trial price: $1 or $1.00?

The designer's plan card prints `1.00` while the button directly under it reads
"Start $1 Trial" — inconsistent within the same file. The button copy is
reproduced as theirs. The PM asked for "Start $1.00 Trial", which matches the
card rather than the button. One of the two should change; it is a one-word
edit either way.

## Homepage — mainB.html + main_mobile.html, ported 2026-10-02

The PM replaced the desktop homepage with `mainB.html` (Monday item 12828299935)
and asked for the updated `main_mobile.html` (item 13023554182) to go live with
it. Both mockups now list their sections in the same order, so each section
component carries a mobile and a desktop subtree under one id; Features,
Customize and Share exist only in `mainB.html` and are `hidden md:block`.
`main.html` is superseded by `mainB.html` and is no longer the desktop
reference.

### Divergences and open questions

- **Footer "Media" links to `/media`, which does not exist.** The mockup's
  Company column is "Pricing / Media"; the port used to show "Reviews". Build
  the page or ask the designer to drop the entry.
- **`Reviews.tsx` is now unreferenced and nothing links to `/reviews`.** Kept
  for that page; delete it if the page is not coming.
- **The FAQ's last answer differs between breakpoints.** `mainB.html` has the
  new "If your subscription ends…" text; `main_mobile.html` still has "Static
  QR codes never expire…". Each breakpoint shows its own file's copy. Ask which
  is current.
- **"JPG" vs "JPEG".** Desktop Steps card 3 says "PNG, JPG or SVG"; Share and
  mobile say "JPEG". Ported as written.
- **The Steps cards are the designer's JPGs again.** The 2026-08-20 port drew
  them as live components; that was not a sanctioned divergence and is reversed.
- **The "Why choose" ↔ dashboard gap is the mockup's again.** The 2026-09-03
  tightening was for a seam the designer has since reordered (Benefits now
  precedes Reasons) and redrawn at a full 76px pad. If the PM still finds
  ~152px too airy, it needs asking again.
- **Small-tile tints on desktop formats.** The six "More Formats" tiles carry
  `.ico2`–`.ico6` classes, but the popular grid's `nth-child` rules win, so
  they show the first six tints. Reproduced as rendered; ask if intended.
- **Mobile "Reliable & Secure" still uses the palette icon** left from the old
  "Custom Branding" card. Reproduced; looks like a leftover.
- **Hero heading at 992px:** their 42px rule is outranked by the 1120px
  `.ln1:has(.ln)` rule, so 48px renders. Reproduced.
- **Their footer is a `<section>`, not a `<footer>`**, so the page has no
  footer landmark. Kept as theirs.
- **Interactive elements the mockup makes inaccessible are made operable
  without changing the element:** the desktop FAQ's `div.qst` has
  `role="button"`, `tabIndex`, `aria-expanded`; the footer column headings
  wrap a `<button>`; mobile "More Formats" is a `<button>`.
- **The sticky mobile CTA (`#mobCta`)** shows once the hero CTA scrolls away
  and hides at the closing CTA, with the drawer or a modal open, or while a
  form field is focused — React state replacing their observers in `main.js`.

### The 640–768 band is neither mockup

The port switches at Tailwind's `md:` (768); the mobile file has no breakpoint
of its own. Between 640 and 768 the page renders the mobile composition at its
528px cap with the designer's fixed 24px gutter. Nobody has designed it.

### Smaller notes

- **Skeleton diffs on `/` are noisy.** Both compositions are in the DOM and
  `npm run -s skel` walks hidden nodes too, so the other breakpoint's markup is
  appended to every section root — and identical copy in the hidden half can
  mask a missing node in the visible one. Compare against a root inside the
  visible subtree when in doubt.
- **The drawer is only mocked on the home page.** Its links are absolute
  (`/#steps`) so they work from /help and /terms.
- **Signed-in state is unmocked:** "Dashboard" in the header and drawer keeps
  the Log In styling.

## Creator on mobile — create_mobile*.html, ported 2026-10-13

The PM posted a mobile step 1 (`create_mobile.html`, Monday item 13272385970)
and the first three of 23 mobile step-2 forms — Website, vCard, Multi-Link
(`create_mobile_website|vcard|multilink.html`, item 13257818061) — with a
polish list on top. Below `md` the creator now renders those; desktop looks
the same (0px pixel diff at 1440 on step 1 and all three forms).

**Step 1 was replaced on 2026-10-15** ("last version was flawed"): no radio
list, no preview card, no Continue — every card goes straight into its form,
seven up front and sixteen behind "View All 23 QR Types".

- **No site header or footer anywhere in the creator.** JB, 2026-10-15: keep
  the logo and menu out of the mobile create flow. (Their step-2 files still
  draw the header; JB's note supersedes them.)
- **The step is in the URL.** Step 2 is `/create?type=<value>`, pushed with
  `history.pushState`, so a phone's back button returns to the picker and a
  form can be linked to. This applies to desktop too — it looks identical but
  now has working browser back. What was typed is kept per type: Back and
  reopening the same type finds it as left; another type starts fresh.
- **All 23 ported** (2026-10-22). Batch 1 (Website, vCard, Multi-Link),
  batch 2 (App Link, PDF, Image, WhatsApp — Monday 5638161680), batch 3
  (Social Media, Menu, WiFi, Video — 5642568390), batch 4 (Google Maps,
  Email, Google Review, SMS — 5646620665), batch 5 (Phone, Plain Text,
  Payment, Audio — 5650333076) and batch 6 (Event, Coupon, Feedback,
  Business — 5654259822). `MobileFallbackStepTwo` now has no type to serve.
- **The 2026-10-20 sync revised the eleven ported files' copy:** every
  "x — y" in tooltips and preview captions became "x. Y" (or "x: y"). All 16
  strings were updated to match; the three em dashes still in the files
  (sample vCard bio, WhatsApp's default message, WiFi's "None — open
  network") are kept as they are there. The site header is gone from their
  step-2 files too, which the port already had.

### Divergences and open questions

- **Step 1's rail says "Choose / Customize / Download"** — ported as written,
  but it contradicts the 2026-10-12 rename ("Choose QR Type / Add Content /
  Customize & Download") on desktop. Step 2's rail hides its labels; their
  screen-reader text uses the renamed wording. Asked on 2026-10-13, no answer
  yet.
- **Tap feedback on the step-1 cards is ours.** JB asked for it; the file has
  no pressed state, so a held card takes the selected look (blue border, pale
  blue fill).
- **The expander is JB's, not the file's** (2026-10-19): a light blue card
  12px below the seven — "Explore 16 More QR Types" / "WhatsApp, WiFi,
  Video, and more", "Show Fewer QR Types" with the chevron up once open. No
  mockup file has it yet; colours and copy are from his note, the grid glyph
  (lucide `LayoutGrid`) from his reference image. His image also shows an
  "All 23 QR Types · Show Fewer" header under the card; his note says no
  second control, so it is left out. The subtitle has no full stop, as in the
  image. If the designer posts a file, re-diff against it.
- **Collapsing scrolls back to the expander** only if it has gone off screen
  (JB: "return the user to the heading"). Collapsing from mid-list makes the
  page shorter than the scroll position, so the card glides down with the
  260ms slide while the browser clamps — it stays on screen, but it moves;
  nothing can hold it still on a page that much shorter.
- **The step-1 rail scales below 390px** (`min(px, vw)`), where fixed sizes
  overflowed a 320px screen by 7px. Everything else is fixed px.
- **The vCard avatars are circles, not the mockup's ovals** (35.7×51.5 /
  60×87 there). JB confirmed it a bug on 2026-10-15: 1:1, centred, cover.
- **Implemented from JB's polish list, not from the mockup:** "Collapse
  preview" while expanded; 4px more room above the expanded preview card;
  Next always enabled, validating on click, opening the accordion holding the
  first problem and scrolling it to mid-screen with focus; "Your Links" open by
  default.
- **vCard preview rows** keep their labels (Contact / Company info /
  Address) with what was entered on a second line — a phone with its dial
  code, else the email; the organisation; city/state, else the address or its
  link. Nothing entered, no second line (JB, 2026-10-15). The second line is
  unmocked. The name, photo and summary above still show the designer's
  sample until typed over — JB's "no fictional details" was read as being
  about the rows; ask if he meant the whole card.
- **Desktop parity on mobile (JB, 2026-10-15), all unmocked:**
  - *Crop/zoom* — "Adjust position & zoom" under an uploaded photo or cover
    opens the desktop `ImageAdjuster` as is (it already drags by touch).
  - *Per-link logos* — one line per link row: a small tile, "Add logo
    (optional)", then the thumbnail and "Remove". Same upload checks as
    desktop (`uploadLinkLogo`).
  - *Country codes* — each vCard phone has a "Country" select beside it,
    laid out like the designer's WhatsApp mobile file. The placeholder is
    "555 555 0123", not the mockup's "+1 555 555 0123", which would sit next
    to a picker already showing +1.
- **Multi-Link has one rule on both layouts** (`linkIssues` in validate.ts):
  a title and at least one complete link; spare empty rows are ignored; a
  half-filled row is flagged where it is missing. Mobile flags on Next;
  desktop keeps its disabled Next and highlights a half row once it is left.
  Social Media's links keep their old, looser rule.
- **The vCard now dials the code the picker shows.** Before, desktop showed
  the picker but encoded the bare number, and Work and Fax were collected
  but never written into the card. SMS and WhatsApp now also include the
  default +1 when the picker was left untouched; before, they encoded no code.
- **vCard website and email are checked when filled,** which the mockup does
  not do, so a malformed one cannot go into the card. The messages are the
  desktop form's copy — unmocked.
- **Upload progress and errors in the mobile upload box are unmocked.** It
  reads "Uploading… n%" in place of "Click to upload…", and errors use the
  field-error style.
- **Both pickers now use the designer's icons** — desktop since
  create_desktop.html (2026-10-21) replaced its step 1.
- **Batch 2 notes:**
  - *App Link* follows its mobile file: at least one store link required,
    fallback optional. Desktop still requires the fallback and leaves the
    stores optional — ask whether desktop should change to match.
  - *App Link routing and the PDF link cannot be checked yet:* both are
    dynamic types and still encode the `q/preview` placeholder (see the first
    blocker above).
  - *Image* keeps up to 10 pictures under `images`, with the first mirrored
    into desktop's single `file` so the desktop form and preview still work.
    Reordering is by dragging a thumbnail onto another — pointer events, since
    their file's HTML5 drag-and-drop does not fire for touch. A notice when
    files are skipped (wrong type, over 5 MB, past 10) is ours; their script
    drops them silently. Upload progress on each tile is unmocked.
  - *PDF* preview embeds the file as their file does (`<object>`, `#page=`).
    Phones' built-in viewers mostly ignore `#page` and some render nothing
    inline, so the embed carries an "Open the PDF" link. The page count is
    read from the file when picked and stored with it.
  - *WhatsApp* prefills the message as a real value (desktop only showed it
    as a placeholder) and allows 500 characters to desktop's 160 — ask which.
    The country is preselected from the browser language, as their script
    does. The code is `wa.me/<number>?text=…`, which opens the chat with the
    text typed but not sent.
  - *Mobile country selects show no arrow,* as in the file: their step-2 CSS
    resets `background`, which takes reset.css's triangle with it. Probably
    unintended; worth raising with the designer.
- **Batch 3 notes:**
  - *Menu items* are stored in desktop's existing text format, one item per
    line as `Name | Price | Description`, so saved menus open in the mobile
    builder and desktop's textarea keeps working on the same value. `|` and
    line breaks are stripped from what is typed into a cell.
  - *Menu rules are now shared*: at least one item with a name and a price;
    spare empty rows ignored, half-filled rows flagged. On desktop that means
    an old menu with a line that has no price cannot pass Next until one is
    added — the data is kept, but the rule is new.
  - *Menu cover and category are new on both layouts* (schema fields `cover`
    and `category`), so desktop shows them too, as plain fields until its
    redesign. Desktop's menu description is on mobile as a collapsed
    "Description" section — unmocked, added for parity.
  - *Social Media needs a profile on both layouts* (JB): a headline and at
    least one valid platform. Desktop just keeps Next disabled; it has no
    message for it yet. Desktop's custom links are on mobile as a collapsed
    "Your Links" section (unmocked, parity), all optional. The platform grid
    uses this file's order (Instagram first), not vCard's.
  - *WiFi* carries no tracking pill (static code). Its preview shows the
    designer's sample QR, as the file does — the caption says the real one is
    drawn at download. The real code was decoded in Chrome (BarcodeDetector)
    and reads back as a correctly escaped `WIFI:` string; a phone scan by a
    person is still worth doing once.
  - *Video* captures a 96px thumbnail from the file when picked and stores it
    with the upload; the preview plays the uploaded file with the phone's own
    player (`playsInline`, so iOS does not jump to fullscreen).
- **vCard social profiles go into the contact since 2026-10-22** (Tami):
  each as a labelled URL (`itemN.URL` + `X-ABLabel`), which iPhone lists as
  "Facebook", "Instagram"… and Android imports as websites. WhatsApp →
  wa.me link, Viber → viber:// link, LINE → line.me link, WeChat (no link
  form) → the note. **The photo cannot be in a direct vCard QR**: an image
  does not fit in a QR code, and phones ignore a photo given as a web link.
  It needs the hosted vCard page, which can serve a .vcf with the photo
  embedded (first blocker). Not yet tried on a real iPhone/Android.
- **"Smart Tracking & Editing" is shown again since 2026-11-18**, per code:
  on hosted types and on new Website codes, never on a static one (WiFi,
  Phone, SMS, vCard, Google Review…) or on a Website code saved before that
  date. (Hidden everywhere from 2026-10-22 until the redirect existed.)
- **2026-10-29 mobile sync, ported** (JB, Monday 5675049195):
  App Link's page restyled (title, strap line, dark App Store and white
  Google Play buttons with their marks — the Google Play triangle and the
  Apple logo are the designer's; a store without a link dims once the other
  is set); a "Scanning opens…" note under twelve previews (Google Review's
  sits in its form) — creator-only, not on hosted pages; "Name your QR
  Code" required (mobile; desktop still falls back to the default name);
  WiFi passwords 8–63 characters on both layouts (desktop's limit was 40);
  a payment link on another provider's site refused (mobile only — desktop's
  per-field errors cannot see the provider); Coupon branding (business name
  + cover photo, both layouts) replaces the card's samples, on the hosted
  page too; Menu's badge is its title; Audio gains mute and shows its
  length; PDF counts "x of y" with dead-end arrows dimmed; Multi-Link's
  first link is green and its socials carry logos; vCard's dots too; the
  keypad's * and # lost their letter row; the gallery's remove button is
  white. Everything for `createDsk2` (the desktop step-2 redesign) is in
  the CSS but unused until those pages arrive.
  - *The gallery counter is the file's "1 of 10"* — its script writes the
    limit, not the count. Reproduced in the creator, raised with the
    designer; hosted pages show the real count.
  - *Event's note says scanning "opens your event details"* — the code is
    a calendar entry the phone offers to add, not a page. Raised.
- **Date and time inputs are 16px, 43.7px tall** (JB, 2026-10-29) — the
  text input, so iOS no longer zooms on focus. The files still draw them
  at 12px.
- **Batch 6 notes:**
  - *Event times carry a time zone now, on both layouts.* The creator's
    browser zone is saved with the code (`timezone`) and DTSTART/DTEND are
    encoded in UTC, so the event lands at the right hour wherever it is
    scanned. Desktop's old encoding was floating local time and also
    lacked seconds ("T1800"), which is not a valid iCalendar time — fixed.
    The end rule is the file's: no end date means the start's day, no end
    time 23:59; an end before the start is refused. "Add to Calendar" in
    the preview downloads the same event as an .ics.
  - *The date/time inputs are the file's 12px type,* smaller than its 16px
    text inputs — iOS zooms the page when one is focused. Reproduced;
    raised with JB.
  - *Coupon:* code and expiry optional. Once anything is typed, the preview
    stops showing the sample "SAVE20" / "Expires Dec 31, 2026" — a coupon
    with no code shows no code box or Copy button (their tip: "Leave empty
    for no code"; the file's Event and Business scripts drop samples the
    same way). A past expiry shows "Expired …" in red. Copy code works.
    Still a hosted type (placeholder QR).
  - *Feedback now encodes the customer's form link itself* — its file's
    tip says "Scanners go straight there." Its preview, though, pictures a
    hosted card first; asked JB which is meant. No stars anywhere.
  - *Business Page:* name + at least one of phone/email/website/address,
    the latter three checked when filled. Socials, hours, cover and logo —
    new on mobile — were added to desktop too (JB: parity), with the same
    contact rule. Open/Closed shows only when both hours are set, worked
    out in the saved zone; the file's sample "Open · Closes 3 PM" shows
    only while nothing at all is typed (their script kept it even with real
    content, which would claim the business is open). Still hosted.
  - *Plain Text max is now 1,000 characters* on both layouts (JB); the
    1,100-byte check stays for emoji and accents.
- **Batch 5 notes:**
  - *Phone* reuses the WhatsApp/SMS country + number component with the
    file's placeholder and hint. The QR is `tel:+<code><number>`, spaces
    stripped — it opens the dialer and never places the call. Desktop's
    single field (typed whole, "+44 …") encodes the same way.
  - *Plain Text stays a static code*: the text is in the code, as on
    desktop, so no tracking badge on either layout (desktop's is removed).
    The preview's "Copy text" note page is the file's picture of a hosted
    note that does not exist — a scanner app shows the raw text instead.
    **The file allows 2,000 characters; codes over ~1,100 bytes cannot be
    drawn in the paywall's preview** (blank at 1,590) and scan badly once
    printed, so Next refuses them with an unmocked message. Asked JB whether
    to lower the field's limit to match.
  - *Payment now encodes the payment link itself* — it used to be a
    "dynamic" placeholder that scanned to nothing. JB: the QR goes to the
    customer's own payment page. The file's tracking pill stays, which is as
    untrue for Payment as for Website until the redirect service exists —
    raised with JB. Their script writes "Secure Checkout" when no provider is
    picked; JB ruled out unverified security claims, so the file's static
    "Checkout on your provider's page" shows instead. Desktop's
    per-provider placeholder is kept on mobile (JB: keep desktop features);
    the link's host still auto-selects the provider, as in the file.
  - *Audio* plays the uploaded copy (so it survives Back/Next) and never
    autoplays; collapsing the preview pauses it. Checked in headless Chrome
    only — playback on real iOS/Android devices still needs a hand test.
    The QR is still the dynamic placeholder (first blocker above).
  - *Header icons*: Phone, Plain Text and Audio head their forms with
    different glyphs from the step-1 picker's; copied per file.
  - Diffs at 390: closed views match apart from the site footer the files
    carry; open previews 3.7–5.8%, of which the ~4px drop of every phone
    frame is shared with the approved batches (SMS shows the same), and the
    rest is the scripted vs static sample content.
- **Batch 4 notes:**
  - *Google Maps autocomplete — Google Places, built 2026-10-21, waiting on
    a key.* JB chose Places. `/api/places` proxies Autocomplete and Place
    Details (Places API (New)) so the key stays server-side; the picker
    waits for 3 characters and a 250ms pause, uses one session token per
    search and ends it with an Essentials-tier Details call, so a search is
    billed as one Details request. A picked place stores Google's place id and
    the QR opens that exact listing (`maps/search/?api=1&query_place_id=`).
    **Until `GOOGLE_PLACES_API_KEY` is set (locally and on Vercel) the picker
    offers what was typed, as before.** Tested against mocked Google
    responses only — the real API is unverified until the key exists. Key
    setup, quotas and budget alert: `.env.example`. Desktop's Location field
    is still a plain text box (no picker), but encodes a place id the same
    way if one is set.
  - *"Google Maps" on both layouts* (JB, 2026-10-21): desktop's step-2 title
    and default name ("My Google Maps QR Code") no longer say "Location".
    The tracking badge is gone from both, since the code is a plain Maps
    link with no redirect behind it — nothing to edit, no scans to count.
  - *Google Review's preview bar has our review glyph, not Google's "G"* that
    the file uses: the 2026-08-20 rule against Google's logo stands. Raise it
    with the designer.
  - *Email QR codes now percent-encode the subject and body* (both layouts).
    They used URLSearchParams, which writes spaces as "+", and mail apps keep
    that "+" in a `mailto:` subject.
  - *Duplicate country codes are refused* for SMS and WhatsApp: a number that
    starts with the picked code's digits and runs on for 7+ more is taken to
    include the code twice, and gets the file's own "(without the country
    code)" message. SMS reuses WhatsApp's country/number component, including
    the browser-language country guess.
  - Checked by decoding the codes the site draws: Maps, Email (`mailto:` with
    `%20`) and SMS (`SMSTO:`, a draft — nothing is sent) all read back as
    intended. A real phone scan is still worth doing once.
- **Fixed px, not `vw`.** Their stylesheet scales this page with the screen
  width; the port is fixed at the 390px rendering, as the mobile homepage is.
  Below `md`, 360px and 700px were checked for overflow and footer overlap.

## Desktop step 1 — create_desktop.html, ported 2026-10-21

Step 1 at `md` and up is now the file's page: its own pinned header (logo,
the three steps centred, "Back to Home"), all 23 formats in one grid on the
grey page, the slim footer. The radio cards, "More QR Types" tiles, preview
panel and Cancel bar are gone, so `TypePicker` and `PreviewPanel` were
deleted. Choosing a format goes straight to its form, as on mobile.

- **"wan" → "want"** in the subtitle, per JB; the only copy change.
- **Step 2 on desktop is unchanged** — still the full-screen card with the
  old step rail. The sync brought `createDsk2` / `hdrCreate` rules for a
  desktop step-2 redesign, but no page uses them yet. Until it arrives the
  header changes between steps 1 and 2.
- **The steps in the header are not links** (they are not in the file
  either), and they vanish at 1150 and below, as in the file.
- **Step 1 below `md` is unchanged** (create_mobile.html), checked 1.33%
  before and after.
- **Not ported from the same sync — script-only preview changes.**
  main.js now (a) puts each platform's logo inside the vCard preview's
  colour dots, (b) highlights the first typed link in the Multi-Link
  preview in green (`.lrow.pri`), (c) swaps the Multi-Link social dots for
  `i.bdg2` badges with logos. The HTML still shows the old dots, so the
  static file and the scripted one disagree, and (c) has no CSS for
  `.bdg2` in that preview — it would render the logo unstyled. Asked JB
  whether these are final before porting.
- Diffs: skeleton identical bar the routes and the typo; pixels 0.18–0.23%
  at 1440, 1100, 800 and 768, all of it the subtitle and footer text
  antialiasing. Heights match at every width.

## Desktop step 2, group 1 — create_desktop_*.html, ported 2026-10-29

Website, vCard, Multi-Link, Social Media, App Link and PDF have the new
desktop step 2 (JB, Monday 5675060339); the other 17 keep the old card
until their files arrive. The desktop files are the mobile files at a fixed
10px em (mobile's is 8.112px), so desktop renders the SAME form and preview
components zoomed ×10/8.112 — one implementation, as JB asked. The sizes
the files fix in px (inputs 15px/46.94px, labels 14px, textarea, the
header's subtitle weight) come back through CSS variables in mobile/ui.tsx,
divided by the zoom. Validation, saving, editing, uploads and previews are
the mobile ones; only layout differs (`useDesktop()`).

- **Desktop-only differences, ported:** logo-only header; a step rail with
  labels inside the card; preview as a sticky column with a heading (and a
  tip on Website/vCard), below the form from 992px down; Website's mint URL
  bar; vCard first/last side by side and Social media before Address, with
  the file's static platform strip ("+6") in that header; Multi-Link's name
  and URL side by side; Social Media six to a row with a "More Platforms"
  tile and its own order, "Selected profiles" over the fields, action
  labels in the preview ("Follow on Instagram"), no verified tick; App
  Link's larger layout with QR/share chips; PDF's sample brochure cover
  until a file is in.
- **Kept beyond the files (parity):** Multi-Link's per-link logo and Social
  Media's "Your Links" — features the forms had before; the files draw
  neither. Raised with JB.
- **The rail uses the PM's step names** ("Add Content", "Customize &
  Download"), as step 1's header does; the files still say "Complete
  Content" / "Customize & Protect".
- **No tracking badge** at the time (TRACKING_LIVE), so these forms sat
  ~55px shorter than the files. The badge is back since 2026-11-18.
- Diffs at 1440: 1.1% (Website) to 3.0% (Social Media), the rest being the
  hidden badge and the parity extras. Checked for horizontal overflow at
  1180, 1024, 900 and 800; mobile unchanged (skeleton identical).

## Fixes from Tami's iPhone QA, 2026-10-30

- **QR text is UTF-8.** qr-code-styling wrote each character's low byte,
  so emoji and accents came out as garbage (SMS, also any vCard name with
  an accent). `QrPreview` now hands it UTF-8 bytes; checked by decoding
  the drawn code (Chrome's BarcodeDetector). Not yet on a real iPhone.
- **Social profiles are checked.** A username ("kaia", "@kaia", "u/kaia")
  becomes the profile link as the field is left; a link must be on that
  platform's own site; WhatsApp/Viber need 7–15 digits. Saved usernames
  from before are turned into links when published. `isValidUrl` also now
  refuses `user:pass@` links and labels starting or ending with "-"; it
  never required ".com".
- **Menu:** spaces typed at the end of a word survive (the stored format
  trimmed every cell on every keystroke). Several sections: "Add Section"
  (unmocked) adds a heading card and an item; the Category field still
  names the first section. Stored as `## Name` lines in the same value.
- **Business:** filled social profiles show in the creator's preview
  (unmocked badges, as on the published page).
- **PDF:** Title and Description show above the document once filled
  (unmocked; the file's preview has neither).
- **My QR Codes on phones** is a card per code (unmocked — member_main.html
  has no phone layout): name, link, then the columns in pairs with their
  headings, then a full-width Download QR. Direct codes show Scans "N/A"
  ("Tracking unavailable" since 2026-11-19);
  hosted codes count real visits (zero so far because of the domain).

## Step 3 Customize on phones — create_customize_mobile_stacked.html, 2026-12-09 (JB, Monday 5790366810)

Phones now get step 3 (`MobileStepDesign.tsx`). Before this, a phone's Next
saved straight from step 2 and phone codes stayed plain. The phone step
shares everything below the markup with desktop:
- the renderer (`qrArt.ts`);
- `designIssue`;
- the design draft;
- the save/paywall path.

So the main preview, the Preview QR thumbnail, the enlarged view and the
download are the same drawing. The desktop markup did not change. Its
1440px skeleton before and after this work is identical, apart from the
random short-link slug in the QR paths.

Two wizard changes apply to **both** layouts:
- **Back from checkout restores the creator.** A `back_forward` load with a
  pending-QR stash for the URL's type puts back the content, the design and
  the slug (JB: returning from checkout must not lose selections).
- **A ref guards `save()`**, so two quick taps cannot insert two codes.

### Divergences and open questions

- **The header has no Help icon** (JB, 2026-12-10). The mockup draws one
  that opens the scan-quality tooltip. JB removed it for the same reason
  the hamburger and footer are gone: nothing this close to checkout should
  lead away from it, not even to a new tab. The scan-quality tooltip lives
  on its own info icon in the preview card.
- **Branded Designs is disabled**, as on desktop, until both its versions
  are built (JB, 2026-12-10).
- **The Preview QR shortcut hides** while at least 35% of the main preview
  is visible above the sticky footer, and comes back once the customer
  scrolls away (JB). The mockup's inline variant shows it all the time.
- **There is nothing below Continue to Download but the safe area** (JB).
  The mockup leaves about 80px blank there.
- **The previews draw the customer's real code**, short link included, where
  the mockup uses a sample symbol.
- **Frame tiles are real miniatures.** They keep the default colours and the
  "Scan me!" label, as the mockup's updated `main.js` does. Desktop tiles
  still follow the design, because JB said to leave desktop unchanged.
- **The "Scan me!" label on the small inline preview is about 1.35× smaller**
  relative to the code than in the mockup. The mockup scales that label by
  em on phones; the renderer has one geometry so that preview = download.
  The enlarged view matches the mockup. Approved by JB (2026-12-10): the
  preview matching the download matters more.
- **The scan pill renders one icon** where the mockup keeps two and swaps them
  by class. **The logo file input sits outside its label** (desktop precedent).
- **Unmocked states**, built from the nearest pattern:
  - Pill copy "Corner style may not scan reliably" (Diamond corners without
    solid modules) and "Frame text may be difficult to read" (frame-text
    contrast), JB's wording from 2026-12-10. It is set without his trailing
    full stop, like the mockup's other pills. Their tooltip is the desktop
    issue message plus "Always test your QR code before printing or
    sharing." The mockup's script only checks code/background contrast.
  - The desktop issue note under Colors and Corners.
  - The save-error line above the CTA and the "Saving…" label.
- **Designer issue:** `create_mobile.html` links to
  `create_mobile_plain_text.html`, which 404s on the staging host. The real
  page is `create_mobile_plaintext.html`.

### Verification — headless Chrome only

- Pixel diff vs the mockup: 390px 5.04%, 430px 4.64%, 600px 3.91%. At
  320px it is 11.37%, of which the mockup's 76px blank tail is more than half.
  Every band is accounted for by:
  - the real code;
  - the tiles;
  - Branded being disabled;
  - the hidden shortcut;
  - the missing tail;
  - glyph anti-aliasing on the hex inputs.

  The text-node `--styles` comparison matches box, font, padding and colour
  everywhere except Branded and the renderer-drawn label.
- An interaction script runs 62 checks, all passing at 390 and 320 (375×844
  class viewports). It covers:
  - the shortcut hiding and showing;
  - the enlarged view from both openers, with its body lock, focus, Esc,
    backdrop and close icon, and scroll restored to the pixel;
  - the tooltip's open/close paths and that it stays inside the viewport;
  - the frame-text counter, and the footer leaving the viewport while typing;
  - warnings blocking Continue;
  - Reset;
  - the step 2 round trip;
  - closing the paywall keeping the design;
  - Back from `/pricing` restoring it;
  - Continue with no customisation;
  - the static-type copy.
- 2026-12-10, after JB's answers: the suite passes again at 320 and 390. A
  second script checks that the two new warnings fit on one line at 320px,
  in the card and the enlarged view. A third drives the controls the
  StepDesign refactor touched on **desktop and mobile**: theme, typed and
  partial hex, blur restore, logo upload with the upload endpoint stubbed,
  warnings blocking Continue, Reset, and the paywall. All pass. The desktop
  step 3 skeleton at 1440 is still identical to the capture taken before
  any mobile work, apart from the random QR paths.
- **Not done — Tami is booked for full phone QA (JB, 2026-12-10):**
  - iPhone Safari/Chrome and Android Chrome/Samsung Internet;
  - the on-screen keyboard and the home-indicator safe area;
  - scanning a code designed on a phone after download;
  - a signed-in (entitled) Continue, which saves and goes to the dashboard;
  - editing a saved code on a phone, which now also passes through step 3.

## Step 3 Customize — create_customize_desktop.html, 2026-11-24 (JB, Monday 5748799333)

Desktop. Phones got their own step 3 on 2026-12-09 — see the section above;
before that a phone's Next saved from step 2 and those codes stayed plain.

**One renderer** (`src/components/create/qrArt.ts`) draws the live preview,
every frame thumbnail, the dashboard thumbnails and the PNG/JPG/SVG
downloads. It draws the REAL code for the customer's content with the
designer's CSS geometry, measured in headless Chrome at their 270px preview:
- frames: `.qrFrm.frmX`;
- patterns: `.qrM` rx and scale;
- corner styles: `.qrEo`/`.qrEi`.

So thumbnail = preview = download by construction. JB had flagged a
mismatch: the file's thumbnails use their own label sizes, and its sub-pixel
borders round to 1px. qr-code-styling no longer draws anything.

**The preview encodes the code's own short link.** The slug is picked when
the code is first built (`lib/slug.ts`), carried through checkout in the
pending-QR stash, and adopted by `saveQrCode`. Preview and download are
byte-identical, which was verified by decoding below. Before checkout that
link is not live yet: scanning it shows "This QR code isn't active… starts
working as soon as checkout is complete". This was decided 2026-11-24
instead of serving unpaid drafts from our domain.

**Readability guard** (`designIssue` in lib/qrDesign.ts, enforced in the UI
and again by the server):
- **Colours:** the code must be darker than its background, with at least
  3:1 contrast (every preset passes); frame text must be legible on the
  frame colour.
- **Diamond corners** are allowed only with the Square and Rounded
  patterns. That rule is measured, not guessed, with macOS CoreImage:
  - **2026-11-24:** every pattern × corner style was decoded at three
    content sizes (short link, full vCard, ~300-character text), at preview
    and print resolution. Small dots + Diamond failed every time; Dots +
    Diamond failed long content at print size.
  - **2026-11-25:** printed sizes of 1.5–5 cm at 300 dpi were simulated,
    with camera blur and JPEG compression. Fluid + Diamond failed about
    half the sizes, even at 4–5 cm. Square, Rounded, Fluid alone and the
    plain baseline decoded at every size.
- **Logos:** with a logo, error correction goes from Q to H. All five
  patterns × two corner styles × three sizes decoded with a logo.
- **Not done: a real decoder in the browser.** Installing `jsqr` was not
  approved in-session; the guard is the measured rules above. Chrome's
  native `BarcodeDetector` could add a live check where available (not
  Windows or Safari).

**Divergences from the file**, all deliberate:
- **The sample-code copy is replaced:** under the preview, "This is your
  actual QR code. Scan it with your phone to test it before you continue."
  The tooltip says the same. JB: the preview must be the real code.
- **Frame thumbnails** are exact miniatures of the real design, not the
  file's own thumbnail CSS (JB).
- **Branded Designs is disabled**, without a tag, until its templates exist
  (JB). AI Designs is Coming Soon, as drawn.
- **Bubble has no arrow above its pill.** The file's
  `.qrLbl:before` is clipped by the label's own `overflow: hidden`, so it
  never shows there either. It is reproduced, not fixed: a designer bug,
  raised with JB.
- **The colour swatches** draw a fixed sample code at 32px; a real code at
  that size is noise.
- **Downloads:**
  - they omit the card shadow of Label and Top label (a preview effect);
  - the No Frame and Ribbon downloads keep the file's thin grey box edge;
  - JPG fills outside the rounded corners with white, while PNG and SVG
    stay transparent.
- **The SVG download** embeds Inter, so the lettering matches in any
  browser. Vector apps that ignore embedded fonts fall back to Arial for
  the frame text only.
- **Unmocked states:**
  - why Continue is disabled (red note);
  - logo upload errors and "Uploading…";
  - "Saving…";
  - edit mode, where Step 3 saves back to the code;
  - a paid customer sees no "Subscription required to download".
- **Dashboard and checkout views:** dashboard thumbnails and the checkout
  square show the design's colours and pattern unframed
  (member_main.html draws bare coloured codes).

**Where things live:**
- **Storage:** additive migration 0005 adds `qr_code.design` (jsonb, null =
  plain).
- **Logos:** uploaded on pick to R2 under `logo/`, PNG/JPG/SVG up to 2 MB
  (`QR_LOGO_FIELD`). Saved designs only accept logo URLs inside our bucket.

**Activation (JB, 2026-11-25):**
- **Step 3 says it:** for a new managed or hosted code, "It activates as soon
  as checkout is complete — scanning it now opens a 'not active yet' page.
  The image won't change." The tooltip says the same.
- **The "not active" page** leads with "Just created it? It starts working
  as soon as checkout is complete."
- **Verified end to end:**
  - the code saved at checkout keeps the previewed slug;
  - the preview after checkout is pixel-identical to the one before;
  - scanning then redirects, and the scan is counted on the event table,
    the dashboard and statistics.

**Print size guidance** (simulated, not yet confirmed with phones):
- **Short links, contacts, WiFi:** decode from 2 cm wide (frame included).
- **Long content** (~300 characters of text or a full address card):
  needs about 3 cm. That is physics, not design: about 73 modules at 2 cm
  is 0.25 mm each.
- **Real phones:**
  - **iOS passed** (Tami, 2026-12-01). Her dense vCard (circular pattern,
    logo, pink frame) failed at 2 cm on 2026-11-26. Reprinted unchanged at
    3 cm and 4 cm, it opened the right contact both times. JB had said a
    pass at those sizes means a minimum print size, not a defect, so the
    design is unchanged. The Printing tip's "3 cm or larger" is the
    answer.
  - **Android passed** (Tami, 2026-12-02, Galaxy Camera and Google Lens).
    Hosted and managed codes opened from the preview, the downloads and
    2/3/5 cm prints in both. The only failed print was Small dots at
    2 cm, as on her iPhone. It scanned at 3 and 5 cm.
  - **Google Lens and direct types:** Lens did not act on SMS or Plain
    Text ("tap shutter button to search"). For Email it opened
    protonmail.com in the browser. The Galaxy camera handled all three.
    The payloads were checked against the encoder on 2026-12-02:
    - Email is `mailto:addr?subject=…&body=…` (RFC 6068);
    - SMS is `SMSTO:+number:message`, the format iOS Camera and Samsung
      read;
    - Plain Text is the text alone.
    JB: no Lens-specific changes while the payloads are correct. The
    Email case is most likely Lens linking the domain inside the address.
    That is unconfirmed: the screencast was not checked.

**Printing tip (JB, 2026-11-26):** JB's wording, plus "Sizes refer to the
full printed design, including any frame, and are a guide rather than a
guarantee."
- **2026-12-02 (JB):** it now names the small dots pattern. It says to
  test "before printing in quantity", not "before distribution". Small
  dots stays available.
- **Where it shows:** under the ready banner after checkout, and otherwise
  under the codes list.
- **Where it does not:** Step 3 stays unchanged, as JB asked.
- **Unmocked.**

**Customer copy on static vs dynamic codes and on subscription end**
(audited 2026-11-26, changes approved by JB 2026-11-27, done). One term
throughout: "dynamic QR codes managed by BarcodesQR" against "static QR
codes", with the creator's type names.
- **Homepage FAQ:** both layouts give mainB.html's answer plus the static
  sentence. main_mobile.html's "pause… anytime" is retired, since there is
  no manual pause.
- **My Account, delete account:** JB's wording on dynamic vs static codes.
  The data line now names saved designs, logos, hosted pages and uploaded
  files. Deleting an account now also removes Step 3 logos from storage,
  which it did not before.
- **Help Center:**
  - the cancel article separates cancelling (paid period, then paused,
    restored on reactivation, static codes unaffected) from a failed
    renewal;
  - the new "Static vs. dynamic QR codes" article covers editing,
    tracking, activation, cancellation, reactivation and deletion.
- **Launch blocker:** the failed-renewal section (5-day grace, automatic
  reactivation) is written but hidden behind
  `SUBSCRIPTION_LIFECYCLE_LIVE` (lib/subscription.ts). JB: flip it only
  once both are built and tested with the payment processor.

**Still open:**
- **Dependency:** `qrcode-generator` is imported directly but only installed
  through `qr-code-styling`, which nothing else uses now. Make it a direct
  dependency and drop `qr-code-styling` when dependency changes are
  approved.
- **Phone testing:** done. iOS passed on 2026-12-01 and Android on
  2026-12-02. JB closes desktop QA once the Email payload is confirmed.

## Trial email — mailers/trial-v2, 2026-11-20 (JB, Monday 5740495302)

`trial-v2` replaces `trial/` as the trial email. It is ported verbatim
through `npm run emails:build` and is pixel-identical to the designer's file
at 750 and 390 (0.00%) in `/dev/emails/trial`.

**What is real now**
- **Sending:** checkout sends it once per new account, by email or Google
  (`lib/trial.ts`). It goes out after the response, so it never slows
  checkout, and a failed send is logged, never shown.
- **Links:** Dashboard → `/dashboard`, Manage Subscription → `/billing`,
  Help Center → `/help`, Terms → `/terms`, plus the support mailto.

**Deliberately not done** (no processor yet; Primer, with Stripe
underneath, is to be integrated later; marked `TODO(primer)` in the code):
- **Proof of payment:** it is sent on checkout, which proves nothing. It
  must move to Primer's payment-succeeded webhook, so a declined card can
  never get "payment confirmed".
- **Sent once per payment:** today "once" is per new account. The webhook
  needs a processed-event table so a retried webhook does not resend it.
- **Real values:** the amount, first renewal and price come from constants
  in `lib/trial.ts` ($1.00, +7 days, $34.95/month).
- **Billing descriptor:** "BARCODESQR.COM" is the mockup's sample, not a
  verified descriptor. A mismatch with the card statement is a chargeback.
- **Tax:** none is charged yet. If tax applies, the designer's note says to
  add "Tax" and "Total charged" rows.
- **Not built yet:** JB's other test steps (test card, renewal at
  $34.95/month, cancel-at-period-end, failed payments not activating) and
  the account showing subscription and renewal details.

**Open**
- **Resend rejects the local key:** "The associated domain with your API
  key is not verified". The key in `.env.local` predates the separate
  BarcodesQR Resend account (2026-11-11). Vercel's RESEND_API_KEY and
  EMAIL_FROM are also 85 days old: confirm production holds the new
  account's key and a verified sender, or no email of any kind is
  delivered.
- **The Privacy link 404s:** there is no Privacy Policy page (see above).
- **Signed-out Manage Subscription:** a signed-out reader lands on sign-in,
  then the dashboard, not Billing. Sign-in has no return-to yet.
- **Legal footer line:** the designer's legal line (company legal name and
  mailing address) is commented out in their file, "enable once confirmed".

## Statistics — member_stats.html, 2026-11-18 (JB, Monday 5733186104)

Postgres on Neon, no Tinybird (JB). `/statistics` is the designer's page on
real data; `/q/<slug>` records each scan **after** answering, with Next's
`after()`, so a slow or failing database never delays or breaks a code.

**Definitions** — the same everywhere (lib/scans.ts):

- **Bot**: empty user agent, a crawler, link previewer (WhatsApp, iMessage,
  Slack, Facebook, Telegram…), script or headless browser, or a browser
  prefetch. Stored with `bot = true`, never counted, never exported.
- **Scan**: every other request to `/q/<slug>`.
- **Unique scan**: the first scan of a code by one device on one day, in the
  owner's time zone. A device is a salted SHA-256 of IP + user agent + day;
  no IP is stored, and the hash changes daily so no one can be followed
  across days. Over a range, uniques are the sum of the days — one phone on
  two days counts twice. Two phones behind one Wi-Fi with the same browser
  version count once (an estimate, said as such to customers).

**How it is stored**:
- `scan_event`, one row per request: bots included, so the filter can be
  revisited.
- `scan_daily`, per code per day.
- `scan_visitor_day`, the day's device hashes, kept 2 days.

A scan's event, daily total and lifetime counter are written in one
statement, so they never disagree. A failed write is retried three times
over about 4 seconds, then logged as `[scans] could not record a scan`.

**Retention**: `/api/cron/scans`, nightly from vercel.json, keeps 180 days
on Bi-Annual and 90 days otherwise (the pricing section's promise; the trial
gets 90). The page offers no range longer than the plan. Lifetime totals on
the dashboard are kept.

**Tenant isolation**: every query filters on the signed-in user's id. A
`?qr=` naming someone else's code is ignored, and the export returns
nothing for it.

**Website codes are managed for new codes only.** Since 2026-11-18 a new
Website code encodes `/q/<slug>`, so it is counted and can be re-pointed
after printing. The server sets `routing: "managed"` and the browser
cannot. A code saved earlier keeps the link printed on it, and an edit never
changes how a code is routed. Static types (WiFi, Phone, SMS, Email,
WhatsApp, vCard, Location, Text, Google Review) still carry their content
directly. They have no tracking badge and no statistics.

**Before launch**:
- **Set `CRON_SECRET` in Vercel (Production and Preview)** — without it the
  cron answers 401 and nothing is ever deleted. Any long random string.
- **Optional `SCAN_SALT`**: falls back to `AUTH_SECRET`. Changing it only
  affects future unique counts.
- **Location headers are Vercel's** (`x-vercel-ip-*`): local scans have no
  country or city and show as "Unknown".
- **Membership expiry is not enforced yet** (no payment processor). JB
  approved the behaviour on 2026-11-19:
  - Managed codes can be paused when a membership ends; static codes
    cannot, since their content is in the image.
  - A voluntary cancellation keeps codes working until the paid period ends.
  - A failed renewal gets a 5-day grace period before they pause.
  - Paused codes are restored on reactivation, so pausing must never
    delete anything.
  - Build it at `/q` with the billing work.

**Divergences and unmocked states**:
- **Chart.js is not ported** (vendor script). The chart is SVG laid out on
  Chart.js's measured geometry: 0.42% mismatch at 1440, all in the live
  dates, live name and the legend (±2px). The tooltip and hover dots follow
  Chart.js's defaults; the mockup does not show them.
- **The y-axis grows past 10** when a day has more than 10 scans. The
  mockup's axis is fixed at 0–10, which would clip the line.
- **The ranges are 7 / 30 / 90 / 180 days**, capped by the plan. The mockup
  shows only "Last 30 days", which is today plus the 30 days before it: 31
  points, as its sample plots.
- **Filter** lists the customer's codes ("All QR codes" first). The mockup
  shows only the closed control.
- **"View all"** expands the panel in place, and "Show top 3" folds it
  back. The mockup's link goes nowhere.
- **Export data** downloads a CSV of scans, one row each, without bots or
  device hashes.
- **Icons and flags**: QR Name/Type uses the designer's three glyphs:
  Social's, Location's, and the QR grid for everything else.
  - Countries use their three SVG flags (UK, US, Thailand). Other countries
    get an emoji flag in the same circle, which is unmocked.
  - Cities, Continents, Browsers and OS reuse the designer's pin, globe and
    device icons, also unmocked.
- **Empty panel**: "No scans yet." is unmocked.
- **Fewer date labels on smaller screens** (JB, 2026-11-19, fixing the
  mockup's own overlap at 390). The count follows the chart's width:
  - desktop keeps the mockup's every third day;
  - tablet shows 6–8 and phones 3–5;
  - spacing is even, a fixed step from the first day to the last;
  - labels never sit closer than 56px apart.

  Every point is still drawn. Checked at 320, 360, 390, 430, 600, 768,
  1024 and 1440 for every range: no overlap.
- **Tap or arrow keys show a day's figures**. A tap pins the tooltip until
  the next tap elsewhere; the arrow keys step through days.
- **Unique Scans has an info button** with the explanation, at JB's request.
  It opens on hover, focus or tap and closes on Esc or a tap elsewhere.
  Unmocked; it uses lucide's Info glyph, as the creator's notes do.
- **"Tracking unavailable"** (JB, 2026-11-19) appears instead of anything
  that reads as zero:
  - when the filter is a static code, or the account has only static codes;
  - the Scans cards show "—", and the chart and panels show the words;
  - the Filter list marks static codes "(Tracking unavailable)";
  - My QR Codes uses the same words where it used to say "N/A".

  All of this is unmocked.

## Pricing — 2026-11-13 (JB, Monday 5720638425)

mainB.html's pricing section: $34.95/month after the $1 trial (was
$39.95), Save 14% / Save 43%, the new benefit lists, "Best value" on
Bi-Annual, 1.25em list lines 0.4em apart. Desktop matches the file within
0.35% at 1440.

- **main_mobile.html was not updated** (still $39.95, Save 25%/50%, old
  benefits). The phone layout shares the plan data, so it shows the new
  prices and benefits in its own layout — the designer's mobile file is
  behind, not the site.
- The same price is also changed where it was repeated: the paywall's
  "Renews at $34.95/month", the Terms' Monthly Plan line (legal text — JB
  to confirm), and the dev email preview's sample charge. The mailers
  themselves take the amount as data.
- Nothing charges anyone yet (no processor), so no billing logic changed.

## My Account & Billing — member_myaccount / member_billing.html, 2026-11-10

JB, Monday 5709834361. `/account` and `/billing`, in a new shared members
shell (`components/members/MembersShell`) that My QR Codes uses too: the
files' sidebar with the ACCOUNT group and their icons, the real name and
plan at the bottom, and — at 1024px and below — the drawer behind the
title's burger, which the dashboard never had (member_main.html did). Sizes
measured against the files: every card/field/button lands on the same
pixels at 1440 (0.85% diff, the remainder is live data).

**Working:**
- Profile: prefilled, the file's validation messages, saved, persists.
  A new email changes nothing until the new inbox opens a link
  (`/auth/confirm-email`, 24h, single use; tokens can't sign anyone in).
- Password: set (accounts made at checkout have none) or change (current
  password required); "Last updated n days ago". The Log In box gained
  "Have a password? Sign in with it instead" — unmocked; the file's box is
  link-only, and a password would otherwise be useless.
- Preferences: time zone (every IANA zone), used for My QR Codes' dates.
- Delete: the file's two-step panel ("Type DELETE"), plus the password when
  there is one; deletes codes, sessions, sign-ins and the uploaded files.
- Tabs scroll to their card and flash it, as their script does.

**Honest, not built** (JB: no buttons that do nothing):
- **Billing has no processor behind it.** The plan card shows the real
  plan, status and start date; payment method, address and invoices say
  "No … on file / yet". No Upgrade, Cancel, Update Card, Remove, Edit
  Address, Download PDF or View all — each needs the processor. The
  hosted-codes-after-expiry policy (JB) is still undecided.
- **2FA** "Not available yet"; **Email reports** "Not available yet".
- **Language**: English only.
- **Email change** needs Resend's sending domain verified (it is not:
  "The associated domain with your API key is not verified") — until then
  the page says the confirmation could not be sent and keeps the old email.

**Found on the way:**
- **No Privacy Policy page exists** — every footer and the paywall link to
  one (`/legal/privacy`, `/privacy`), and there is no mockup. Launch item.
- The dashboard footer's Terms link was `/legal/terms` (404) → `/terms`;
  the paywall's Support link was `/support` (404) → `/help`.
- The just-saved row in My QR Codes had its Download QR over the Scans
  cell; per member_main.html that row has no Scans cell on desktop.
  **Every other row had the same overlap until 2026-11-19**: the full
  button was wider than the Actions column. They now have the mockup's
  `.dwn`, a 38px outlined icon button. Phones keep the full-width button.
- `sync:design -- page.html` never re-fetched the CSS a page uses, so new
  pages arrived unstyled and the old default.css was called "unchanged".
  Named syncs now follow references too.

## Tami's desktop QA, 2026-11-10

All 23 types create, preview, download and scan. Every hosted failure she
saw on www is the domain (docs/DOMAIN.md): 12 of her 13 codes open on
barcodesqr.vercel.app (`domain:check --slugs …`). The thirteenth was ours:

- **The /q redirect was stricter than the codes it replaced.** Links saved
  by the old desktop form could be bare ("forms.gle/x") or http:// — the old
  code added https:// when drawing — and the redirect refused them: 404. A
  space crashed nothing but failed validation (404); a non-ASCII character
  ("ankieta-żółw") crashed the redirect itself (500). Now every stored link
  is parsed as a browser would (percent-encoded), bare ones get https://,
  Feedback and App Link accept http://, Payment stays https-only, any other
  scheme is refused.
- Payment / Feedback / Event "previously went straight there": they are
  hosted/redirected on purpose (JB, 2026-11-02 and 11-05); they work once
  the domain moves. Codes printed before carry their old content and still
  work as printed.
- Plain Text opening as text/search on iPhone is expected: JB decided it
  stays a static text code (2026-11-02); the note card is the preview only.

## JB's pre-QA notes, 2026-11-09

- Audio says "Upload your audio file" on mobile too (the mobile file still
  says "Upload your audio").
- Business hours: the hint now says they are **daily** hours in the
  business's zone ("Daily hours, in Sofia time…"), which is also how the
  status is worked out. The weekly schedule is deferred (JB).
- The old Payment receipt ("Payment successfully completed") was the
  original desktop step 2's preview — unreachable since all 23 types moved
  to the new screens, and still visible on www's old deployment. Deleted.

## Desktop step 2, group 4 (the last five) — ported 2026-11-05

Payment, Audio, Coupon, Feedback and Business Page (JB, Monday
5696610943): all 23 types now have the new desktop step 2. Pixel diffs at
1440: 1.9–2.7% (the hidden tracking badge and live data). Mobile markup
unchanged (skeleton identical before/after). No overflow 800–1180.

- **Payment and Feedback are redirected now** (`/q/<slug>` → the
  customer's link, no page between): editing the link keeps the printed
  code, and scans are counted. The redirect only follows a well-formed
  https:// link. Codes printed before carry the link itself.
- **Payment provider matching was a substring test** — "paypal.com.evil.io",
  "notpaypal.com" and "https://paypal.com@evil.io" all passed as PayPal.
  Now the real host (URL parser), the provider's domain or a subdomain.
  Nothing anywhere is labelled "verified". An open redirect *on* a
  provider's own domain cannot be detected and is not attempted.
- **Coupon expiry** ends at 23:59:59 on the expiry date in the business's
  zone (saved with the coupon, as Event and Business do); older coupons use
  the visitor's clock.
- **Audio** saves the running time with the file at pick time, so the file
  card shows it at once; "Upload your audio file" on desktop (the mobile
  file still says "Upload your audio").
- **Designer bug reproduced**: desktop's step-rail rule `.createDsk2 .top`
  also pads the audio player's `.top` row and gives it a bottom border.
- **Feedback desktop preview** has no sample business name (the mobile file
  still shows "Harbor & Sage Co."); a scan note under the caption.
- **Business**: phone/email and website/address paired; the file's sample
  badges (Instagram, Facebook, TikTok, YouTube) while nothing is typed;
  real profiles once filled, on both layouts and the published page.
  **Weekly hours / closed days are not built**: both business files have
  one Opens/Closes pair (overnight works). JB asked for a weekly schedule —
  needs a design. Their hint says hours use "their local time"; the code
  uses the business's zone, which is the correct one.
- **Every creator <select> has its caret now** (WiFi security, country,
  provider, time zone): the 2026-11-02 sync switched the creator's
  `background` to `background-color`, which un-hid reset.css's caret; that
  knock-on was missed then. `.mc-select` in globals.css.

## Fixes from Tami's iPhone recheck, 2026-11-03

- **Safari downloads**: the dashboard's Download SVG/JPEG did nothing in
  Safari (fine in Chrome). Safari drops a download that does not start in
  the click; ours waited for the QR library and a render first. Files are
  now prepared as the menu opens / the pointer reaches "Download QR", the
  library preloads with the dashboard, and the click hands over a ready
  blob. Verified in Chrome; **Safari itself is untested here** (no WebKit
  in this setup) — Tami to recheck.
- **Messenger** refused every link: the normaliser strips a mobile "m."
  prefix (m.facebook.com) and m.me is Messenger's own domain. Fixed;
  every platform now round-trips handle → link → valid.
- **Menu's "Category / Section" accordion removed** — it duplicated "Add
  Section". A menu saved with a category gets it as its first section
  heading when opened for editing; published menus are unchanged until
  then. A departure from both menu files, at QA's request.
- **"Already a member? Log in"** under the paywall's payment form
  (unmocked): it swaps in the Log In box. Google works; the emailed link
  needs the mail service (Resend), which is still not connected.
- **"Logged out after taking too long"**: nothing in the code expires a
  session sooner than 30 days. Not reproduced; the join form appears when
  the creator was opened signed out (or on another domain). Asked Tami for
  the steps.

## Desktop step 2, group 3 — create_desktop_*.html, ported 2026-11-02

Google Maps, Event, Email, SMS, Phone and Plain Text (JB, Monday
5684516982), as groups 1–2: the mobile forms and previews, zoomed, with
`useDesktop()` variants. Pixel diffs at 1440: Phone 0.29%, Plain Text
0.40%, Email 0.45%, SMS 0.46%, Event 1.8% (their zone list is filled by
script after capture), Maps 2.2% (live map tiles). No overflow 800–1180.

- **Event is hosted now** (JB: the photo header must reach the scanned
  page). The page is the preview in page mode; no cover → the approved
  teal-blue gradient; times carry the zone's city ("Tokyo time",
  unmocked). "Add to Calendar" opens a choice of Apple Calendar
  (`/q/<slug>/event.ics`, a real URL so iPhones offer "Add"), Google
  Calendar and Outlook — unmocked; the file has the one button. No end
  time → one hour; an end time earlier than the start with no end date
  runs past midnight; all-day uses date-only values (end inclusive).
  Times are converted in the chosen zone, DST included (lib/calendar.ts).
  Event codes printed before carry the event and keep working.
- **Desktop-only Event fields** (the mobile file has none): start/end side
  by side, All-day, a 31-city time-zone picker (their script's list, the
  visitor's own zone first), Cover image. An all-day event needs no time,
  so editing one on a phone still saves.
- **Google Maps**: the map loads on desktop (it waited for a card to be
  opened), drawn at its own scale so Google's controls and attribution
  are whole; arrow keys move through suggestions. The embed is keyless and
  centres on the place's name and address; the QR and "View on Google
  Maps" open the exact place id once `GOOGLE_PLACES_API_KEY` exists —
  without it the picker still offers only what was typed.
- **Plain Text no longer encodes the Title** (JB): the text alone. Codes
  printed before keep their first line.
- **The note sample** now runs "Wi-Fi: CozyCornerWiFi Schedule: …" on one
  line, as both files do; ours had broken it.
- Email/SMS/Phone copy from the desktop files: "Subject (optional)",
  "Message (optional)", "Pre-filled SMS (optional)", "Open a pre-filled
  text message", "Enter phone number"; To and Subject side by side.

## Desktop step 2, group 2 — create_desktop_*.html, ported 2026-10-30

Image, WhatsApp, Menu, WiFi, Video and Google Review (JB, Monday
5679427845), the same way as group 1: the mobile forms and previews,
zoomed, with `useDesktop()` variants taken from the files' `createDsk2`
rules. Pixel diffs at 1440: WhatsApp 0.43%, WiFi 0.85%, Video 1.3%, Menu
2.3%, Image 2.5%, Review 2.6% — the hidden tracking badge, Menu's "Add
Section", and the items below. No overflow at 1180/1024/900/800.

- **Departures JB asked for, against the files:**
  - WhatsApp's bubble has no delivery ticks (nothing has been sent).
  - WiFi's preview draws the real code once the network is complete; the
    file's sample picture until then. The caption still says "Sample code
    shown…" — the file's string; raised with JB.
  - Video no longer offers AVI ("MP4, MOV, WEBM"): nothing converts
    uploads and no browser plays AVI. A file this browser cannot decode is
    refused before upload. An iPhone HEVC .mov can still fail on some
    Android browsers — real conversion needs a transcoding service.
  - The gallery counter gives the real count once pictures are in (the
    file's script always says "of 10"); one picture shows no arrows,
    counter or strip.
- **Country list:** the files list 30 countries; all ~230 now, theirs
  first. JB asked for a *searchable* picker — that replaces the files'
  `<select>` with unmocked UI, so it is a question, not built.
- **Shared fixes that reach mobile too:** national numbers ("07700…",
  "081…") lose their trunk 0 in the code (not in Italy); WiFi checks 32
  BYTES of SSID, WPA 8–63 or a 64-hex key, WEP 5/13 or 10/26 hex; Google
  Review links must be on a Google host (g.page, maps.app.goo.gl,
  search.google.com, google.*, share.google, goo.gl, g.co); drag & drop
  now works on every upload box (it never did; the copy promised it).
- **WiFi passwords are stored** with the code so Edit can restore them,
  readable only by the owner's session, like every other saved value.
- **Menu's "View full menu"** stays decorative in the creator preview; the
  hosted page is the full menu and has no such button.

## Image reframing — not in the file, added 2026-10-21

Tami found uploaded photos showing only their middle in "Your Image
Preview", with no way to move them. On phones, tapping a gallery thumbnail
now opens the same ImageAdjuster the logo/cover fields use (drag, zoom,
reset) and turns the preview to that picture; the crop is stored on each
image and replayed in the tiles, the preview and its thumbnail strip. On
desktop the Image field is now `adjustable: "wide"`. Unmocked: the hint
line borrows the form's sub-label style — the designer should draw it.

## Paywall on phones — modal_join.html's ≤992px rules, ported 2026-10-20

Tami (QA) could not pay on her phone: the sign-in buttons ran into each
other, "Credit or Debit Card" wrapped to four lines, the envelope sat below
the email field, and the card number was hard to see in full, so a test
number gained three extra digits and failed the Luhn check. Only the
desktop layout had ever been ported. Below `lg` the paywall now follows
the file's small-screen rules: one column at 400px max, 22px/20px padding,
Google and Apple stacked, the four payment tiles two by two up to 480px,
16px inputs (iOS zoom), smaller logo. Desktop is unchanged except that the
envelope now centres on the email field there too.

- **Card numbers are capped by type**: 15 digits for Amex, 19 for the
  Maestro/UnionPay/Discover-65 ranges, 16 for everything else. A rare
  19-digit Visa would be cut off; moot once a processor's hosted card field
  replaces this one, which is still the plan (see validation.ts).
- **Type sizes on phones are the file's ≤992px values, not its `vw`
  scaling** below 420px; checked at 390, 360 and 320 for overflow.
- **The CVC placeholder "(Back of card)" still truncates at 360px** — it
  does in the file too.



The fields the schema marks `adjustable` — vCard and Social profile photos
(`circle`) and the multi-link cover (`wide`) — can now be repositioned and
zoomed after upload, matching what the live creator at barcodesqr.com offers.
`adjustable` had sat unread in `fieldSchema.ts` since the schema was generated;
the control was never built here, and the PM spotted it missing.

**The designer has never mocked it.** The layout follows the live product — a
drag hint, a zoom slider and a reset — drawn with this app's own tokens rather
than copied pixel for pixel, because there is nothing to copy. If a mockup
arrives later, expect to redo the styling.

Framing is stored as three numbers (`crop: {x, y, zoom}`) beside the file and
replayed through `cropStyle`, so nothing is written to the image, re-framing
never re-uploads, and the adjuster and the phone previews cannot drift apart.
**It is not baked into the file**, so anything that later renders these images
outside React — a hosted landing page, a PDF, an export — has to apply the same
transform or it will show the uncropped original.

## Transactional emails — built, unwired

The two mailers the designer sent are ported and verified: "Your 7-Day Trial Is
Active" and "Payment Received". Both pixel-diff at 0.00% against
`html_files/mailers/` at 750 and 390. **Nothing calls either one**, and nothing
can until a payment processor exists — both emails assert that money moved, and
the only thing that knows is the processor.

`docs/EMAILS.md` is the instruction sheet: the payloads, which provider event
maps to which email, and why the call belongs in the webhook rather than in
`checkout()`. Read it before wiring, not after.

The things that must be settled with the payments work:

- **Idempotency has no home.** Providers redeliver webhooks, and sending is not
  idempotent. A seen-event-id table is needed or customers get duplicate
  receipts. There is no such table.
- **A failed send disappears.** `send()` throws; the handler must swallow that
  to avoid triggering a redelivery of the whole event, which leaves a missing
  receipt nobody hears about. A queue with retries is the real fix; an alert is
  the minimum.
- **`manageUrl` points at `/dashboard`** because there is no billing portal.
  Both "Manage or Cancel Subscription" buttons go there. A portal session URL
  is the right target but they expire, so a stable route of ours that mints one
  on click is the better shape.
- **`statementDescriptor` defaults to `BARCODESQR.COM`,** copied from the
  mockup. It must be checked against whatever the processor is actually
  configured with — a mismatch is what a chargeback looks like.
- **Nothing has been opened in a real mail client.** Only headless Chrome. The
  templates carry VML and MSO conditionals purely for Outlook, and that path
  renders in no browser.

### Designer issues found while porting

Reproduced faithfully rather than corrected, per the fidelity contract. Both
are worth raising upstream:

  1. **The receipt's second button says two different things.** Outlook reads
     the VML `roundrect` and shows "Manage Subscription"; every other client
     reads the anchor beside it and shows "Manage or Cancel Subscription". The
     trial email says "Manage or Cancel Subscription" in both, so the receipt is
     the odd one out.
  2. **The dark-mode logo swap is half-wired.** `logo_dark.png` ships in both
     files, but the `@media (prefers-color-scheme: dark)` rule that would show
     it is commented out — only the `[data-ogsc]` rule is live, and that is
     Outlook.com's attribute. Both files also declare
     `<meta name="color-scheme" content="light only">`, so this may be
     deliberate; ask which they meant.

### Known divergences

- **Absolute URLs for images and links.** The mockup's `src="logo.png"` and
  `href="#"` cannot work in an inbox. Images are served from `public/emails/`
  and links resolve against `APP_URL`. This is the sanctioned divergence and it
  is the ONLY thing the skeleton diff reports for either file.
- **The plain-text alternative is unmocked.** The designer ships HTML only, and
  `send()` requires both. Written by hand in `src/emails/*.ts`, following the
  mockup's own copy and ordering. No tool diffs it — when a string changes in
  the HTML, it has to be changed there too.
- **Privacy links to `/legal/privacy`, which does not exist,** matching the
  site footer, which 404s the same way. Not an email problem; listed here so it
  is not discovered from an inbox.

## Review modal — waiting on two triggers

The "How was your experience?" modal is built and wired, but it cannot appear
yet, because neither signal it depends on exists:

  1. **Paid activation.** The dashboard reads `user.plan !== "free"`, and
     nothing sets that column — checkout does not take a real payment. Marked
     in `app/actions/paywall.ts`.
  2. **A successful download.** Step 3 of the creator, which owns the download
     buttons, is shelved. The handler must call `markDownloaded()`; marked in
     `CreateWizard.tsx` beside the shelved block.

Both land automatically once those steps are finished — no further wiring.
Rules and reasoning are in `lib/reviewPrompt.ts`; 13 assertions cover them.

**Submitted feedback goes nowhere.** `ReviewPromptGate` logs it and marks the
prompt suppressed. Before launch it needs a destination, and `markSubmitted`
should move to the success path so a failed send does not lose the review and
silence the prompt at the same time.

**State is per-device.** It lives in localStorage, because the download is a
client event and there is no table for it. "Never ask again" therefore does not
follow a user to another browser. Move it to the user row when the download
becomes a server event — the shape is small and serialisable so only `load`
and `save` change.

## The mockups have no viewport meta

None of the designer's HTML files declare `<meta name="viewport">`. On a real
phone they lay out at Chrome's 980px fallback, so their own `max-width: 767px`
and narrower rules never fire — the pages render zoomed-out rather than
responsive. Our app sets the meta through Next, so it does respond.

This matters for verification: `scripts/design-diff.mjs` sets
`mobile: args.width < 600`, so a `--width 390` run compares a mockup laid out
at 980px against a port laid out at 390px. **Mobile pixel-diff numbers taken
that way are not meaningful**, including the 390px figures quoted in earlier
handovers. Measuring with `mobile: false` gives the designer's *intended*
responsive layout and is the comparison worth making until the meta is added
upstream — which is the real fix, and worth raising.

## Verification gaps

- **`npm run skel` and `npm run diff:design` were not run** against the upload
  changes. They need a Chromium binary, which was not installed on the machine
  at the time. The mocked states are byte-identical to the previous port, so
  the diff should be clean, but it has not been demonstrated.
- **Only the Image and Video types were exercised end to end** in a browser.
  PDF, Audio and the multi-link per-row logo share the same code path
  (`FileControl` / `uploadFile.ts`) and were covered by the API-level tests,
  but not clicked through.
