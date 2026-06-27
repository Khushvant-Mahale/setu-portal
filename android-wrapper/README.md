# Setu Portal Android Wrapper

Android WebView wrapper for the live Setu Portal.

- App name: `Setu Portal | Maharashtra E-Seva`
- Portal URL: `https://d3g380u63sz8n6.cloudfront.net/`
- Package ID: `com.kashva.setuportal`
- Target SDK: `35`

## What This App Does

- Opens Setu Portal in a WebView app shell.
- Keeps traffic HTTPS-only.
- Supports document upload through Android file picker.
- Supports camera capture for upload fields where the device allows it.
- Supports downloads through Android Download Manager.
- Shows a no-internet screen when offline.
- Does not store portal passwords or sensitive documents in native app storage.

## Build Requirements

Install:

- Android Studio latest stable
- JDK 17 or newer
- Android SDK Platform 35
- Android SDK Build Tools

Open the `android-wrapper` folder in Android Studio, let Gradle sync, then build.

## Debug Build

From Android Studio:

1. Open `android-wrapper`.
2. Select `app`.
3. Run on emulator or connected Android device.

CLI after Gradle/Android SDK is installed:

```powershell
cd android-wrapper
gradle assembleDebug
```

If you open the project in Android Studio, it can generate/use a Gradle wrapper for you. Then the command becomes `./gradlew.bat assembleDebug`.

## Release Signing

Create an upload keystore:

```powershell
keytool -genkeypair -v -keystore setu-upload-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias setu-upload
```

Copy `android-wrapper/local.properties.example` to `android-wrapper/local.properties` or pass Gradle properties:

```properties
SETU_UPLOAD_STORE_FILE=C:\\path\\to\\setu-upload-key.jks
SETU_UPLOAD_STORE_PASSWORD=your-store-password
SETU_UPLOAD_KEY_ALIAS=setu-upload
SETU_UPLOAD_KEY_PASSWORD=your-key-password
```

Do not commit `local.properties` or the `.jks` file.

## Build Android App Bundle

```powershell
cd android-wrapper
gradle bundleRelease
```

If Android Studio generated a Gradle wrapper, you can use:

```powershell
./gradlew.bat bundleRelease
```

Output:

```text
android-wrapper/app/build/outputs/bundle/release/app-release.aab
```

## Play Store Checklist

- App bundle `.aab`
- App icon and feature graphic
- Phone screenshots
- 7-inch and 10-inch tablet screenshots if targeting tablets
- Short description
- Full description
- Privacy policy URL
- Data safety form
- Content rating questionnaire
- App access instructions for reviewer login if dashboard requires credentials

## Privacy Policy Note

The Android wrapper loads the Setu Portal website. File uploads are selected by the user and sent only to the portal upload endpoints. The native Android wrapper does not independently store passwords, Aadhaar/PAN documents, or service documents.

## Before Production

- Replace placeholder icon with final approved Setu Portal logo.
- Confirm CloudFront custom domain if available.
- Confirm privacy policy URL is live.
- Test document upload, camera upload, downloads, login, wallet recharge, and application submit on a real Android device.
