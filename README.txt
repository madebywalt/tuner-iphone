INSONIFIED TUNER (iPhone app)
A free tuner + metronome from Insonified, published by Swamp Kitten.

This is a native iPhone app (Capacitor) around the web app. The tuner itself lives in
../tuner-app/public (also live at https://tuner.insonified.com). Always edit it there, never in www/ here.

FOLDERS
  www/                    Copy of the web app that ships inside the app (made by npm run sync)
  ios/App/Tuner.xcodeproj The Xcode project (Swift Package Manager, no CocoaPods), scheme Tuner
  ios/App/App.xcodeproj   Symlink to Tuner.xcodeproj: Capacitor 7's CLI hard-codes App.xcodeproj
                          for cap sync. Keep it; open Tuner.xcodeproj in Xcode.
  scripts/copy-web.mjs    Copies ../tuner-app/public into www/ (skips web-only files)
  capacitor.config.json   App name, bundle ID, background color

APP
  Bundle ID com.swampkitten.insonifiedtuner, team DR5B6UZ6HC (Swamp Kitten), iPhone only, portrait.
  Native bits (ios/App/App/AppDelegate.swift): audio plays from the main speaker and with the
  silent switch on, the screen stays awake, haptic tap when a string is in tune.

UPDATE WORKFLOW
  After changing ../tuner-app: npm run sync, then press Run (▶) in Xcode.

FIRST TIME
  1. cd ~/code/tuner-iphone && npm install && npm run sync
  2. npm run open   (opens Tuner.xcodeproj in Xcode; wait for "Fetching packages" to finish)
  3. Pick your iPhone at the top of Xcode and press Run.
