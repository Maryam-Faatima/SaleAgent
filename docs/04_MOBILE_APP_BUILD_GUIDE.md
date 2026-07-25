# SaleAgent — Mobile Application & APK Build Guide

## Overview
The mobile app is a native **React Native** application powered by **Expo SDK 57**.

## Features Included
1. **Auth & Password Reset**: Login, register, and request password reset links directly from mobile.
2. **Encrypted Storage**: Persistent login using `expo-secure-store`.
3. **Products & Codes**: Full product tracking and discount code management UI.
4. **Push Alerts**: Expo Push Notification registration hook.

## Building the Android APK File

Follow these step-by-step instructions to compile the `.apk` file for your Android device using Expo Cloud Build:

### Step 1: Open Terminal in `mobile_app`
```bash
cd d:\SaleAgent\mobile_app
```

### Step 2: Ensure EAS CLI is Installed
```bash
npm install -g eas-cli
```

### Step 3: Login to your Expo Account
```bash
eas login
```

### Step 4: Run the APK Build Command
```bash
eas build --platform android --profile preview
```

### Step 5: Follow Interactive Prompts
- When prompted: *"Generate a new Android KeyStore?"*, press **Enter** (Yes).
- EAS will upload the project, compile the APK on Expo's servers, and output a **direct download URL / QR code**.
- Scan the QR code or click the URL to download the `.apk` directly to your phone!
