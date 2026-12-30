# Still — a clock for home

A quiet digital/analog clock with a slideshow of selected family photos. Built
for an original Wi-Fi iPad mini (A1432), provisionally targeting Safari on iOS
9.3.5. The app is implemented and tested in Chromium; the owner's installed iOS
version and actual-device compatibility still need verification.

![Digital clock rendered at the iPad's 1024 by 768 resolution](docs/images/digital.png)

| Analog clock | Settings and photo selection |
| --- | --- |
| ![Analog clock](docs/images/analog.png) | ![Settings](docs/images/settings.png) |

These are actual Chromium renders of the app, using a fixed demonstration time
and the default background before selecting photos. They are not iPad hardware
screenshots. Regenerate with `npm run screenshots` and inspect all three views
after visual changes.

## Use on the iPad

The contents of `public/` need a stable web address before installation. This repo
does not yet deploy a hosted app; pushing source does not create an install link.

Once hosted:

1. Open the app's address in Safari. Tap Share → **Add to Home Screen**.
2. Open **Still from its Home Screen icon**, then tap **Settings → Add photos
   from Photos**. Select JPEG or PNG images. Import into this installed view;
   Safari and Home Screen storage may behave differently on older iOS.
3. Choose Digital or Analog, 12/24-hour time, photo framing, and an interval.
   Photos change every 15 minutes by default, with an optional brief fade.
4. Set the iPad's **Settings → General → Auto-Lock → Never**. Use a low system
   brightness appropriate for the room. This changes the iPad's overall auto-lock
   setting; restore it in Settings when the clock is no longer in use.
5. Check **Settings → General → Date & Time** for the correct time and time zone.

The clock follows the iPad's time; there is no time service or separate time-zone
setting. Wi-Fi is assumed available when opening the app. Once loaded, the clock
and slideshow make no routine network requests. After restarting the iPad, open
Still again. The app cannot override manual locking or wake a locked screen.

## Photos and storage

- Choose up to 99 photos, subject to available storage and a 32 MiB app budget.
- Imports run one at a time. Each picture becomes a JPEG copy at most 1024 pixels
  on its longest edge, with orientation corrected. Originals are never changed.
- JPEG and PNG are supported. Inputs over 16 MB or 16 megapixels are rejected
  before decoding to protect the older iPad; choose a smaller copy instead.
- Only the current and incoming display images are used during rotation. The
  photo list uses filenames instead of decoding an album of thumbnails.
- **Manage selected photos** removes individual copies or clears the selection.
  To add new pictures from Photos, select them again in Still. Live album syncing
  is unavailable to this web app.
- Photos never leave the device. IndexedDB stores copies; localStorage stores
  preferences. Storage belongs to the web address and browser context. Changing
  the host, clearing Safari data, or storage eviction may require reimporting.
- If storage is blocked, the clock still works. Try normal browsing instead of
  Private Browsing. If an iCloud photo fails, download it in Photos and retry.

## Power and compatibility

The clock updates once per minute, with no seconds or sweeping hand. The slideshow
has one rotation timeout and only a brief optional transition. Clock/slideshow
timers stop while hidden. An import already in progress may finish its current
photo; the next photo waits until the app is visible again.

There are no runtime dependencies, fonts to download, accounts, uploads, ads,
analytics, service workers, or network polling. The always-lit LCD remains the
largest power cost. A dark overlay improves readability but does not reduce the
backlight setting. Battery life, temperature, and overnight stability need to be
measured on the actual iPad; desktop tests cannot establish them.

Old Safari is the intended target, not a verified result yet. ES5 parsing is checked
automatically, but photo picking, IndexedDB durability, Home Screen mode, VoiceOver,
and the hosting provider's TLS/certificate support require device checks. Offline
reopening is not guaranteed.

## Develop and verify

No build step is needed. Serve only `public/`, never the repository root:

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory public
```

Open `http://127.0.0.1:3000`. Tests require Node 22 or newer and Chromium:

```sh
npm ci
npx playwright install chromium    # if a usable Chromium is not installed
npm test
npm run screenshots               # renders docs/images/ for visual review
python3 tools/package.py           # creates artifacts/still-web.zip
```

Tests use `/usr/bin/chromium` if present, otherwise Playwright's installed browser.
Set `CHROMIUM_PATH` to choose another Chromium executable. Development dependencies
are never shipped to the iPad. Tests generate synthetic photos; no family images
belong in this repository.

Deploy the ZIP contents or `public/` to a static host at a stable URL. A normal
static host needs no backend or Node runtime. Verify that URL directly on the
iPad before importing many photos. Avoid caching HTML indefinitely during updates.

- [Implementation plan and verification checklist](specs/plan.md)
- [Contributor guidance and jj workflow](AGENTS.md)
