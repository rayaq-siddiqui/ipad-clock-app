# Family iPad Clock — specification

Status: requirements and compatibility planning; no app implementation yet.

## Purpose

Turn an unused older iPad mini into a clock and rotating family photo frame.
It should stay visible, be readable from across a room, and minimize CPU, memory,
and battery use while the display is on. The owner wants a family utility with
simple installation and little maintenance, not a public App Store product.

## Confirmed requirements

1. A full-screen clock with a switch between digital and analog faces.
2. A selectable time zone; time updates automatically.
3. Select multiple images from the iPad photo library and rotate them slowly
   behind the clock.
4. Keep the screen awake during use, with the necessary setup documented.
5. Prioritize power efficiency and an older device's limited resources.
6. iPad first. iPhone support is not required for the first release.
7. Use jj and maintain useful project guidance and this specification.

## Device and delivery decision

The owner confirmed model **A1432**: the original Wi-Fi iPad mini, supporting up
to **iOS 9.3.5**, with a 1024 × 768 display. The installed software version is
still unconfirmed. This rules out the previously considered iOS 12 path.

Pending answers:

- Installed software version (model is confirmed).
- Whether a full-screen Home Screen web app is acceptable with Wi-Fi needed when
  reopening it and Auto-Lock manually set to Never.

Candidate approaches, not commitments:

| Option | Benefit | Constraint |
| --- | --- | --- |
| Web app on iOS 9 | Can offer a basic hosted clock and photo input | No service workers; do not promise reliable offline relaunch or durable photo storage without device evidence |
| Native UIKit app | Can control the idle timer while active; local photo storage | Requires a compatible Mac/toolchain and a sustainable signing/install path; a free personal signing profile typically expires after seven days |

The recommended low-maintenance route is an iOS 9-compatible Home Screen web app,
subject to the owner's acceptance of its reopening and storage limits. Plan for
network access on launch rather than relying on the browser's HTTP cache. Once
loaded, the clock and successfully imported photos should not need routine network
requests. Do not promise offline relaunch or use obsolete application cache as an
unverified workaround. Photo selection, persistence, hosting/TLS compatibility,
and time-zone formatting all require actual iOS 9 checks; modern Intl APIs cannot
be assumed available. Durable hosting is an unresolved delivery requirement.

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
  version. Use localized 12/24-hour formatting with an explicit preference.
- Default to the device's time zone; allow a named zone selection. Apply the same
  zone to the face and optional date label, including daylight-saving transitions.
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
- Rotate through the saved selection every five minutes by default. Offer a small
  set of intervals (one, five, fifteen, and thirty minutes).
- Use a brief crossfade, with no continuous zoom or pan. Respect Reduce Motion
  where supported. One photo is static; zero photos keeps the neutral background.
- Fit or fill the background, with a readable contrast layer behind the clock.
- Provide add/remove/clear controls and storage/import error messages. Removing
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
Night schedules, shuffle, and iPhone-specific layouts can follow demonstrated need.

## Build plan and progress

- [x] Inspect the empty repository and reference AGENTS.md.
- [x] Initialize jj alongside the existing Git checkout.
- [x] Record requirements, likely legacy-device constraints, and project guidance.
- [x] Confirm model: A1432, original Wi-Fi iPad mini (maximum iOS 9.3.5).
- [ ] Confirm installed OS and choose an installation path.
- [ ] Record the chosen architecture, supported OS, source layout, and build commands.
- [ ] Build the clock, time-zone settings, and persistence.
- [ ] Add photo selection, bounded local storage, and slideshow playback.
- [ ] Add lifecycle handling and the supported screen-awake behavior.
- [ ] Verify on the actual iPad and document family setup and recovery steps.

## Acceptance checks

1. Digital and analog faces agree for fixed instants in the device zone, UTC,
   America/Toronto around both DST transitions, and Asia/Kathmandu (+05:45).
2. The date, 12/24-hour selection, and time zone persist across relaunch. Returning
   after suspension or changing device time does not leave a drifting clock.
3. Zero, one, and several selected photos behave correctly. Rotation follows the
   chosen interval, and settings changes do not create duplicate timers.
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

Planning only. No build, native installation, Safari compatibility, photo picker,
offline persistence, or power measurements have been performed. The owner supplied
the device model A1432; installed OS and delivery answers remain pending.
