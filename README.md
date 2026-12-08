# 📖 Yellow & Dark — Bible Reader

> A quiet, beautiful Bible reading app for Android.  
> KJV (English) + Swahili (SRUV), AI voice, focus lock, prayer journal.

<p align="center">
  <img src="https://img.shields.io/badge/Platform-Android-3ddc84?style=flat-square&logo=android&logoColor=white" alt="Android" />
  <img src="https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react&logoColor=white" alt="React 18" />
  <img src="https://img.shields.io/badge/Capacitor-6-119eff?style=flat-square&logo=capacitor&logoColor=white" alt="Capacitor 6" />
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" alt="MIT License" />
  <img src="https://img.shields.io/badge/Version-1.3.0-f0c04a?style=flat-square" alt="Version 1.3.0" />
</p>

---

## ✨ Features

| Feature | Description |
|---|---|
| 📜 **Bilingual Bible** | King James Version (English) + Swahili (SRUV). Switch instantly in Settings. |
| 🎙️ **AI Voice** | 4 tones — Warm, Deep, Calm, Bright — via Gemini TTS. Reads scripture only. |
| 📴 **Offline** | Device voice fallback + full offline Bible text (66 books). |
| 🔒 **Focus Lock** | In-app + OS-level (accessibility service). Finish today's scripture before leaving. |
| 🙏 **Prayer Journal** | Daily prompt, streak tracking, saved prayers. |
| 💬 **Ask (CHAT)** | Bible companion for the current chapter. English or Swahili. |
| 🌍 **Bilingual UI** | English / Swahili throughout the entire app. |
| 🔔 **Daily Reminder** | Local notification at 8 AM. |
| 📏 **Text Size** | Adjustable reading size (A− / A+). |
| 📤 **Share** | Share the current chapter. |

---

## 📥 Download

**Latest release:** [v1.0.0](https://github.com/galaxymushi/bible-app/releases/tag/v1.0.0)

Download `Bible.apk` (~6 MB) from the release page, or build from source (see below).

---

## 📱 Install on Android

1. Download `Bible.apk`
2. Enable **"Install from unknown sources"** (Settings → Apps → Special access)
3. Open the APK and install
4. (Optional) **OS-level focus lock:**
   - Settings → Spiritual focus → Enable "Block other apps (OS)"
   - Turn on the **Bible** accessibility service in Android settings

---

## 🛠️ Build from source

### Prerequisites
- Node.js 18+
- Bun or npm
- Android Studio / SDK (for APK)
- A Gemini API key (`VITE_GEMINI_API_KEY`)

### Steps

```bash
# 1. Clone
git clone https://github.com/galaxymushi/bible-app.git
cd bible-app

# 2. Install dependencies
npm install

# 3. Set up environment
cp .env.example .env
# Edit .env and add your VITE_GEMINI_API_KEY

# 4. Build web assets
npm run build

# 5. Sync to Android
npx cap sync android

# 6. Build APK
cd android && ./gradlew assembleRelease
```

The APK will be at `android/app/build/outputs/apk/release/app-release.apk`.

### Swahili Bible data (optional regeneration)

```bash
npm run bible:sw
```

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| UI | React 18, Framer Motion |
| Bundler | Vite |
| Native bridge | Capacitor 6 |
| TTS (AI) | Gemini `gemini-3.8-flash-tts` |
| TTS (device) | @capacitor-community/text-to-speech |
| Notifications | @capacitor/local-notifications |
| Fonts | Playfair Display + Inter |
| Theme | Dark paper palette, yellow accent `#f0c04a` |

---

## 📂 Project Structure

```
bible-app/
├── src/
│   ├── lib/          # i18n, ai, storage, bible, tts, notifications, focusLock
│   ├── screens/      # Home, Reading, Library, Prayer, Settings, Welcome
│   ├── components/   # AskPanel, TabBar, Icons
│   └── App.tsx
├── android/          # Capacitor Android project (native focus lock)
├── public/bible/     # Bible JSON data (en + sw)
├── scripts/          # build-bible-sw.mjs
└── Bible.apk         # Prebuilt release APK
```

---

## 🔒 Focus Lock — How it works

1. **In-app gate:** When focus mode is on, opening the app shows today's scripture. You must finish reading before accessing other tabs.
2. **OS-level block:** A native Android `AccessibilityService` detects when you try to open another app and brings you back to Bible. Requires enabling the accessibility service in Android settings (button provided in-app).

> ⚠️ Android requires the user to manually enable accessibility services for security reasons.

---

## 🌐 Languages

| Language | Bible | UI |
|---|---|---|
| English | KJV | ✅ |
| Swahili | SRUV | ✅ |

AI chat and TTS work in both languages.

---

## 📄 License

MIT — see [LICENSE](LICENSE).

---

## 🤝 Contributing

Issues and pull requests are welcome. Please open an issue first to discuss major changes.

---

<p align="center">
  Made with ❤️ for quiet reading
</p>
