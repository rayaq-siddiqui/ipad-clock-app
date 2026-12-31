# AGENTS.md

Shared guidance for coding agents working on this family's iPad clock.

## What this is

A quiet, full-screen clock over a rotating selection of family photos, intended
to give an unused older iPad mini a useful permanent home. This is a personal
utility in a public repository, not a product: keep private details, session links, and family
photos out of files. Simple installation and little ongoing maintenance
matter more than adding features.

Read `specs/plan.md` before changing the implementation. It records requirements,
open decisions, acceptance checks, and progress. Keep it current and distinguish
requested behavior, proposed defaults, implemented behavior, and verified results.
`README.md` is the family-facing setup guide once an installation path is chosen.

The owner wants it insanely simple: a digital or analog clock over photos picked from the
iPad that change slowly, light enough to stay up all the time. Settings hold only those
choices. The owner asked for fixed behavior: black background from 9 PM to 7 AM, and by
day a new background every 10 minutes, shuffled photos taking turns with 100 drawn scenes. Do not add options, schedules, or modes without being asked.

## Compatibility comes first

- The confirmed target is A1432, the original Wi-Fi iPad mini, supporting up to
  iOS 9.3.5. The installed software version is still unconfirmed.
- Do not assume SwiftUI, current Safari, or current Xcode can target this device.
- Use iOS 9.3.5 as the provisional compatibility target; confirm the installed OS
  before claiming support on the owner's actual device.
- A browser preview on a modern computer does not prove old Safari compatibility.
- Keep the target device's capabilities explicit in `specs/plan.md`. Verify every
  framework/API and web syntax choice against that target.
- SwiftUI and service workers are unavailable on this device. A web implementation
  must support old Safari and cannot assume modern Intl/time-zone formatting APIs.

## Architecture and scope

The app in use is a static Home Screen web app (`public/`: HTML, CSS, and ES5 JavaScript, no
framework or build step). `ios/` is an unfinished native version, set aside by the owner. Confirmed scope is digital and analog clocks,
fewer than 100 manually selected photos, and continuous display.

```text
public/index.html, style.css   Clock display and settings, old-Safari-compatible CSS
public/js/core.js             Pure formatting and image sizing
public/js/clock.js            Clock rendering and minute-boundary scheduling
public/js/image.js            Input limits, EXIF normalization, bounded resizing
public/js/storage.js          IndexedDB photo copies and their list, with quotas
public/js/scenes.js           The 100 drawn backgrounds, generated as small SVGs
public/js/weather.js          Cambridge weather: the corner, its page, and when to ask again
public/js/photos.js           Sequential import, selection UI, slideshow, lifecycle
public/js/app.js              Settings, focus handling, and application lifecycle
ios/Still/                    The iPad app: Objective-C, iOS 9, no dependencies
ios/StillUITests/             End-to-end simulator test; needs a Mac
ios/generate_project.rb       Recreates Still.xcodeproj when files change
tests/                       Node logic checks and real Chromium integration tests
public/offline.appcache      Generated list of files the iPad keeps; `npm run offline`
tools/offline.py             Rewrites that list; run after any change in public/
tools/screenshots.cjs         Reproducible Chromium renders for README screenshots
docs/images/                 Committed screenshots used by README
specs/plan.md                 Requirements, decisions, progress, verification record
```

Run `npm ci` then `npm test` (Node 22+). Browser tests use `CHROMIUM_PATH`, system
Chromium at `/usr/bin/chromium`, or Playwright's installed Chromium. Install the
latter with `npx playwright install chromium` when necessary. Run the app with
`npm run serve`; no build step is required. Serve only `public/`.

Keep runtime JavaScript ES5, use callbacks for older IndexedDB/FileReader, and
avoid CSS variables, grid, backdrop filters, or modern-only layout assumptions.
Test code can use current Node/Playwright APIs. Keep the total shipped static
payload under 100 KiB, excluding user-selected photos (enforced by a test).

Keep device-time logic, photo import/storage, slideshow scheduling, settings,
and display lifecycle separate enough to verify independently. Prefer platform
facilities and no dependencies unless they solve a demonstrated requirement.
Do not add accounts, analytics, uploads, a backend, or public distribution without
a product need. Never commit family photos, signing keys, or credentials.

### Weather

The owner asked for the weather in Cambridge, Ontario only: the temperature and an icon in the
bottom right corner, and a page with today and the week behind them. It is the app's only network
request. `rayaq.ca/family-clock-app/weather.json` is served by `backend/family_clock.py` in the
`rayaq-website` repository from the forecast that site already keeps, so the clock never calls
Open-Meteo itself. Without an answer the corner stays empty; never show a temperature older than
two hours there. It asks every 30 minutes; the owner wants costs low and accepts data up to an hour old.
Keep the Open-Meteo credit and its link on the page: the licence requires both.

## Correctness and power

- Read wall-clock time on every scheduled refresh. Do not advance a stored clock
  by counting timer callbacks; suspension and clock changes would cause drift.
- Use the iPad's local Date methods and time zone. The owner explicitly removed
  the separate time-zone selector; do not add a time service or time-zone library.
- Hide seconds by default. Avoid frame loops, sweeping hands, and continuous
  photo motion. Pause work when the app is inactive and refresh on return.
- Downsample selected photos to a bounded display resolution, import sequentially,
  and keep decoded image memory bounded. Never decode an entire album at once.
- Never open one IndexedDB transaction over two stores: Safari 9 throws (WebKit bug 136937).
- Store imported images locally where supported. Treat storage failures, browser
  eviction, interrupted imports, and unavailable iCloud files as normal failures.
- Keep time readable over bright and dark images and support both orientations.
- An on-screen dark overlay is not a substitute for reducing display brightness.
- Do not claim always-on behavior across manual locking, app termination, restart,
  or OS suspension. Document the actual native or web setup requirements.

## Verification

Use meaningful tests for device time/DST, boundary scheduling, resume behavior,
slideshow selection, storage failure, and settings persistence as applicable.
Do not add tests merely to mirror static markup or implementation details.

Native builds require a supported Mac/Xcode toolchain. Web checks must include
the chosen old Safari feature/syntax baseline and actual-device testing. State
clearly when these are unavailable; do not call a preview a native build or an
energy measurement. Record commands, results, and pending device checks in
`specs/plan.md`. Never fabricate build, installation, memory, or battery results.

The owner explicitly requires visual rendering for completion and screenshots in
the README. After a visual change, run `npm run screenshots`, inspect the resulting
images, fix clipping/readability issues, and commit
updated images with the change. Also check portrait behavior through browser
tests. Screenshots use a fixed demonstration time and no family photos; label them
as browser renders, never as actual iPad captures.

## Version control

Use **jj** for version control. This repository has a colocated Git backend for
GitHub compatibility; use Git only for inspection or a documented jj limitation.

At the start of work:

```sh
jj status
jj log -n 8
jj git fetch --branch main
```

Preserve existing work. Inspect history and remote bookmarks before selecting a
base; `main` now exists on origin. New files
are tracked automatically. Review `jj diff` before committing. Keep changes
focused, with a descriptive message such as:

```text
docs: define the family clock requirements

Record the target device constraints and acceptance checks.
```

Use the owner's configured identity, not an invented identity. The owner explicitly
requests small commits and frequent pushes. Push each coherent, checked milestone
to `main` with jj; do not accumulate the whole implementation in one commit. This
project has no automatic deployment workflow; a source push does not publish the app.
It is served at `rayaq.ca/family-clock-app/` from a copy of `public/` in the separate
`rayaq-website` repository (`frontend/family-clock-app/`), whose `main` deploys on push. Include the actual contributing model in the commit trailer.
Never rewrite published history or discard unrelated changes. Inspect `jj status`
for conflicts after rebasing. A detached Git HEAD is normal with jj.

## Communication

Explain user-visible behavior and practical installation steps in plain language.
Ask for choices only when they affect compatibility, maintenance, or the family's
experience. Keep implementation detail out of the clock screen and settings.
