<p align="center">
  <img src="assets/icon.svg" alt="KaBahay logo" width="110" />
</p>

<h1 align="center">KaBahay</h1>

<h3 align="center">Malayo man o malapit, magkaBahay.</h3>
<p align="center"><em>Far or near, one home.</em></p>

<p align="center">
  <a href="https://kazutokei.github.io/kabahay/"><strong>Live App → kazutokei.github.io/kabahay</strong></a>
</p>

KaBahay is a typhoon help app for Philippine families. Check the storm, find an evacuation center, and tell your people you are safe. It saves itself to your phone on the first visit, so it still opens when the signal is gone. Use it in English, Taglish or Bisaya.

<p align="center">
  <img src="docs/screenshots/home.png" alt="Home during a demo storm, telling you to stay inside" width="31%" />
  <img src="docs/screenshots/shelters.png" alt="Shelters, showing the nearest evacuation center first" width="31%" />
  <img src="docs/screenshots/safe.png" alt="I'm Safe, with pictures for safe at home, somewhere else and at an evacuation center" width="31%" />
</p>

<p align="center"><sub>Home, Shelters and I'm Safe. The screenshots use Barangay Tumana in Marikina and a made-up storm as the example.</sub></p>

> **KaBahay is not an emergency service.** In danger, call **911**. For official warnings, follow [PAGASA](https://www.pagasa.dost.gov.ph/) and your barangay.

## Your city or town

Pick any city or town in the Philippines, or tap **Use my location** and confirm the match. Your phone finds the nearest one by itself, even with no signal, and this search never sends your exact location anywhere. You can also type your barangay, so your messages say where you are.

## Home

One short message tells you what to do now. Below it are the wind signal, the rain for the next 12 hours, a go-bag checklist and emergency numbers. The sky over the house changes with the forecast, and the red 911 button stays in the same corner of every screen.

Want to see it in a typhoon? Turn on the **Storm Simulator** in Settings. It is always marked as a demo.

## Shelters

See the nearest listed evacuation center first, then the rest by distance, with a map if you want one. KaBahay can't tell if a center is open or full, so call your barangay before you go.

## Reports

Note a flood, power, water or road problem in a few taps. For floods, pick the depth on a person drawn to scale. Your reports stay on your phone. Recent public flood reports come from [MapaKalamidad](https://mapakalamidad.ph/).

<p align="center">
  <img src="docs/screenshots/reports.png" alt="Reports, with recent problems near you" width="31%" />
  <img src="docs/screenshots/report-flood.png" alt="Choosing a flood depth on a drawn person, in dark mode" width="31%" />
  <img src="docs/screenshots/ultra-lite.png" alt="Ultra-Lite, a plain version without drawings" width="31%" />
</p>

<p align="center"><sub>Reports, choosing a flood depth in dark mode, and Ultra-Lite.</sub></p>

## I'm Safe, texts and My Circle

- **I'm Safe:** Tap the picture that fits, then **Share how I am**. You get a message ready to send, with a link to a small status card that opens without the app.
- **Text my people:** Save up to 10 mobile numbers in their own tab. When you share how you are, each person gets a **Text** button that opens your messaging app with the message ready. Texts can get through when data does not. The list stays on your phone.
- **My Circle:** Invite people you trust by link or QR code, then see how they are and where they last shared from. Updates are locked on your phone before they are sent, so the server can't read them. They stop showing within 72 hours, then are erased.

## Made for bad signal

- **Works offline:** After the first visit, every tab opens with no connection.
- **Ultra-Lite:** Turns off the map, drawings and brand fonts to save data and battery.
- **Small:** The first visit is about 300 KB, and the whole app saved for offline use is about 460 KB. Weather and map tiles are extra.

## Privacy

There are no accounts. Your checklist, reports and settings stay on your phone, and **Settings → Delete my data** erases them. A status link can be read by anyone who has it, so send it only to people you trust. Read the [Privacy Policy](https://kazutokei.github.io/kabahay/privacy/) and [Terms](https://kazutokei.github.io/kabahay/terms/).

## Good to know

- **Weather and distances start from the center of your city or town,** not your street. In a large city, your side of it may differ. On Shelters, you can measure from where you are instead.
- **The evacuation center list is incomplete.** It comes from OpenStreetMap volunteers, and some areas have very few entries.
- **Storm signals can be late.** They are copied from PAGASA's bulletin page. If KaBahay can't read the page, or its copy is more than 6 hours old, it says so instead of guessing.
- **Rain levels are estimates** from a forecast, not PAGASA warnings.
- **"I need help" does not alert rescuers.** It only prepares a message or updates your circle.

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **App** (`src/`) | Next.js static export, React 19, TypeScript, Tailwind CSS 4, IndexedDB, Leaflet |
| **Offline** (`scripts/`) | Hand-written service worker |
| **My Circle server** (`worker/`) | Cloudflare Workers, D1 |
| **Android** (`src-tauri/`) | Tauri 2, Rust |
| **Tests** (`tests/`) | Vitest, Playwright, axe |
| **Hosting** | GitHub Pages, published by GitHub Actions |

## Local Development

You need **Node.js** 20.9 or newer. No API keys are needed.

```bash
git clone https://github.com/kazutokei/kabahay.git
cd kabahay
npm install
npm run dev
```

Offline mode works only in the finished build:

```bash
npm run build    # finished site in out/
npm start        # http://localhost:4173
```

### Useful scripts

- `npm run check`: code style, types and unit tests
- `npm run e2e`: browser tests. Run `npx playwright install chromium` once and `npm run build` first
- `npm run sizes`: measure the finished build
- `npm run centers`: refresh the evacuation centers from OpenStreetMap
- `npm run towns`: rebuild the list of cities and towns
- `npm run bisaya`: refresh the [translation list](docs/bisaya-review.md). Corrections are welcome

### Settings for a build

| Variable | What it does |
| :--- | :--- |
| `NEXT_PUBLIC_BASE_PATH` | Folder the site is served from, such as `/kabahay` |
| `NEXT_PUBLIC_SITE_URL` | Public address used for status card links in the Android app |
| `NEXT_PUBLIC_CIRCLE_API` | Your own My Circle server. See the [server guide](worker/README.md) |

### Android

You need Rust, JDK 17 and Google's command-line tools. Set `JAVA_HOME`, `ANDROID_HOME` and `NDK_HOME`, then:

```bash
rustup target add aarch64-linux-android armv7-linux-androideabi
sdkmanager platform-tools platforms/android-36 build-tools/36.0.0 ndk/28.2.13676358
npm run apk      # sign the APK before installing it
```

## Deployment

Every push to `master` is checked, built and published by [`publish.yml`](.github/workflows/publish.yml). The Cloudflare worker starts the same workflow every 15 minutes to refresh the storm signals.

To use another static host, upload `out/` to an HTTPS address and serve `sw.js` without long caching.

## Sources

- **Storm signals:** [PAGASA](https://www.pagasa.dost.gov.ph/tropical-cyclone/severe-weather-bulletin)
- **Weather:** [Open-Meteo](https://open-meteo.com/), free for non-commercial use
- **Cities and towns:** names from the [Philippine Standard Geographic Code](https://psa.gov.ph/classification/psgc), positions from [Wikidata](https://www.wikidata.org/)
- **Maps and evacuation centers:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the ODbL
- **Public flood reports:** [MapaKalamidad](https://mapakalamidad.ph/)
- **Flood depths:** the MMDA flood gauge, as reported by [Rappler](https://www.rappler.com/nation/weather/36829-mmda-releases-standard-flood-measurements/) and [Philkotse](https://philkotse.com/market-news/mmda-flood-guide-11003)
- **Fonts:** [Archivo](public/fonts/OFL.txt) and [Atkinson Hyperlegible Next](public/fonts/OFL-atkinson.txt), under the SIL Open Font License
- **Drawings:** made for KaBahay. See the [design notes](docs/superpowers/specs/2026-12-31-ang-bahay-design.md)
