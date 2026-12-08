# Yellow & Dark — Bible Reader

A quiet, beautiful Bible reading app for Android.

- **Translation:** King James Version (English) + Swahili (SRUV), switchable in-app
- **AI voice:** 4 tones (Warm, Deep, Calm, Bright) via Gemini TTS — reads scripture only
- **Offline:** device voice fallback + full offline Bible text (66 books)
- **Focus lock:** in-app + OS-level (accessibility service) — finish today's scripture before leaving
- **Prayer journal:** daily prompt, streak tracking, saved prayers
- **Ask:** chat with a Bible companion about the current chapter (English or Swahili)
- **Bilingual UI:** English / Swahili throughout

## Download

Grab the latest APK from the [Releases](https://github.com/galaxymushi/bible-app/releases) page.

## Install

1. Download `Bible.apk`
2. Enable "Install from unknown sources" on your Android device
3. Open the APK and install
4. (Optional) For OS-level focus lock: Settings → Spiritual focus → Enable "Block other apps (OS)" → turn on the Bible accessibility service

## Build from source

```bash
npm install
npm run build
npx cap sync android
cd android && ./gradlew assembleRelease
```

## Tech stack

React 18 · Vite · Capacitor 6 · Framer Motion · @capacitor-community/text-to-speech · @capacitor/local-notifications

## License

MIT
