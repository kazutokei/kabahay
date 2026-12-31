<img src="assets/icon.svg" width="64" height="64" alt="">

# KaBahay

_Malayo man o malapit, magkaBahay._ (Far or near, one home.)

**[Open KaBahay](https://kazutokei.github.io/kabahay/)**

**Typhoon help that works offline.** A phone-first web and Android app for Philippine barangays, in English, Taglish and Bisaya.

> **KaBahay is a portfolio project, not an emergency service.** The list of evacuation centers is incomplete, reports never leave your device, and rain levels are estimates. In danger, call 911. For official warnings, use [PAGASA](https://www.pagasa.dost.gov.ph/).

When a typhoon arrives, signal and power usually go first. KaBahay saves itself to the phone on the first visit, so every tab still opens with no connection.

| Home (demo storm) | Shelters | Reports | Flood depth, dark | I'm Safe | Ultra-Lite |
|---|---|---|---|---|---|
| ![Home](docs/screenshots/home.png) | ![Shelters](docs/screenshots/shelters.png) | ![Reports](docs/screenshots/reports.png) | ![Choosing a flood depth](docs/screenshots/report-flood.png) | ![I'm Safe](docs/screenshots/safe.png) | ![Ultra-Lite](docs/screenshots/ultra-lite.png) |

## What it does

- **Home:** one short message about what to do, over a house whose sky follows the forecast. Below it: rain, wind, a go-bag checklist and emergency numbers.
- **911:** the same red button in the same corner of every screen.
- **Shelters:** the nearest real evacuation center first, then the rest by distance, with an optional map. Where none is listed nearby, it says so. It cannot tell if a center is open or full, so it always says to call the barangay first.
- **Reports:** flood, power, water and road problems, reported in short steps. Pick a flood depth on a person drawn to scale.
- **I'm Safe:** tap a picture, then "Share how I am". You get a ready-to-send message, plus a link to a 10 KB status card that needs no app.
- **Ultra-Lite:** no map, brand fonts or drawings, for weak signal and low battery.
- **First launch:** one short setup screen with 911 always in reach, then a 7-step guide that can be replayed from Settings.
- **Your data:** a [Privacy Policy](src/app/privacy/page.tsx), [Terms](src/app/terms/page.tsx) and a "Delete my data" button.
- **Storm Simulator:** a made-up Signal #3 typhoon, always marked as a demo.

## How a report survives losing signal

```mermaid
flowchart LR
  A[Write report] --> B[Saved on the phone<br/>with its own ID]
  B --> C{Really online?}
  C -- No --> D[Queued] --> C
  C -- Yes --> E[Send]
  E -- Failed --> D
  E -- Confirmed --> F[Synced]
```

A report leaves the queue only after delivery is confirmed. Sending the same ID twice never creates a second report. `navigator.onLine` is not trusted alone, so a tiny request checks the connection first.

In this version the "server" is simulated on the same device. It sits behind one interface, [`report-server.ts`](src/lib/report-server.ts), so a real one can replace it.

## Measured size

Compressed transfer from KaBahay's own server, measured with `npm run sizes` on 2026-12-31. Weather data and map tiles are extra.

| Page | First visit | Ultra-Lite |
|---|---|---|
| Home | 235.3 KB | 210.7 KB |
| Shelters | 235.6 KB | 211.0 KB |
| Reports | 234.4 KB | 209.8 KB |
| I'm Safe | 234.4 KB | 209.8 KB |

Saving the whole app for offline use is 357.3 KB. The status card is 9.7 KB (3.7 KB compressed).

## Run it

Needs Node 20.9 or newer. There are no accounts, API keys or database.

```bash
npm install
npm run dev        # development; offline mode is not active here
npm run build      # finished site in out/
npm start          # serve out/ at http://localhost:4173
```

```bash
npm run check                      # lint, types, unit tests
npx playwright install chromium    # once
npm run e2e                        # browser tests, after npm run build
npm run bisaya                     # refresh the translation wording list
npm run centers                    # refresh the evacuation centers from OpenStreetMap; read the diff
```

### Android app

The same pages run inside [Tauri 2](https://tauri.app), a small Rust shell. It hands phone calls and outside links to Android, and the app's files are already on the phone, so even the first launch works offline.

You need Rust with its Android targets, JDK 17, and Google's command-line tools. Android Studio is not required.

```bash
rustup target add aarch64-linux-android armv7-linux-androideabi
sdkmanager platform-tools platforms/android-36 build-tools/36.0.0 ndk/28.2.13676358
# set JAVA_HOME, ANDROID_HOME and NDK_HOME, then:
npm run apk        # small APK for 32-bit and 64-bit phones; sign it before installing
```

Set `NEXT_PUBLIC_SITE_URL` to the public website before building to turn on status card links in the app.

**Hosting:** every push to `master` is checked, built and published to GitHub Pages by [`publish.yml`](.github/workflows/publish.yml), which also refreshes the storm signals. For any other static host, upload `out/` to the root of an HTTPS address, or set `NEXT_PUBLIC_BASE_PATH` (such as `/kabahay`) before building for a folder. HTTPS is required for offline use and location. Serve `sw.js` without long caching so updates arrive.

To check a published copy: `PUBLISHED_URL=https://kazutokei.github.io/kabahay/ npx playwright test published`

## Design

The look is called *Ang Bahay*, the house: a home on stilts with its light left on. Its sky changes with the forecast, and its blue roof matches the logo. Drawings load separately and never carry information that is not also in words. See the [design notes](docs/superpowers/specs/2026-12-31-ang-bahay-design.md).

## Built with

Next.js (static export), React, TypeScript, Tailwind CSS, IndexedDB, a hand-written service worker, and Leaflet only when the map is opened. Tauri 2 and Rust for Android. The status card uses no framework. Tested with Vitest, Playwright and axe.

Automated WCAG 2.2 AA checks pass on every tab in light, dark and Ultra-Lite. Automated checks cannot catch everything, and it has not been tested with screen reader users.

## Limits

- **Evacuation centers are only as complete as OpenStreetMap.** Many are mapped in Batangas, Pampanga and Marikina, and almost none around Cebu City. No official public list with locations was found.
- **Storm signals can be late.** They are copied from PAGASA's bulletin page about every 15 minutes, but GitHub can start a check late. If the page cannot be read or is older than 6 hours, KaBahay says so and links to PAGASA instead of guessing.
- **Rain colors are estimates** made from hourly Open-Meteo forecasts using PAGASA's hourly thresholds. They are not PAGASA warnings.
- **Reports are not shared with anyone.** Send real flood reports through [MapaKalamidad](https://mapakalamidad.ph/).
- **"I need help" does not alert rescuers.** It only prepares a message.
- **Status links are readable by anyone who has them.** Details sit after the `#`, so they are not sent to the web server.
- **On the web, the first visit needs a connection,** and a browser may clear saved data when storage is low.
- **Bisaya wording is open to corrections.** Every line has a number in the [wording list](docs/bisaya-review.md).
- **Open-Meteo's free service is for non-commercial use only.**

## Sources

- Wind signals: [what they mean](https://pagasa.dost.gov.ph/learning-tools/tropical-cyclone-wind-signal) and the [live bulletin](https://www.pagasa.dost.gov.ph/tropical-cyclone/severe-weather-bulletin), both PAGASA
- Flood depths: the MMDA flood gauge, as reported by [Rappler](https://www.rappler.com/nation/weather/36829-mmda-releases-standard-flood-measurements/) and [Philkotse](https://philkotse.com/market-news/mmda-flood-guide-11003). Not checked against an MMDA page.
- Weather: [Open-Meteo](https://open-meteo.com/). Maps and [evacuation centers](src/lib/centers-data.json): © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the ODbL.
- Flood reports: [MapaKalamidad](https://mapakalamidad.ph/). A report is shown under a barangay only within 2 km of its center.
- Fonts: [Archivo](public/fonts/OFL.txt) and [Atkinson Hyperlegible Next](public/fonts/OFL-atkinson.txt), made for low-vision readers, both under the SIL Open Font License.
- Drawings: made for KaBahay in code.

Coast Guard and NDRRMC hotlines are left out because their numbers could not be confirmed on an official page.

This project is unrelated to [Ronjae-Calvin1/SILONG](https://github.com/Ronjae-Calvin1/SILONG), a separate project for Batangas City. KaBahay was first called Silong.

Created in [T3 Code](https://t3.codes).
