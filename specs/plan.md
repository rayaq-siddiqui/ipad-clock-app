# Family iPad Clock — implementation plan and specification

Status: first implementation complete with offline support; browser checks passing, actual-device
verification pending. Install address: `https://rayaq.ca/family-clock-app/`.

## Purpose

Turn an unused older iPad mini into a clock and rotating family photo frame.
It should stay visible, be readable from across a room, and minimize CPU, memory,
and battery use while the display is on. The owner wants a family utility with
simple installation and little maintenance, not a public App Store product.

## Confirmed requirements

1. A full-screen clock with a switch between digital and analog faces.
2. Time updates automatically from the iPad's clock and time zone. The owner
   explicitly chose to change time zones in iPad Settings instead of this app.
3. Select multiple images from the iPad photo library and rotate them slowly
   behind the clock.
4. Keep the screen awake during use, with the necessary setup documented.
5. Prioritize power efficiency and an older device's limited resources.
6. iPad first. iPhone support is not required for the first release.
7. Use jj and maintain useful project guidance and this specification.
8. Render and visually inspect the app before considering it complete; include
   screenshots in the README and keep them current after visual changes.
9. Run entirely from the iPad after installation, with no server to keep for it
   (owner, 2026-12-30). Install from `rayaq.ca/family-clock-app`, the owner's own site.

10. Keep it insanely simple and very light (owner, 2026-12-30): choose digital or analog,
    pick photos, rotate them slowly, stay up all the time. Settings offer nothing else.

11. Make it an actual iPad app, installed from the owner's Mac by cable, not the App Store
    (owner, 2026-12-30). This replaces the web app as the goal; the web app stays live.
    The owner then chose to install the web app on the iPad first (2026-12-30).
12. Modern redesign with a much larger time; shuffled photos every 10 minutes; black
    background without photos from 9 PM to 7 AM (owner, 2026-12-30). Implemented in the web
    app only; `ios/` still has the earlier design and 15-minute order.

## Device and delivery decision

**Native app (current goal).** Objective-C and UIKit with a 9.0 deployment target, built by
Xcode 13, the last version that supports iOS 9. React Native was considered at the owner's
request: versions that support iOS 9 are years out of date and run a JavaScript engine all
day in 512 MB of memory. TestFlight does not support this iPad. Signing lasts 7 days with a
free Apple ID and up to a year with a paid one. Still open: the Mac's macOS version, since
Xcode 13 does not run on every newer one.

**Installing without a developer account (researched, not tried).** Today's tools do not
reach iOS 9: SideStore is listed as iOS 15+, TrollStore as iOS 14.0 to 17.0. A free Apple ID
through Sideloadly should work but needs renewing every 7 days. EverPwnage describes itself
as an untethered jailbreak for iOS 7.0 to 9.3.6 and lists the iPad mini 1; with AppSync
Unified, an app can be installed without that weekly signing. Jailbreaking is the owner's
decision and has not been agreed.
 The rest of this section describes the web app.


The owner confirmed model **A1432**: the original Wi-Fi iPad mini, supporting up
to **iOS 9.3.5**, with a 1024 × 768 display. The installed software version is
still unconfirmed. This rules out the previously considered iOS 12 path.

The owner accepted a Home Screen web app with Wi-Fi available at home and asked
to prioritize minimal resource use and device longevity. The installed software
version remains unconfirmed; use iOS 9.3.5 as the provisional test target.

The scope review is complete: keep both digital and analog, select photos through
the app's settings using the system picker, rotate fewer than 100 selected photos,
and leave the screen on overnight. Use a maximum of 99 imported copies. The owner
will supply the installed iOS version when available; this does not block building
against the provisional target. Automatic album syncing is not required.

Delivery alternatives considered:

| Option | Benefit | Constraint |
| --- | --- | --- |
| Web app on iOS 9 | Can offer a basic hosted clock and photo input | No service workers; do not promise reliable offline relaunch or durable photo storage without device evidence |
| Native UIKit app | Can control the idle timer while active; local photo storage | Requires a compatible Mac/toolchain and a sustainable signing/install path; a free personal signing profile typically expires after seven days |

The chosen route is an iOS 9-compatible Home Screen web app. The owner later asked
for it to run fully from the iPad, so `offline.appcache` uses the old application
cache, the only offline mechanism Safari on iOS 9 has. It is obsolete in current
browsers, but this device will never receive one. Settings report whether the copy
is saved. Do not promise offline relaunch until it is checked on the device. Photo
selection, persistence, and the site's certificate also require actual iOS 9 checks:
Let's Encrypt's ISRG Root X1 is not trusted by iOS 9 unless installed by hand. The page must stay online: a "not found" answer for the manifest
makes iOS delete the saved app.

Use local JavaScript Date methods; no remote time API, bundled time-zone database,
or Intl dependency is needed.

Use static HTML, CSS, and ES5 JavaScript, without a framework, build step, external
fonts, analytics, or routine network requests. Safari's file input opens the
system photo picker. The app can store resized copies of selected pictures, but
cannot observe a Photos album or automatically import new photos.

Implementation limits: up to 99 copies within a 32 MiB budget, stored as
JPEG bytes in an ArrayBuffer (iOS 9 cannot store a Blob; check this on the device);
1024-pixel maximum output edge at JPEG quality 0.78. Accept JPEG/PNG inputs up to
16 MB and 16 megapixels, rejecting larger dimensions before decode. Imports run
sequentially. On this old browser, canvas resizing is a brief main-thread operation;
there is no assumption of OffscreenCanvas or worker-based image decoding. The
runtime plus icon totals 40,722 bytes uncompressed at this milestone (under the
100 KiB automated budget). The static ZIP is about 21 KB; tests and documentation
are excluded.

SwiftUI is not suitable for this device. Paid development membership
also does not make development/ad hoc signing permanent. TestFlight builds expire
and are not an unattended long-term installation strategy. Resolve these tradeoffs
before promising a native installation with no upkeep.

For a web version, changing Auto-Lock affects the whole iPad; explain how to restore
it. Old Safari has no usable modern screen wake lock guarantee. For a native
version, disable the idle timer only while the clock is active and restore normal
behavior on exit. Neither route overrides manual locking, OS shutdown, or reboot.

## Proposed first-version behavior

These defaults may be adjusted after the compatibility decision.

### Clock

- Start with a large digital clock. Offer an analog face with hour/minute hands.
- Hide seconds by default; avoid a second hand or blinking colon in the first
  version. Show 12-hour time and a spelled-out English date.
- Follow the device's time zone for both clock and date. Time-zone changes belong
  in Settings → General → Date & Time; there is no app-specific zone selector.
- Read the device's current wall time, not a running counter. Automatic accuracy
  relies on the device's Date & Time settings; do not add a time server or polling.
- Refresh near minute boundaries and immediately on return to the foreground,
  a settings change, or a relevant system time change where supported.
- Keep controls unobtrusive but discoverable and accessible. Tap to show settings;
  settings must remain usable with VoiceOver and large text.

### Photos

- Start with a neutral background when no photos are selected.
- Import only images the person selects; do not request the entire library if a
  compatible selection-only picker is available. No uploads or analytics.
- During the day, show the saved photos in shuffled order, a new one every ten minutes,
  with no interval setting. Each appears once before any repeats.
- Use a brief crossfade, with no continuous zoom or pan. Respect Reduce Motion
  where supported. One photo is static; zero photos keeps the neutral background.
- Fill the background, with a readable contrast layer behind the clock.
- Provide controls to add photos and remove them all, and storage/import error messages. Removing
  an imported copy must never delete an original from the photo library.
- Decode and downsample sequentially to a bounded resolution chosen for the actual
  screen and memory budget. Keep at most the current and next full display images
  resident during normal playback; release temporary import buffers promptly.
- Handle cancelled selection, large images, unsupported files, failed iCloud
  downloads, low storage, and partially completed imports without losing the
  existing selection or stopping the clock.
- Preserve settings and imported copies across relaunch where the chosen platform
  permits it. Explain browser storage limits and eviction honestly. Offline use
  is a goal pending OS/storage verification, not yet a guaranteed requirement.

### Display and lifecycle

- Support landscape and portrait without clipped controls or clock text.
- Avoid unnecessary timers and background work. Stop slideshow scheduling while
  hidden/inactive; display the correct current time immediately when visible again.
- Keep photo decoding off the UI thread where the target supports a suitable API.
- Reuse the clock formatter and avoid decoding photos on every clock refresh.
- Recommend a modest system brightness for the intended room. An always-lit LCD
  consumes substantial power even when application work is minimal.
- Document always-on setup, restart/relaunch steps, and the limits of the chosen
  installation. Do not promise an app can launch itself after the iPad restarts.

## Out of scope

Accounts, photo uploads, remote albums, weather, alarms, music, widgets, multiple
simultaneous time zones, subscriptions, a backend, and public-store distribution.
Night schedules, 24-hour time, photo framing, intervals, shuffle, and iPhone-specific layouts can follow demonstrated need.

## Build plan and progress

- [x] Inspect the empty repository and reference AGENTS.md.
- [x] Initialize jj alongside the existing Git checkout.
- [x] Record requirements, likely legacy-device constraints, and project guidance.
- [x] Confirm model: A1432, original Wi-Fi iPad mini (maximum iOS 9.3.5).
- [x] Choose a Home Screen web app (now with an offline copy; see requirement 9).
- [x] Simplify timekeeping to the iPad's clock and time zone.
- [x] Complete the owner's requested scope review (both faces, slideshow, <100,
  always on).
- [ ] Confirm installed OS when the owner has access to the device.
- [x] Record the chosen architecture, supported OS, source layout, and build commands.
- [x] Build the device-time clock and persistence for the agreed settings.
- [x] Add photo selection, bounded local storage, and slideshow playback.
- [x] Add lifecycle handling and instructions for the supported screen-awake setup.
- [ ] Verify on the actual iPad.
- [x] Document family setup and recovery steps in README.
- [x] Add the offline manifest and a saved-on-this-iPad status in settings.
- [x] Reduce settings to clock face and photos; spell out the date, store photos as bytes,
  and remove branding from the screen.
- [x] Outline installation and troubleshooting in README.
- [x] Copy the current `public/` to `rayaq-website` (deploy pending).
- [ ] Confirm on the iPad: certificate accepted, "Saved on this iPad", reopens in Airplane Mode.
- [x] Capture and inspect the reproducible README screenshots.

- [x] Write the iPad app, its project, and an end-to-end test.
- [ ] Build it with Xcode 13 and run the test in a simulator (needs the owner's Mac).
- [ ] Install it on the iPad and check photos, rotation, screen staying on, and relaunch.

## Acceptance checks

1. Every included clock face agrees with the iPad's local time and date, including
   after a device time-zone change and across daylight-saving transitions.
2. Agreed display settings persist across relaunch. Returning after suspension or
   changing device time does not leave a drifting clock.
3. Zero, one, and several selected photos behave correctly. Rotation is every 10
   minutes, and settings changes do not create duplicate timers.
4. Import cancellation/failure preserves existing photos. Large photo sets do not
   make memory grow with every slideshow cycle. Clearing removes app copies only.
5. A restart/relaunch retains selected images where supported; an offline relaunch
   is explicitly tested if offline support is advertised. Lost browser storage
   produces a working clock with a clear way to reselect photos.
6. Foreground use exceeds the normal auto-lock timeout without the display turning
   off under the documented setup. Exiting a native app restores idle behavior.
7. Both orientations, bright/dark photos, VoiceOver, and large text keep time readable
   and settings reachable on the target device.
8. Run a sustained on-device session (at least two hours) and record device/OS,
   brightness, power source, photo count, interval, responsiveness, and any memory
   or thermal issues. Measure energy with available native/browser tooling; do not
   infer energy efficiency from a modern desktop preview.

## Verification record

2026-12-30: all seven iPad app sources compile for armv7 / iOS 9.0 with clang 18 on Linux
against the iOS 9.3 SDK, with no warnings from the app's own code. The app has not been
linked, packaged, installed, or run, and the end-to-end test has not been compiled. GitHub does not run jobs for this private repository at present: it reports a
failed payment or spending limit. The results below are for the web app.

Twenty-two automated tests pass in Node and Chromium after the 2026-12-30 redesign.
The redesign has not been tried on an iPad. Browser tests cover actual
image resizing and storage, rotation without network requests, persistence,
removal, failed imports, unavailable storage, DST, pause/resume, both iPad
orientations, and keyboard focus. The hidden-page check advances a simulated
clock two hours; this is not a two-hour physical-device test or an energy measure.
All shipped JavaScript parses as ES5. Digital, analog, and settings screenshots
were visually reviewed at 1024 × 768 and committed under `docs/images/`, linked
from README. `npm run screenshots` reproduces all three views. The public-only
ZIP passed an archive integrity check. Chromium has no application cache, so tests
cover the manifest's file list and the status messages only. Actual iOS 9 compatibility, Auto-Lock,
Home Screen storage, and energy measurements remain unverified.
