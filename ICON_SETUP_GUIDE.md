# 🎨 Custom Icon Setup Guide

## Required Icon Files

Place these files in the `assets` folder:

### 1. **icon.png** (Main App Icon)
- **Size:** 1024x1024 pixels
- **Format:** PNG with transparency
- **Usage:** Main app icon for iOS and Android
- **Location:** `./assets/icon.png`

### 2. **adaptive-icon.png** (Android Adaptive Icon)
- **Size:** 1024x1024 pixels
- **Format:** PNG with transparency
- **Usage:** Foreground image for Android adaptive icons
- **Note:** Should be centered, as Android will crop the edges
- **Location:** `./assets/adaptive-icon.png`

### 3. **splash.png** (Splash Screen - Optional)
- **Size:** 1242x2436 pixels (or 1284x2778 for iPhone X)
- **Format:** PNG
- **Usage:** Splash screen shown when app launches
- **Location:** `./assets/splash.png`

### 4. **favicon.png** (Web Icon - Optional)
- **Size:** 48x48 or 96x96 pixels
- **Format:** PNG
- **Usage:** Browser favicon for web version
- **Location:** `./assets/favicon.png`

## 📝 Steps to Add Your Logo

1. **Prepare your logo image:**
   - Your logo should be square (1:1 aspect ratio)
   - For best results, use a 1024x1024 pixel image
   - Make sure the important parts are centered (Android adaptive icons crop edges)

2. **Save the files:**
   - Copy your logo to `assets/icon.png`
   - Copy your logo to `assets/adaptive-icon.png` (same or similar image)
   - Optionally create a splash screen and save as `assets/splash.png`
   - Optionally create a smaller version for `assets/favicon.png`

3. **Test the icons:**
   ```bash
   npx expo start
   ```
   - The icons will appear in Expo Go
   - For production builds, icons are included automatically

4. **Rebuild your APK:**
   ```bash
   eas build --platform android --profile preview
   ```
   - The new icons will be included in the build

## 🎨 Design Tips

- **Keep it simple:** Icons should be recognizable at small sizes
- **Use high contrast:** Ensure your icon stands out on various backgrounds
- **Center important elements:** Android adaptive icons crop the edges
- **Test on devices:** Check how your icon looks on actual devices

## ✅ Current Configuration

Your `app.json` is already configured to use:
- ✅ `./assets/icon.png` - Main icon
- ✅ `./assets/adaptive-icon.png` - Android adaptive icon
- ✅ `./assets/splash.png` - Splash screen
- ✅ `./assets/favicon.png` - Web favicon

Just add the image files to the `assets` folder and you're done!

## 🔄 After Adding Icons

1. Restart Expo: `npx expo start --clear`
2. For production builds, rebuild: `eas build --platform android --profile preview`

