# MATHVERSE Class 1 — Level 1

A small 3D crowd-runner maths game for Class 1 children (age 5–7). This build has **one level** of the MATHVERSE Class 1 syllabus.

## Level 1

- Chapter: Numbers and Counting
- World: Mango Village
- 40 gates, 40 unique questions (counting 1–9 and "one more")
- 20 second timer per question, 3 big options
- Correct answer opens the gate, then a left/right choice (+N, −N, ×2)
- Wrong answer or timeout shows a new question (no crowd penalty)
- Stars from first-try accuracy: 90%+ = 3 stars, 75%+ = 2 stars, finished = 1 star
- Offline. No child data is collected. Progress is only in memory and on the device.

## Tech

- Three.js 3D scene, plain HTML/CSS UI
- Bundled with esbuild into `www/game.js`
- Capacitor 7 wrapper for Android
- GitHub Actions builds the debug APK

## Local run

```bash
npm install
npm test          # validate Level 1 questions
npm run build:web
npm run serve     # http://localhost:3002
```

## APK build

Push to `main` or run the **Build Android APK** workflow. The APK is uploaded as the artifact `mathverse-class1-debug-apk`.

For a tagged release (`v*`), the APK is also attached to the GitHub Release.
