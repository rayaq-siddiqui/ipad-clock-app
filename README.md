# Still

A quiet clock for an old iPad. It fills the screen with the time, digital or analog, over
your own photos and 100 drawn landscapes.

![Digital clock over a landscape](docs/images/digital.png)

| Analog | Night | Settings |
| --- | --- | --- |
| ![Analog clock](docs/images/analog.png) | ![Black background at night](docs/images/night.png) | ![Settings](docs/images/settings.png) |

- **The background changes every 10 minutes**, in random order. Your photos and the drawn
  landscapes take turns, and each shows once before any repeats. With no photos added, the
  landscapes show on their own.
- **From 9 PM to 7 AM** the background is black.
- **The weather in Cambridge, Ontario** is in the bottom right corner. Tap it for the next 24
  hours and the week. It needs Wi-Fi; without it the corner goes empty and the clock carries on.
- **Your photos stay on the iPad.** There are no accounts, uploads, ads, or tracking, and the
  clock is designed to keep working without Wi-Fi.
- **It is small:** plain HTML, CSS, and JavaScript, under 70 KB.

It was made for one family's original iPad mini (A1432, iOS 9.3.5) and is deliberately
simple: there are no other settings.

![Weather page with the next hours and the week](docs/images/weather.png)

<details>
<summary>More pictures: upright, a drawn landscape, and all 100 of them</summary>

<img src="docs/images/portrait.png" alt="Digital clock on an upright iPad" width="384">
<img src="docs/images/drawn.png" alt="Digital clock over a drawn landscape" width="512">
<img src="docs/images/scenes.png" alt="All 100 drawn landscapes" width="912">

</details>

The pictures are Chromium renders at the iPad's resolution, with a fixed time and a made-up
photo and forecast. They are not photos of an iPad.

## Install it on the iPad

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

1. With Wi-Fi on, tap **Settings** in the bottom left corner and look under **Keep it on**.
2. Wait for **Saved on this iPad. Still opens without Wi-Fi.**
3. Test it: turn on **Airplane Mode**, press Home twice, swipe Still away, and open it
   again. If the clock appears, it no longer needs the web page to run.
4. Turn Airplane Mode off.

### 3. Choose the clock and photos

1. In **Settings**, choose **Digital** or **Analog**.
2. Tap **Add photos** and select up to 99 pictures from Photos. Keep Still open until it
   says how many were added.
   You can skip this: the drawn landscapes need no setup.
3. Tap **Done**.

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
| The address says "not found" | The page was removed. [Host your own copy](#host-your-own-copy). |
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

## Power and limits

The clock updates once a minute, with no seconds hand or constant motion, and stops while
hidden. The lit screen uses far more power than the app does, so lower the brightness; a
black background alone does not turn the backlight down.

The automated tests run in Chromium and check that the code uses only syntax iOS 9
understands. They cannot check old Safari itself. Offline reopening uses the application
cache, which current browsers have removed, so Still cannot save itself on a newer iPad.

## Host your own copy

Upload the contents of `public/` to any HTTPS site. The page's security policy, if it has
one, must allow `data:` and `blob:` images. Serve `offline.appcache` as `text/cache-manifest`,
and keep the address the same: the saved app, photos, and settings belong to it.

## Develop

There is no build step. You need Node 22 or newer, Python 3, and Chromium:

```sh
npm ci
npx playwright install chromium    # or set CHROMIUM_PATH to one you have
npm test
npm run serve                      # http://127.0.0.1:3000
```

After changing anything in `public/`, run `npm run offline`, or installed iPads will not
notice the update; a test fails if you forget. After a visual change, run
`npm run screenshots` and look at the results in `docs/images/`.

[`ios/`](ios/README.md) holds an unfinished native app with an earlier design. It has never
been built or installed; the web app above is the one in use.

Requirements and decisions are in [specs/plan.md](specs/plan.md), and guidance for coding
agents is in [AGENTS.md](AGENTS.md).
