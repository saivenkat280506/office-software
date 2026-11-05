# Deck Desktop & Web Application

A dedicated PowerPoint / presentation desktop and web application with 16:9 slide canvas, property inspector, slide thumbnails, speaker notes, slideshow mode, and `.pptx` / PDF export.

## 🚀 Running the App

### Web Mode
```bash
npm run dev
```
Runs the Vite development server on port 5175.

### Desktop Mode (Electron)
```bash
# In development mode:
npm run electron:dev

# Build & launch production desktop app:
npm run electron:start
# or
npm start
```

### Build Production Bundle
```bash
npm run build
```

### Run Tests
```bash
npm test
```

## 📁 File Structure
- `src/` — React slide canvas components, ribbon, inspector, theme system, and services.
- `electron/` — Electron desktop main (`main.cjs`) and preload (`preload.cjs`) scripts with native file open routing.
- `public/` — Custom Deck logos, macOS squircle icons, favicon, and font assets.
- `samples/` — Sample presentations (including Vegetarian Lifestyle presentation in `.pptx` and `.deck.json` formats).
- `test/` — Automated test suite for PPTX OpenXML packaging and validation.
