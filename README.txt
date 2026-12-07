TUNER, MADE BY WALT (iPhone app)
A free guitar tuner + metronome. Made by Walt at Swamp Kitten in Pittsburgh.

This is a native iPhone app (Capacitor) around the web app. The tuner itself lives in
../tuner-app/public (https://github.com/madebywalt/tuner-app, live at https://tuner.madebywalt.com). Always edit it there, never in www/ here.

FOLDERS
  www/                    Copy of the web app that ships inside the app (made by npm run sync)
  ios/App/Tuner.xcodeproj The Xcode project (Swift Package Manager, no CocoaPods), scheme Tuner
  ios/App/App.xcodeproj   Symlink to Tuner.xcodeproj: Capacitor 7's CLI hard-codes App.xcodeproj
                          for cap sync. Keep it; open Tuner.xcodeproj in Xcode.
  scripts/copy-web.mjs    Copies ../tuner-app/public into www/ (skips web-only files)
  capacitor.config.json   App name, bundle ID, background color

APP
  Bundle ID com.swampkitten.insonifiedtuner (kept from the first release), team DR5B6UZ6HC (Swamp Kitten),
  iPhone only, portrait. To build your own copy, change the bundle ID and team to yours.
  Native bits (ios/App/App/AppDelegate.swift): audio plays from the main speaker and with the
  silent switch on, the screen stays awake, haptic tap when a string is in tune.

UPDATE WORKFLOW
  After changing ../tuner-app: npm run sync, then press Run (▶) in Xcode.

FIRST TIME
  1. Clone tuner-app next to this folder, then: npm install && npm run sync
  2. npm run open   (opens Tuner.xcodeproj in Xcode; wait for "Fetching packages" to finish)
  3. Pick your iPhone at the top of Xcode and press Run.

Questions: hello@madebywalt.com
License: GNU AGPL-3.0 (see LICENSE).
