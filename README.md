# 🎬 Somz Frames — Somashekar's Portfolio

A modern, cinematic single-page dark-themed portfolio website built for **Somashekar**, an Instagram video editor posting reels and edits under [@somz.frames](https://www.instagram.com/somz.frames).

---

## ✨ Features

- **No Stock Photos**: All generic/stock thumbnails have been removed. Every card is an authentic Instagram Reel frame dedicated to `@somz.frames`.
- **Live Instagram Reel Embeds**: Real Instagram video players directly embedded on the page.
- **Interactive "+ Add Your Reel Link"**: Paste any link from your Instagram app (e.g. `https://www.instagram.com/reel/Cxxxx/`) right on the website to display it live.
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

## 🔗 Adding Your Real Instagram Reels

### Method A: Right on the Website (Fastest)
1. Open the website in your browser.
2. Click the **"+ Add Your Reel Link"** button in the reels section.
3. Paste your reel link from Instagram (e.g., `https://www.instagram.com/reel/Cxxxxxxxxx/`), enter a title, and click Save.
4. It will immediately embed and display your reel!

### Method B: Permanently in `index.html`
Inside `index.html`, update the `DEFAULT_REELS` array in `<script>`:
```javascript
const DEFAULT_REELS = [
  {
    id: 1,
    title: "Your Reel Title",
    category: "Cinematic", // "Cinematic", "Travel", "Fast-Cut", or "Beat Sync"
    style: "Beat sync and cinematic grade",
    description: "Edited and posted on @somz.frames.",
    reelUrl: "https://www.instagram.com/reel/YOUR_REEL_CODE/",
    instagramUrl: "https://www.instagram.com/reel/YOUR_REEL_CODE/"
  }
];
```
