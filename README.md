# HSSC Group D Mock Prep

Offline-first bilingual (`EN / हिन्दी`) mock-test and evaluation PWA for the **Haryana CET Group D** exam, styled in **Deep Forest & Emerald** and ready for Capacitor Android APK builds via GitHub Actions.

## Features
- **Exact 7-Section Blueprint**: 100 MCQs, 100 marks, 105-minute countdown timer with auto-submit (`Haryana GK 25`, `General Awareness 15`, `General Science 15`, `Quantitative Ability 15`, `Reasoning 10`, `Hindi 10`, `English 10`).
- **Authentic 5th-Bubble Rule**: Correct `+1`, Wrong `0`, Option E (`Not Attempted / प्रयास नहीं किया`) `0`, Left Blank `−1` penalty.
- **Live Bilingual Toggle**: Switch English/Hindi instantly without losing answers.
- **Detailed Evaluation Report**: Overall scorecard, blank penalty, General (50%) / Reserved (40%) qualifying toggle, section-wise breakdown table, top weak topics, excess-time flags, and filterable bilingual solution review.
- **Offline Storage & Backup**: IndexedDB persistence for draft auto-save, attempt history, and JSON export/import.
- **Single-Device Licensing & Protection**: `HSSC-XXXX-XXXX` key activation (with configurable `HSSC-2026-DEMO` flag in `js/engine/licenseEngine.js`) and `@capacitor-community/privacy-screen` (`FLAG_SECURE`) hook for Android.

## Quick Local Test
```bash
npm test
npm run validate:bank
npm start
```
Then open `http://localhost:8081` in Chrome.

## Android APK Build
Every push to `main` runs `.github/workflows/build-apk.yml`:
1. Runs unit tests & validates the question bank.
2. Copies web assets into `www/`.
3. Adds Capacitor Android + `@capacitor/device` + `@capacitor-community/privacy-screen`.
4. Compiles the debug APK with Java 17 and uploads it as a downloadable workflow artifact.
