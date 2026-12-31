# KaBahay redesign: Ang Bahay

Status: approved 2026-12-31. Changes how KaBahay looks and how its screens are arranged. It replaces the **Brand** and layout parts of [the first design](2026-12-31-kabahay-design.md). Every safety, honesty, offline and data rule there still applies.

Mockups: [open the page](../../design/ang-bahay.html), or see the pictures below. Where the mockups and this document differ, this document wins.

![Home in a storm, home on a clear day, report a flood](../../design/ang-bahay-1.png)
![Shelters, reports, tell my family](../../design/ang-bahay-2.png)

## Why

The user found the current app generic and too full of text. They want it simple, creative and effective, easy for a broad age range, and professional while keeping a creative touch.

## Goals

- **Understood at a glance.** Each tab opens with one short message and one picture.
- **Recognizably KaBahay.** The house under the logo's roof is the thing people remember.
- **Calm and credible.** It should look like a tool people trust in an emergency.
- **Fewer words up front.** Details are one tap or a short scroll away, never deleted.

## Not in this redesign

- Live PAGASA storm signals, a real report server, or new hotlines.
- Moving pictures. The scene is still, which saves battery.
- Tapping an hour to preview its weather.
- Building the Android app. That waits until this is done and the user says so.

## What would make it a failure

- It looks childish: smiley faces, speech bubbles, toy colors, chubby lettering.
- A pretty picture suggests something false, such as sunshine when the forecast is missing.
- Someone must understand the picture to understand the danger.
- It becomes slow on weak signal, or Ultra-Lite gets heavier.

## Approaches

| Approach | Trade-off |
|---|---|
| **Ang Bahay (picked)**: a home scene that follows the forecast | Most memorable and fits the name. Needs the most drawing, and the picture must match the data. |
| Karatula: painted street signs with giant words | Easiest to read and lightest. Loud, and long Bisaya phrases may not fit. |
| Komiks: comic pages with Lola as guide | Most personality. Busiest, and jokes can feel wrong in a disaster. |

The user picked Ang Bahay, asked for a more professional version, and approved the refined mockups.

## Decided by the user

- The refined Ang Bahay look in the mockups.
- The logo stays. It may be adjusted slightly to fit.
- Professional first, with a creative touch.

Everything below is a builder's call that follows from the mockups, unless it says otherwise.

## The look

- **Logo:** the original sharp roof and dot. Only the dot changes, to a warm yellow `#FFC24A`, like a light left on. It also has a one-color version. Update the app icons to match.
- **Color:** deep navy `#0C1B2E` and blues for scenes, white panels, Signal blue `#0B47C2` for buttons. Red, orange and yellow mean warnings and danger. The one exception is the small warm light in windows and the logo.
- **Lettering:** Archivo, slightly wide, for headings and numbers. Atkinson Hyperlegible Next for everything else, because it was made for people with low vision. Both are stored in the app and trimmed to the letters we use. Ultra-Lite uses the phone's own font.
- **Sizes:** body text at least 16px and small labels at least 14px. Tap targets at least 44px.
- **People:** adult proportions, no facial features, everyday clothes.
- **Dark mode:** panels and lists turn dark. Scenes keep their own colors.
- The Android app's top and bottom strips change from blue to deep navy to match.
- The wavy roof edge and the current boxed cards go away.

## Every screen

- **Header:** the logo and "KaBahay" on Home, with the barangay and city or town on its own line below; only the page name elsewhere, because a logo beside it reads as that page's icon. Then a settings button, and a red **911** button. The 911 button is in the same corner on every tab, on first launch and on the policy pages. It opens the phone's dialer.
- **Tabs:** Home, Shelters, Reports, I'm Safe. "Alerts" is renamed "Home". Web addresses stay the same.
- **Connection:** Home always shows the connection and the forecast's age in the panel. On any tab, one line appears under the header only when the signal is weak or gone, or reports are waiting to send.
- **Language** moves from the header into Settings and stays on the first-launch screen. Tapping the place name on Home opens Settings, where it can be changed.
- **Existing messages** stay: the one-time Bisaya offer sits below Home's panel, and "cannot save" warnings sit under the header.
- **Demo banner** stays at the very top of every tab during the simulator.
- **Sample and "stays on this device" labels** appear once per screen, always visible, instead of on every card. Sample reports keep a small "Sample" tag when they are mixed with the person's own.
- **Wide screens:** picture on the left, panel on the right. Lists use two columns. Tabs move to the top.

## Home

Top to bottom: header, one headline with one supporting line, the scene, then a white panel with three facts and the 12-hour rain chart. Below that, by scrolling: go-bag list, emergency numbers (911 and Red Cross 143), the PAGASA link, and the forecast credit.

**Three facts:** in the demo, Wind signal, Wind and Go-bag. In live mode, Rain, Wind and Go-bag. The go-bag fact shows packed out of 12 and jumps to the list.

**Headline.** Use the first row that matches. Existing advice sentences stay as the supporting line where one exists.

| Situation | Headline | Supporting line |
|---|---|---|
| Still loading | Checking the weather… | |
| No usable forecast | No forecast yet. | Existing "unknown" help. Never suggests it is safe. |
| Demo storm | Stay inside. | Keep away from windows. |
| Red rain estimate, next 3 hours | Get ready to leave. | Existing red advice |
| Orange | Heavy rain. | Existing orange advice |
| Yellow | Rain is building. | Existing yellow advice |
| Wind now 39 km/h or more | Strong wind. | Bring loose things inside. |
| Any of the next 12 hours reaches 7.5 mm, or wind reaches 39 km/h | Rough weather later. | Pack your go-bag now. |
| Fewer than 12 hours known | Good time to pack. | Only part of today's forecast is here. |
| None of these | Good day to pack. | No heavy rain or strong wind expected. |

39 km/h is where PAGASA's Signal #1 begins, but the app never names a signal from it.

**Old forecast (over 6 hours) or wrong phone clock:** a yellow notice sits between the headline and the scene, using the existing messages, and the scene fades. Warning headlines stay. Calm ones never do: both "to pack" headlines become "Forecast may be wrong." with "Check PAGASA or ask your barangay." and the cloudy scene.

**Second warning:** when wind and flood advice both apply, as in the demo, the one not used in the headline appears as a line at the top of the panel. Advice shown today is never dropped.

**Honesty labels:** live rain is always marked "Estimate, not a PAGASA warning" in the panel. A signal number appears only in the demo.

## The scene

One drawing with a few settings, not many separate pictures.

| Scene | When |
|---|---|
| Clear, day or night | Headline is "Good day to pack" |
| Cloudy, day or night | Loading, no forecast, a partial, old or wrong-clock calm forecast, yellow rain, strong wind alone, or rough weather later |
| Rain, day or night | Orange rain |
| Storm | Red rain or the demo |

- Night runs from 6 PM to 6 AM Philippine time. Windows are lit at night and in rain or storm.
- The palm bends when wind now is 39 km/h or more, in any scene.
- Water appears only with orange or red rain, always at the same low height. It means "heavy rain", never a flood depth.
- The red bag by the door is left out, because the go-bag is already in the panel.
- Screen readers skip the scene. Everything it says is also in text.

## Shelters

- **Top:** the nearest center that is not full, drawn large. People inside show how full it is. Its name, distance, families and status are in text, with "See details" and "Show map".
- **Below:** the other centers as compact rows with a small drawing, distance, fullness bar and status in words. Tapping a row opens its details in place, including amenities and address.
- Location, filters and the city choice stay, behind one "Filter" button. The map rules do not change.
- If every center is full or a filter matches none, no large center is shown. The page says so and keeps the list or a "Clear filters" button.
- Distances stay in straight-line kilometers. No walking times.
- Building drawings: covered court or gym, school, and hall for everything else.

## Reports

**List:** category tabs (All, Flood, Power, Water, Road), a city or town choice, then rows. A flood row shows the person and the water level. Other rows show an icon. Each has the existing "Still happening" and "Subsided" buttons with counts. "Report a problem" stays within reach above the tabs. The queue, "Try again", older reports and danger rules do not change.

**New report, in short steps:**

1. **What is it?** Four large choices.
2. **How deep is it?** Flood only. A person beside a red and white street gauge. The water rises to the chosen level.
3. **Where?** City or town, landmark, and a note. The note becomes optional for floods, since the depth already says it (a flood row without one simply leaves that line out), and stays required for the others. The privacy and "stays on this device" lines are here, with the MapaKalamidad link.

The mockup shows four depths. **The app keeps all seven official MMDA depths.** They are listed evenly beside the gauge, each with a line to its true height, so every one is easy to tap. Below: the depth, inches, and whether vehicles can pass. Waist and chest show the existing danger message with Call 911. "Back" never loses what was typed.

## I'm Safe

1. Three picture choices: Safe at home, At a center, I need help. **Nothing is chosen in advance**, so nobody sends the wrong status by accident.
2. "Tell my family" makes the message. The next screen shows it with Copy, and the card link where one exists.

- The first time, it asks for a name in place, then remembers it.
- Place is filled in from the chosen city or town and shown as one line that can be changed.
- Battery and note sit under "Add more".
- For "I need help", **Call 911** becomes the main button. "Make a message for family" sits below it, with the line that KaBahay does not alert rescuers.
- The separate status card page takes the new colors and stays under 20 KB.

## First launch and guide

- First launch: night scene, large logo, language, city or town (typed, or found on the phone), an optional barangay, then "Agree and start", with the policy links and the existing three safety facts still visible. 911 stays at the top.
- The guide keeps its seven steps and points at the new places. The connection step points at the line in Home's panel.

## Ultra-Lite

Same headlines, facts, order and buttons. No scenes, no building or person drawings, no downloaded fonts. The depth step becomes a plain list. The scene code is not loaded.

## Limits to hold

- First visit at most 60 KB larger than today for each tab, compressed. Today: 216 to 218 KB.
- Ultra-Lite at most 5 KB larger than today. Today: 206 to 209 KB.
- Everything works offline, including scenes and fonts.
- WCAG 2.2 AA in light, dark and Ultra-Lite. Text over a scene must pass against the lightest part behind it.
- At 360px wide with Bisaya or Taglish text, nothing is cut off or needs sideways scrolling.
- Nothing already saved on a phone is lost: settings, go-bag ticks, reports, votes and name.

## Languages

Every line is written in English, Taglish and Bisaya, and shown in the language chosen. The user approved the Bisaya wording on the whole; corrections go through the numbered list in docs/bisaya-review.md.

## Done when

- Every row in the headline table and every scene has a test, including missing, partial, old and wrong-clock forecasts.
- Tests prove the 911 button is on every tab and that Ultra-Lite never loads scenes.
- Existing offline, reports, check-in and accessibility tests pass, changed only where the layout changed on purpose.
- Sizes are measured again and the README has new screenshots and numbers.
- The user has looked at the real app on each tab and approved it.

## Left to the builder

Exact spacing, drawing details, file layout, how scenes are loaded, and the order of work.

## Addendum: every picture is a reading

The home scene set the rule, and the other screens now follow it: a drawing is allowed only when it shows something the app knows, and the words beside it always say the same thing.

- **Reports:** a street with a jeepney, a person and a flood post, drawn to scale. The water stands at the deepest recent report in the barangay. With no reports the street is dry, and the text says this does not prove the streets are dry. If the phone blocks saved data, no claim is made.
- **My Circle:** each person is a house. A lit window means news in the last 4 hours, a red roof means they need help. The headline names whoever needs help first, then whoever has been quiet.
- **Shelters:** kilometer posts along one road, nearest first. The bar and the word say if there is space; no family counts are shown. Centers over 30 km away wait behind one tap.
- **Report types:** four drawn scenes. **Go-bag:** a bag whose twelve things light up when packed. **Rain:** bars rise from the ground, one per hour, with a dashed line where low areas may flood. Almost no rain is one sentence instead.
- **Tabs:** the logo's lamp moves to the open tab, and the bar dips to hold it. Phones only; no motion in Ultra-Lite or with Reduce Motion.
- **Lists** are rows under a place name, not boxes. **Dark mode** is the night navy of the drawings.
- **Ultra-Lite** has none of the drawings and loses no information.

## Addendum: first launch and policies

The story is the brand line: lights far and near come home under one roof.

- **Opening (first launch only, 3.45 seconds):** in the rain, lights far (small) and near (large) fly together into one lamp. The roof lands over it and the rain stops. The name appears, "Malayo man o malapit, mag" lights up beside it so that the name finishes the line, and the light spreads until it shows the house. 911 fades in with the house. A tap or key skips the opening and brings 911 at once. None in Ultra-Lite or with Reduce Motion.
- **Setup, three steps:** a greeting in each language (Come in, Tuloy ka, Dayon), "Where is home?", then what to know before starting. The house lights up after the first answer and the neighbors after the second. Nothing is requested for the weather before agreeing.
- **Guide, five steps:** the three other tabs share one step.
- **Policies:** a short answer first, in the chosen language, then the full English text one question at a time. The meaning did not change, so nobody is asked to agree again.

## Addendum: real evacuation centers, no samples

- Centers come from OpenStreetMap and ship inside the app, so the list works offline. `npm run centers` refreshes it.
- The app cannot see if a center is open or how full it is. So there are no statuses, bars, features or filters, and the building is drawn with its lights on and no people. "Call your barangay first" always sits with the first center shown.
- "Near" is 5 km. Centers 5 to 30 km away wait behind one tap. With none within 5 km, the page says none is listed, and never presents a far one as the answer.
- The map always follows the chosen city or town, never the phone's location, because asking for map pictures would reveal it.
- Made-up reports exist only in the Storm Simulator. A real flood report without a depth says "Depth not given", and no street is drawn.
