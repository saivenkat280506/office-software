# Word Desktop & Web Application

A dedicated Microsoft Word desktop and web application with rich typography, multi-page layout, ruler, inking, shapes, icons, and `.docx` / PDF import/export.

## 🚀 Running the App

### Web Mode
```bash
npm run dev
```
Runs the Vite development server on port 5174.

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
- `src/` — React application components, canvas, ribbon, styles, and services.
- `electron/` — Electron desktop main (`main.cjs`) and preload (`preload.cjs`) scripts with native file open routing.
- `public/` — Custom Word logos, macOS squircle icons, favicon, and font assets.
- `test/` — Automated test suite for DOCX OpenXML generation and roundtrip parsing.
