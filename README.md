# Rondo App

The sourcecode for the Rondo app, created with Ionic and Vue.

## Workspace setup

Requirements: 

 * Node.JS (24+) with NPM
 * iOS SDK
 * Android SDK
 * Songdata Files (not available on github)

Change to app source folder:
```bash
cd app
```

Install Ionic globally:
```bash
npm install -g @ionic/cli
```

Install JavaScript Libraries:
```bash
npm install
```

Now you can run the app in your browser:
```bash
ionic serve
```

For iOS we need to install cocoapods and its dependencies:
```bash
ionic cap sync
```

For Android we need to install Android Studio and the Java JDK.


## Useful commands

Run in iOS Simulator:

    ionic capacitor run ios

XCode must be installed and started once for this to work.

## Testing in-app purchases

Both platforms use the official test environment of the store. The app contains no test code, and nobody is charged.

### iOS: StoreKit Testing in Xcode

Open the project with `ionic capacitor open ios`, choose a scheme and press Run:

 - **App StoreKit Test**: simulated purchases from `app/ios/App/App/Rondo.storekit`, no Apple account needed
 - **App**: the real store, or the sandbox with a sandbox account

The simulated store is only active when the app is started from Xcode, not with `ionic capacitor run ios`.

To test the purchase again, delete it in Xcode (Debug > StoreKit > Manage Transactions) and delete the app from the simulator, because the app remembers the purchase.
To simulate errors, open `Rondo.storekit` in Xcode and use the options there and in the Editor menu.

[Apple documentation](https://developer.apple.com/documentation/xcode/setting-up-storekit-testing-in-xcode)

### Android: license testers

 1. Add the Google account of the tester as a license tester in the [Play Console](https://support.google.com/googleplay/android-developer/answer/6062777).
 2. Sign in with this account in the Play Store on a device, or on an emulator with Play Store.
 3. Start the app with `ionic capacitor run android`. Debug builds work and don't have to be uploaded.

License testers get test payment methods in the normal Google Play dialog, for example "Test instrument, always approves" and "Test instrument, always declines". All other accounts pay normally.

To test the purchase again, refund and revoke it in the Play Console and delete the app data.

[Google documentation](https://developer.android.com/google/play/billing/test)

## Release

Change Version:

 - app/package.json:3
 - app/android/app/build.gradle:9
 - app/ios/App/App.xcodeproj/project.pbxproj:349 (4 places to change)

### Build

Building Android APK:

    ionic capacitor build android
    Android Studio opens. Build > Generate Signed Bundle / APK
    Find the .aab here: app/android/app/release/app-release.aab
    Upload to https://play.google.com/console

Compile iOS App for Test Flight:

    ionic capacitor build ios
    Then open Project in XCode (/platforms/ios/Rondo.xcodeproj)
    XCode > Product > Archive and then upload the App
    Manage Apps on https://appstoreconnect.apple.com/
