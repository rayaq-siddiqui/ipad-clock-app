# Still — a clock for home

A quiet digital/analog clock with a slideshow of selected family photos. Built
for an original Wi-Fi iPad mini (A1432), provisionally targeting Safari on iOS
9.3.5. The app is implemented and tested in Chromium; the owner's installed iOS
version and actual-device compatibility still need verification.

![Digital clock rendered at the iPad's 1024 by 768 resolution](docs/images/digital.png)

| Analog clock | Settings |
| --- | --- |
| ![Analog clock](docs/images/analog.png) | ![Settings](docs/images/settings.png) |

These are actual Chromium renders of the app, using a fixed demonstration time
and the default background before selecting photos. They are not iPad hardware
screenshots. Regenerate with `npm run screenshots` and inspect all three views
after visual changes.

## Install on the iPad

Still installs from a web page, then is designed to run from the iPad's own copy. There
is no App Store, computer, or account involved. Allow about ten minutes.

**Address: https://rayaq.ca/family-clock-app/**

### Before you start

- Charge the iPad and connect it to Wi-Fi.
- In **Settings → General → Date & Time**, check the time and time zone. A wrong date
  also stops secure web pages from opening.
- In **Settings → General → About**, note the **Version**. Still is built for iOS 9.3.5.
- In Safari, leave Private Browsing. It blocks saved photos and settings.

### 1. Add it to the Home Screen

1. Open **Safari** and go to the address above. The clock should appear.
   If Safari says it cannot verify the site, do [this step](#safari-cannot-verify-the-site) first.
2. Tap **Share** (the square with an arrow) → **Add to Home Screen** → **Add**.
3. Leave Safari and open **Still** from its new icon. Use the icon from now on: photos
   added in Safari may not appear there.

### 2. Save it on the iPad

1. With Wi-Fi on, tap **Settings** in the bottom corner and look under **Keep it on**.
2. Wait for **Saved on this iPad. Still opens without Wi-Fi.**
3. Test it: turn on **Airplane Mode**, press Home twice, swipe Still away, and open it
   again. If the clock appears, it no longer needs the web page to run.
4. Turn Airplane Mode off.

### 3. Choose the clock and photos

1. In **Settings**, choose **Digital** or **Analog**.
2. Tap **Add photos** and select up to 99 pictures from Photos. Keep Still open until it
   says how many were added.
3. Tap **Done**. A new photo fades in every 15 minutes.

### 4. Leave it on

1. In the iPad's **Settings → General**, set **Auto-Lock** to **Never**. This affects the
   whole iPad; change it back if the iPad stops being a clock.
2. Lower the brightness to suit the room, keep the iPad plugged in, and open Still.
3. Check now and then that the iPad is not hot and its screen is not lifting. Old
   batteries that are always charging can swell; if that happens, unplug it and stop
   using it.

After a restart, open Still again. It cannot start itself, wake a locked screen, or
override manual locking.

### If something goes wrong

| Problem | What to do |
| --- | --- |
| The address says "not found" | The page has not been published yet, or was removed. Try again later. |
| **Not saved on this iPad yet** | Turn Wi-Fi on, close Still, and open it again from its icon. |
| It does not open without Wi-Fi | Repeat step 2. If it still fails, Still works but needs Wi-Fi when it opens. |
| A photo is skipped | Use a JPEG or PNG under 16 MB and 16 megapixels. Download iCloud photos in Photos first. |
| Photos have disappeared | iOS cleared them to free space. Make room, then add them again. |
| The time is wrong | Fix it in **Settings → General → Date & Time**. Still follows the iPad. |

#### Safari cannot verify the site

iOS 9 is older than the certificate authority many sites use now, Let's Encrypt's ISRG
Root X1. Whether rayaq.ca is affected has not been checked on the iPad. If it is:

1. In the iPad's Safari, open `http://x1.i.lencr.org/`. It offers a profile to install.
2. Tap **More Details** and compare the SHA-256 fingerprint, if shown, with the one for
   ISRG Root X1 at https://letsencrypt.org/certificates/ on another device.
3. If it matches, tap **Install**, then open the clock's address again.

This makes the iPad trust that authority for every site, as newer devices already do.

### Updating or removing it

- **Update:** open Still with Wi-Fi on. It downloads any new version in the background and
  shows it the next time it opens. Photos and settings stay.
- **Remove:** hold the icon until it shakes, then tap the ×. This deletes Still's photo
  copies and settings, never the originals in Photos.
- **Keep the page online.** If the address answers "not found" while the iPad is on Wi-Fi,
  iOS deletes the saved app. A site that is merely unreachable does no harm.

## Photos and storage

- Choose up to 99 photos, subject to available storage and a 32 MiB app budget.
  In a test with six real photos repeated, 99 copies took about 12 MB.
- Imports run one at a time. Each picture becomes a JPEG copy at most 1024 pixels
  on its longest edge, with orientation corrected. Originals are never changed.
- JPEG and PNG are supported. Inputs over 16 MB or 16 megapixels are rejected
  before decoding to protect the older iPad; choose a smaller copy instead.
- Only the current and incoming display images are used during rotation.
- To change the selection, tap **Remove all photos** and choose again, or add more.
  Live album syncing is unavailable to this web app.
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
the site's certificate, and reopening offline require device checks. Offline reopening
uses the old application cache, which current browsers have removed, so the tests can
check its file list and the status messages but not the cache itself.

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

After changing anything in `public/`, run `npm run offline`. It rewrites
`offline.appcache`, the only file the iPad checks for updates; a test fails if it is stale.

To release, copy `public/` over `frontend/family-clock-app/` in `rayaq-website` and push
its `main`. Keep the address the same: photos and settings belong to it. The page's
security policy must allow `data:` and `blob:` images, which photo import uses.

- [Implementation plan and verification checklist](specs/plan.md)
- [Contributor guidance and jj workflow](AGENTS.md)
