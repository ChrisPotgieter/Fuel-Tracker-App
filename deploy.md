# Deploy

Fuel Tracker (`com.ftsmanagement.frsm`) is an Expo SDK 56 app. Day-to-day work runs from the Metro bundler. The Play Store file is an Android App Bundle (`.aab`) built with EAS from the `production` profile in `eas.json`.

`google-services.json` must stay at the project root. `app.json` points the Android build at it.

## Prerequisites

- Node.js and npm
- An Expo account for store builds: [expo.dev](https://expo.dev)

For a local Android build or emulator, also install [Android Studio](https://docs.expo.dev/workflow/android-studio-emulator/) with an emulator (or a phone with USB debugging).

## Run in development

From the project root:

```bash
npm install
npm start
```

`npm start` runs `expo start`. In the terminal:

- Press `a` to open the Android emulator
- Scan the QR code with [Expo Go](https://expo.dev/go) on a phone (phone and computer on the same network)
- Press `w` to open the web build

JavaScript and TypeScript changes reload in the running app. You do not rebuild native code for those edits.

To compile and install a debug build on an emulator or a USB-connected phone:

```bash
npm run android
```

That runs `expo run:android`. It generates the `android` folder if it is missing, compiles the app, installs it, and starts the bundler. Android Studio and the Android SDK must already be installed.

Rebuild the native app only after you install a library with native code, change `app.json`, or upgrade the Expo SDK:

```bash
npx expo prebuild --clean
npm run android
```

The `android` and `ios` folders are generated and are listed in `.gitignore`. Do not commit them.

## Create the .aab file

The `production` profile in `eas.json` runs Gradle `:app:bundleRelease`, which is the Play Store `.aab`. It also turns on `autoIncrement`, so EAS bumps the Android version code on each production build. The version name users see is `expo.version` in `app.json` (currently `1.0.2`). Change that string when you want a new version name, then build.

One-time setup:

```bash
npm install --global eas-cli
eas login
```

`eas whoami` shows the account you are logged into.

Build the bundle in the cloud (this works from Windows; the compile happens on Expo servers):

```bash
eas build --platform android --profile production
```

The first time, EAS asks for an Android keystore. Choose **Generate new keystore** unless you already have the one used for this Play listing. Reuse that same keystore for every later upload. EAS stores it for the project.

When the build finishes, the CLI prints a URL. Open it and download the `.aab`. You can list past builds with:

```bash
eas build:list
```

The `.aab` is only for Google Play. It cannot be installed directly on a phone or emulator.

Upload it in Play Console, or submit the latest production build with:

```bash
eas submit --platform android
```

`eas submit` needs a Google Play service account key. The Expo guide for that is [Submit to the Google Play Store](https://docs.expo.dev/submit/android/).
