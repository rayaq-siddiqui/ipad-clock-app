# Still as a native iPad app (unfinished)

An Objective-C version of the clock with no dependencies, for iOS 9. **It has never been built
in Xcode, installed, or run.** Its sources compile for the original iPad mini against the iOS
9.3 SDK. It has the earlier design, changes photos in order every 15 minutes, and has no black
night background. The [web app](../README.md) is the one in use.

It would keep the screen on by itself and need no web page, but Apple's signing expires.

## Try it from a Mac

You need the iPad, its cable, a Mac that can run **Xcode 13**, and an Apple ID. Newer
versions of Xcode cannot build for iOS 9. Xcode 13.4.1 needs at least macOS 12 and may not
open on much newer versions; check yours in Apple menu → About This Mac.

1. Download **Xcode 13.4.1** from https://developer.apple.com/download/all/ and open it once.
2. Get the project: **Code → Download ZIP** on GitHub, or run:

   ```sh
   git clone https://github.com/rayaq-siddiqui/ipad-clock-app.git
   ```

   Open `ios/Still.xcodeproj` in that Xcode.
3. In **Xcode → Preferences → Accounts**, add your Apple ID.
4. Click the blue **Still** project, choose the **Still** target → **Signing & Capabilities**,
   and pick your **Team**. If Xcode says the bundle identifier is taken, change
   `ca.rayaq.still` to something else.
5. Connect the iPad, unlock it, and tap **Trust**. Choose it at the top of the Xcode window.
6. Press **Run** (▶). If the iPad refuses to open Still, go to **Settings → General → Device
   Management** on the iPad, tap your Apple ID, and tap **Trust**. Run it again.
7. Unplug the iPad from the Mac and open **Still**. Tap **Settings → Choose photos**, allow
   access, tick your photos, and tap **Save**.

Keep the iPad on its charger. Auto-Lock can stay as it is: Still holds the screen on while
it is in front.

**How long it lasts:** with a free Apple ID the app stops opening after 7 days, and with the
paid Apple Developer Program after up to a year. Connect the iPad and press Run again to
renew it. Photos and settings stay as long as the app is not deleted first.

## Change it

After adding or removing a source file, run `ruby ios/generate_project.rb` (needs
`gem install xcodeproj`). `StillUITests` uses the app end to end in an iPad simulator that has
at least three photos; it has not been run.
