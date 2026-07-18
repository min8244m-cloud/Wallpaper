# PixelWalls - AI Wallpaper Creator for Android

A next-generation AI wallpaper creator built with **React**, **Vite**, **TypeScript**, and **Tailwind CSS**, packaged as an installable native Android application using **Capacitor**. 

PixelWalls lets users generate stunning, highly detailed 2K/4K wallpapers using Gemini's cutting-edge image models, and provides a polished, interactive user interface.

---

## 📱 Android Features
- **Native Packaging**: Packaged as a hybrid Android app with the official `@capacitor/android` runtime.
- **Immersive Edge-to-Edge**: Custom Android Kotlin/Java integrations enabling fully transparent status/navigation bars and notch compatibility.
- **Notch Safe Areas**: CSS custom safe-area-insets to ensure consistent padding and spacing on all screens.
- **Premium Assets**: Custom-generated app launcher icon and elegant dark cosmic splash screens compiled for all native screen densities.
- **Standard Permissions**: Automated config for internet access, wallpaper management, and gallery storage downloads.

---

## 🛠️ Project Structure
```text
├── .github/workflows/
│   └── android.yml          # GitHub Actions workflow for building release APK/AAB
├── android/                 # Auto-generated native Android Studio project
├── assets/                  # High-quality icon and splash screen resources
├── components/              # Polished UI widgets (ImageGrid, ImageModal, ApiKeyDialog, etc.)
├── services/                # Gemini Flash API integration logic
├── App.tsx                  # Main app navigation & view manager with safe-area layouts
├── capacitor.config.ts      # Capacitor configuration file
├── package.json             # Build script declarations & dependencies
└── index.html               # Viewport & Tailwind setup with viewport-fit=cover
```

---

## 🚀 Quick Start (Local Web Dev)

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Dev Server
```bash
npm run dev
```

---

## 🤖 Android Native Workflow

### 📋 Prerequisites
- **Android SDK** and **Android Studio** installed on your workstation.
- **Java JDK 21** installed.

### 🏃 Common Scripts
These utility scripts have been added directly to your `package.json`:

- **Build Web Assets**:
  ```bash
  npm run build
  ```
- **Sync Web Assets to Android Project**:
  ```bash
  npm run sync
  ```
- **Run the Android App on Emulator / Connected Device**:
  ```bash
  npm run android
  ```
- **Assemble Production Build Assets**:
  ```bash
  npm run release
  ```

---

## 🛡️ Automated Android Build Pipeline (GitHub Actions)

We have configured an automated production build pipeline in `.github/workflows/android.yml` that triggers on push to the `main` or `master` branch.

### Workflow Steps:
1. Spins up a clean `ubuntu-latest` container.
2. Sets up **Java Development Kit 21** (with build-level Gradle caching).
3. Sets up **Node 22** (with NPM package caching).
4. Installs all packages (`npm ci`).
5. Executes the production web bundle build (`npm run build`).
6. Syncs build folder assets into the native subfolders (`npx cap sync android`).
7. Builds the signed/unsigned production Android Package (**Release APK**).
8. Builds the optimized Android App Bundle (**AAB**) for Google Play Store upload.
9. Publishes the following build outputs as download artifacts:
   - **`app-release.apk`**
   - **`app-release.aab`**
