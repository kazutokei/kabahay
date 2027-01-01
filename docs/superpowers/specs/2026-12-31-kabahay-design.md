# KaBahay: Design

Status: approved 2026-12-31. Source: `SILONG_HANDOFF.md`, amended by the conversation of 2026-12-31. Where the two differ, this document wins.

## Intent

KaBahay (first called Silong) is an offline-first web app for typhoon readiness in Philippine barangays: alerts, evacuation centers, flood and outage reports, and "I'm Safe" check-ins. It must stay useful on a congested 2G/3G connection and a dying battery.

It is a portfolio piece (stated in the handoff), built carefully enough that nobody would be harmed by mistaking it for a live service.

## Goals

- Every feature works offline after the first complete visit.
- No sign-up, API keys or database. `npm run dev` is enough.
- Interface in English, Taglish and Bisaya (Cebuano).
- Ultra-Lite mode: text and cards only, never any map code or tiles.
- Offline behavior and page sizes are proven by tests and measurements in the README.

## Non-goals for version 1

- Sharing reports between visitors, Supabase, accounts, moderation.
- Push notifications, turn-by-turn routing.
- Showing live official storm signals (no suitable source identified).
- Translating what people type.

## Anti-goals

- Presenting demo, sample or estimated information as official or real.
- Saying a report was sent when it was not.
- Showing an unreviewed Bisaya safety instruction.
- Dead buttons, forced modals, decorative effects.

## Approaches

| Approach | Trade-off |
|---|---|
| **Local-only reports, simulated sync (picked)** | No setup or spam risk, and the offline queue is still real. Not truly crowdsourced. |
| Shared reports through Supabase | A stronger demo, but needs a database, spam limits and moderation. |

The user approved local-only. Supabase can be added later behind the same report-storage interface.

## Decided by the user

- The four tabs, features, stack and visual direction in the handoff, as amended here.
- Bisaya in version 1. The user speaks it and will review the translations.
- Local-only reports and the build order below.

## Technical shape

These are builder calls, not user decisions.

- Next.js App Router, TypeScript and Tailwind, exported as a **static site**. Nothing here needs a server, and static files are simple to cache offline.
- A small custom service worker. A post-build step lists the built files to cache. Updates activate on the next launch, never mid-form.
- `idb` for IndexedDB, Leaflet for the map, `lucide-react` for icons. System fonts, except the one title font under Brand.
- Vitest for logic; Playwright for offline and end-to-end tests.
- Settings and checklist live in `localStorage`; reports, votes, queue and cached weather in IndexedDB.

## Brand: Bubong

The user asked for branding that feels modern, local, simple and effective. Direction: Bubong (roof), with a black dark mode. Mockups: https://claude.ai/artifact/KYC4UNVReokcXrvXADKDWP ("Bubong, refined").

- **Name:** KaBahay. It was first called Silong, which an unrelated school project for Batangas City (`Ronjae-Calvin1/SILONG`) also uses. Pair it with the tagline "Typhoon help that works offline" in the page title, README and link previews. The README says the two are unrelated.
- **Logo:** an uneven roof line over one dot, a person under shelter. It must work in one color and at small icon sizes.
- **Local detail:** the wavy edge of a corrugated *yero* roof, used only under the header and the I'm Safe panel. No other decoration. Drawn in SVG or CSS, never an image download, and dropped in Ultra-Lite.
- **Colors:** Signal blue `#0B47C2`, Yero blue `#093A9F`, Night blue `#8DB4FF` (dark-mode actions), Night `#09090B`, Ink `#0B1220`, white.
- **Alert colors** are reserved for alerts and status, never branding. Safe panels use `#047857` so white text stays readable.
- **Type:** Archivo Expanded 800 for the logo and titles only, self-hosted and subsetted, with a system fallback. Ultra-Lite and the status card do not load it. All other text uses the phone's font.
- **Shape:** 8px cards, 6px controls, thin borders, flat color, no shadows. Revised after the UI/UX audit.

## App shell

- Mobile: bottom navigation with Alerts, Shelters, Reports, I'm Safe. Desktop: top navigation.
- Connection bar: status and last weather update.
- Status has three values: Online, Weak connection, Offline. `navigator.onLine` alone is not trusted; a small uncached same-origin request with a timeout confirms the connection. Check on load, on the `online` event, when the tab regains focus, and before syncing. No constant polling, to save battery.
- Settings: barangay, language, Ultra-Lite, light/dark, Storm Simulator.
- Default barangay is Tumana, Marikina, with a visible prompt to change it.
- Tap targets at least 44px, WCAG AA contrast, and color always paired with text.

```text
+--------------------------------+
| Online - updated 2:15 PM  [1]  |
| DEMO: SIGNAL #3 (not real)     |  only in simulator
+--------------------------------+
| Brgy. Lahug, Cebu City  change |
| [Signal #3]  [Red Rainfall]    |
| Rain 32 mm/h     Wind 95 km/h  |
| Next 12 hours                  |
| Go-bag checklist   4/12        |
| Hotlines: 911 | Red Cross 143  |
+--------------------------------+
| Alerts | Shelters| Reports|Safe|
+--------------------------------+
```

## Languages

- `English / Taglish / Bisaya`, always visible and saved on the device. Set the page language to `en`, `fil` or `ceb`.
- Choosing a barangay in a Cebuano-speaking area offers Bisaya once. It never switches automatically.
- Covers all interface text, checklist items, flood depths, errors and check-in messages.
- Official terms stay recognizable ("Signal #3", "Red Rainfall Warning"), with an explanation beneath.
- Every Bisaya line carries a reviewed flag. Unreviewed lines show in English. The user reviews one plain list before launch; lines are marked reviewed only after their confirmation.
- A test fails if any language is missing a line.

## Alerts

**Live mode** uses Open-Meteo: current rain and wind, plus the next 12 hours.

- No TCWS value is displayed. The card says signals come from PAGASA and links there.
- Rain color is an estimate from hourly rainfall and is labeled "Estimate, not a PAGASA warning": none below 7.5 mm, yellow 7.5 to 15, orange above 15 to 30, red above 30. Use the highest hourly value in the next 3 hours.
- Offline shows the last saved forecast and its age. Past hours are dropped; over 6 hours old gets a stale warning. With no saved forecast, say so and never imply safe conditions.
- Requests send the selected barangay's coordinates, never GPS. Credit Open-Meteo. Its free API is non-commercial only.

**Storm Simulator** has two choices: Live Weather, and Demo Signal #3. Demo shows a permanent "DEMO, not a real alert" banner on every tab, with Signal #3, red rainfall and fuller sample shelters. Signal #3 means 89 to 117 km/h winds, so the demo weather must match. Turning it off restores live mode without touching the user's own data.

**Checklist** ticks persist offline. **Hotlines** always include 911 (national emergency) and 143 (Red Cross). Coast Guard, NDRRMC and local DRRMO numbers are included only if confirmed on an official source during the build; otherwise omitted.

## Shelters

- At least 12 sample centers across the seeded barangays. Every card, and the page itself, is marked "Sample data. Confirm with your barangay."
- Names are plausible but plainly generic, so sample occupancy is not attached to a real facility.
- Filters: city, status, amenities. Sorted by straight-line distance from the selected barangay, or from GPS if the user asks. GPS never leaves the device.
- List first. In normal mode, "Show map" loads Leaflet and OpenStreetMap tiles with attribution. Ultra-Lite has no map button. Offline explains that the map needs a connection.

## Reports

- Filter by city, barangay and category: flood, power, water, road.
- Form: barangay, category, location note, flood depth if relevant, summary. Location up to 80 characters, summary up to 200. Warn against including personal details.
- Flood depths use MMDA's full seven-level scale, correcting the handoff:

| Depth | Inches | Vehicles |
|---|---|---|
| Gutter | 8 | Passable to all |
| Half-knee | 10 | Passable to all |
| Half-tire | 13 | Not passable to light vehicles |
| Knee | 19 | Not passable to light vehicles |
| Tire | 26 | Not passable to all |
| Waist | 37 | Not passable to all |
| Chest | 45+ | Not passable to all; call 911 if in danger |

- One vote per report per device, "Still Happening" or "Subsided", and it can be changed.
- Freshness runs from the latest of creation or a "Still Happening" vote: normal under 3 hours, faded from 3, hidden under "Older" from 12. More Subsided than Still Happening votes, with at least 2, labels it "Likely subsided".
- Sample reports are labeled, with times relative to first load. Demo reports appear only in the simulator.

**Real reports.** Because reports stay on the device, the page links to MapaKalamidad.ph as the place to send a public flood report.

**Queue.** Every report is saved locally first with a unique ID, then marked Queued. It leaves the queue only after the storage interface confirms delivery. Retrying the same ID never creates a duplicate. Sync runs when the connection is confirmed, with increasing delays after failures. None of this is shown, because nothing really leaves the phone.

In version 1, delivery goes to a simulated server on the same device. The page states: "Reports stay on this phone. No one else can see them." Every saved report reads "Saved on this phone". The connection check is real, so going offline genuinely holds the queue.

## I'm Safe

- Name, barangay, status (Safe at Home, At Evacuation Center, Need Assistance), optional battery and optional note of up to 120 characters. Battery fills automatically where supported and can be typed everywhere.
- Copies a message in the selected language. The note stays exactly as typed. If copying fails, the text is shown selected.

> [KABAHAY] Si Kent LUWAS, naa sa balay sa Brgy. Lahug, Cebu City (Batt: 42%, 2:15 PM). Walay kuryente, naay tubig.

- The share link opens a standalone page (`/card.html#...`) with no framework, under 20 KB in total. Data after `#` is not sent to the server. Tell users that anyone with the link can read it.
- The link includes a format version, language and creation time. The card shows the date and age prominently, treats all content as plain text, and gives a clear message for broken links.
- Creating the message and link works offline. Opening a link for the first time needs a connection.
- "Need Assistance" states that KaBahay does not alert rescuers and shows a 911 call button.

## Sample places

Tumana and Malanday (Marikina), Santolan (Pasig), Bagong Silangan (Quezon City), Ermita (Manila), Lahug (Cebu City), plus one each in Mandaue, Talisay (Cebu) and Cagayan de Oro. Verify coordinates during the build.

## Build order

1. App shell, languages, settings and offline loading
2. Alerts and Storm Simulator
3. Shelters
4. Reports and queue
5. I'm Safe and status card
6. Bisaya review, tests, measurements and README

7. First launch: setup and policies, spotlight guide with replay, delete my data (added 2026-12-31)
8. Android app (added 2026-12-31)

## Android app

Tauri 2 wraps the same `out/` files. App ID `io.github.kazutokei.kabahay`, which cannot change once published.

- Phone calls and outside links are handed to Android in Rust, because plain `tel:` links do nothing in a web view.
- The connection check asks Open-Meteo for Manila weather. The app's own files always answer, so they prove nothing.
- No service worker is needed. The files ship inside the app.
- Status card links are hidden until there is a public website for them to open.
- Location is requested only after "Use my location". Android cloud backup is off, so reports and names stay on the phone.

## Done when

- Lint, type checks, tests and production build pass.
- An automated browser test loads the app, goes offline, reopens all four tabs, queues a report, reconnects, and finds it delivered exactly once.
- Ultra-Lite makes no Leaflet or tile requests.
- The status card is under 20 KB. Main page size is measured and reported honestly, with no invented target claim.
- Demo and sample labels appear in all three languages.
- The user has approved the Bisaya list.
- README covers the problem, sync flow, screenshots, limitations and deployment.

## Left to the builder

Component boundaries, exact spacing, checklist wording, link encoding and retry timings, within the rules above.

## Sources

- [PAGASA wind signals](https://pagasa.dost.gov.ph/learning-tools/tropical-cyclone-wind-signal)
- [MMDA flood gauge, Rappler](https://www.rappler.com/nation/weather/36829-mmda-releases-standard-flood-measurements/)
- [Rainfall colors, Cebu Daily News](https://cebudailynews.inquirer.net/546122/explainer-what-do-color-coded-rainfall-warnings-mean)
- [Open-Meteo terms](https://open-meteo.com/en/terms)
- [Emergency hotlines, Rappler](https://www.rappler.com/environment/disasters/191715-list-emergency-hotlines-social-media-accounts-philippines/)

The rainfall, flood and hotline facts come from search summaries of news coverage, not primary agency pages. Recheck them against PAGASA, MMDA and the agencies before launch.
