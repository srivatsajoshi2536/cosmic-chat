# 📱 Build APK Locally (Without Git)

## Prerequisites

1. **Android Studio** installed
2. **Java JDK 11+** installed
3. **Android SDK** configured

## Steps to Build APK

### 1. Generate Android Project
```bash
npx expo prebuild --platform android
```
This creates the `android` folder with native Android code.

### 2. Build APK with Gradle
```bash
cd android
./gradlew assembleRelease
```

### 3. Find Your APK
The APK will be located at:
```
android/app/build/outputs/apk/release/app-release.apk
```

## Alternative: Build Debug APK (Faster)
```bash
cd android
./gradlew assembleDebug
```
Location: `android/app/build/outputs/apk/debug/app-debug.apk`

## Notes
- First build takes 5-10 minutes (downloads dependencies)
- Subsequent builds are faster
- Your custom icons will be included automatically
- No git required!

