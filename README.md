# 🎬 Somz Frames — Somashekar's Portfolio

A modern, cinematic single-page dark-themed portfolio website built for **Somashekar**, an Instagram video editor posting reels and edits under [@somz.frames](https://www.instagram.com/somz.frames).

---

## ✨ Features

- **No Stock Photos**: All generic/stock thumbnails have been removed. Every card is an authentic Instagram Reel frame dedicated to `@somz.frames`.
- **Live Instagram Reel Embeds**: Real Instagram video players directly embedded on the page.
- **Automatic Reels Sync**: Automatically loads reels from Instagram (`BEHOLD_FEED_URL` or `IG_ACCESS_TOKEN`) via Vercel Serverless Functions (`/api/reels`) or `reels.json`.
- **Cinematic Dark Theme**: Deep OLED surfaces (`#08090d`), ambient glows, film grain grid background, and vibrant gradient accents.
- **Header & Navbar**: Frosted glass blur with active scrollspy section indicator, brand badge, and direct Instagram CTA.
- **About Section**: Video editor bio with camera HUD telemetry, timeline track visualizer, and customizable editor's note.
- **Skills & Arsenal**: Software (*CapCut Desktop & Mobile*), Techniques (*Beat Sync, Color Grading, SFX, Keyframing*), and Platforms (*Instagram Reels, YouTube Shorts, 4K Master*).
- **Contact & Collaboration**: Direct Instagram DM button, one-click copy email button with toast feedback, and WhatsApp placeholder.

---

## 🚀 How to Run Locally

### Option 1: Direct in Browser
Double-click `index.html` in your project folder.

### Option 2: Using Node.js
```bash
npm start
```
Then open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔗 Automatic Instagram Reels Sync

### Method A: Live Auto-Sync on Vercel (Recommended)
1. Connect `@somz.frames` on [Behold.so](https://behold.so) to get your free JSON feed URL.
2. Add `BEHOLD_FEED_URL` (or `IG_ACCESS_TOKEN`) in your Vercel Project Settings → Environment Variables (or in `config.json`).
3. Every new reel you post on Instagram automatically appears in your portfolio.

### Method B: Curated Fallback (`reels.json`)
Update `reels.json` with your reel entries:
```json
[
  {
    "id": 1,
    "title": "Your Reel Title",
    "category": "Cinematic",
    "categories": ["Cinematic", "Travel"],
    "style": "Beat sync and cinematic grade",
    "description": "Official reel from @somz.frames.",
    "reelUrl": "https://www.instagram.com/reel/YOUR_REEL_CODE/",
    "instagramUrl": "https://www.instagram.com/reel/YOUR_REEL_CODE/"
  }
]
```
