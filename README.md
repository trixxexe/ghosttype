# 👻 GHOSTTYPE

A web tool where you paste any text and it **replays it in your browser as if a human is typing it live** — with realistic pauses, variable typing speeds, keyboard hesitation, and randomized typo corrections.

Developed with ❤️ by **Ritam**.

## 🚀 Core Features

### 1. Realistic Human Typing Engine
- **Speed Profiles**: Choose from 🐢 *Beginner* (25 WPM), 👨‍💻 *Developer* (65 WPM), ⚡ *10x God* (120 WPM), ☕ *Caffeinated* (180 WPM), or configure a *Custom* speed slider (10 to 200 WPM).
- **Proximity-Based Typos**: Typos target neighboring keys on a standard QWERTY layout (e.g., typing 's' might mistakenly output 'a', 'd', 'w', or 'x').
- **Delayed Error Realization**: Replays realistic "delayed backspacing" — characters continue 1 to 3 positions before the error is realized and corrected.
- **Micro-Hesitations**: Simulated flow bursts, paragraph breaks, punctuation delays, and random stalls before complex (>8 character) words.

### 2. Immersive Visual Design
- **iOS 18 Liquid Glass Design**: Full glassmorphism panel styling, saturation overlays, and glowing animated kinetic orbs.
- **Syntax Highlighting**: On-the-fly detection of JS/TS, Python, HTML/CSS, or plain-text syntax coloring.
- **Glass Controllers**: Floating sliders, segmented controls, and active progress gauges.
- **Comprehensive Completion Overlay**: Dynamic statistics highlighting actual WPM, total keystrokes, keystroke accuracy, corrected errors, and elapsed time.

### 3. Share & Export
- **No-Backend Configurations**: Text data and custom speed profiles are compressed using Base64 URI hashes to generate absolute, shareable replay links.
- **Direct Recording Output**: High-performance canvas-based recorder to export the animated session as a high-fidelity WebM video or download original logs directly.

---

## 🛠️ Local Development

Clone the repository and spin up the development workspace:

```bash
# Install dependencies
npm install

# Run the local Vite dev server
npm run dev

# Bundle production build
npm run build
```

---

## 🌍 GitHub Pages Deploy Instructions

### 1. Fork and Clone
Fork this repository to your own GitHub Profile.

### 2. Enable GitHub Pages Workflow Permissions
1. Go to your repository **Settings** → **Actions** → **General**.
2. Scroll down to **Workflow permissions**, and select **Read and write permissions**. Click **Save**.

### 3. Change Build Destination to Actions
1. Go to your repository **Settings** → **Pages**.
2. Under **Build and deployment** → **Source**, change from *Deploy from a branch* to **GitHub Actions**.

### 4. Push Any Commit
When you push a commit to the `main` branch, the included GitHub Actions pipeline will automatically bundle the assets and deploy them directly to your personal GitHub Page:
`https://<yourusername>.github.io/ghosttype/`

---
*Created by Ritam with love in 2026.*
