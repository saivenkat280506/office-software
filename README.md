# Office Studio

> **A modern, local-first alternative to the classic office suite.**  
> Featuring **Word** (document editor), **Deck** (presentation editor), and a dedicated **Document Conversion Engine** (routed document transformation microservice). Runs 100% locally on your machine in the browser or as native desktop apps via Electron — no accounts, no subscriptions, zero telemetry, and zero cloud uploads.

[![React](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-purple.svg)](https://vite.dev/)
[![Electron](https://img.shields.io/badge/Electron-34-47848F.svg)](https://www.electronjs.org/)
[![Python](https://img.shields.io/badge/Python-3.11+-yellow.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg)](https://fastapi.tiangolo.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](#license)

---

## Table of Contents

- [Overview](#overview)
- [Built With AI & Agentic IDEs](#built-with-ai--agentic-ides)
- [Screenshots Gallery](#screenshots-gallery)
  - [Word - Document Editor](#word---screenshot-gallery)
  - [Deck - Presentation Editor](#deck---screenshot-gallery)
- [Key Highlights](#key-highlights)
- [Word - Document Editor Features](#word---document-editor-features)
- [Deck - Presentation Editor Features](#deck---presentation-editor-features)
- [Document Conversion Engine](#document-conversion-engine)
- [What Makes Office Studio Different](#what-makes-office-studio-different)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Running the Apps](#running-the-apps)
- [Testing and Verification](#testing-and-verification)
- [Production Builds](#production-builds)
- [Service Ports & Endpoints](#service-ports--endpoints)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Project Structure](#project-structure)

---

## Overview

Office Studio is an open-source, local-first office productivity suite designed for privacy, speed, and cross-platform flexibility:

- **Word** — A rich document authoring experience with a paginated canvas, full Word-compatible ribbon navigation, vector inking, styles gallery, and comprehensive DOCX/PDF/Markdown roundtrip.
- **Deck** — A 16:9 widescreen presentation canvas with 13 built-in themes, 12 slide transitions, entrance/exit animations, speaker notes, presenter mode, vector drawing, and PPTX/HTML deck export.
- **Document Conversion Engine** — An intelligent Python/FastAPI microservice that parses and converts PDF, OCR scanned documents, Markdown, HTML, ODT, RTF, LaTeX, and TXT into structured DOCX files with fidelity scoring.

---

## Built With AI & Agentic IDEs

This project was engineered using modern frontier LLMs and next-generation agentic developer environments:

### AI Models Used
| Model | Description |
|---|---|
| **Gemini 3.8 Flash** | High-speed multimodal reasoning, architecture planning, and UI generation |
| **DeepSeek 4.1 Flash Free** | Algorithmic logic, parser implementations, and complex code refactoring |
| **MiMo v2.6 Flash Free** | Component styling, test case authoring, and state management optimization |
| **ChatGPT Luna 5.6 Luna Free Version** | Document conversion pipelines, schema validations, and technical documentation |

### Coding IDEs & Agentic Tools
| Environment | Role in Project |
|---|---|
| **Antigravity** | Autonomous agentic coding workflows, full-stack verification, and project orchestration |
| **Codex** | Rapid code generation, syntax validation, and test harness execution |
| **OpenCode** | Open-source workspace exploration, terminal automation, and file maintenance |

---

## Screenshots Gallery

> **High-Resolution Screenshots:** Full-resolution 1440x900 PNG originals for all 25 application views are displayed below and located in the [`screenshots/`](screenshots/) directory.

### Word - Screenshot Gallery

#### Home & Document Workspace
| Home & Templates | Document Editor (Home Ribbon) |
|:---:|:---:|
| **Word Home**<br>[![Word Home](screenshots/word/01-home.png)](screenshots/word/01-home.png)<br>*Template gallery, blank documents, and recent drafts* | **Document Editor**<br>[![Word Document Editor](screenshots/word/02-editor-home.png)](screenshots/word/02-editor-home.png)<br>*Paginated canvas, ruler, typography, and styles gallery* |

#### Content Insertion & Drawing
| Insert Ribbon | Draw Ribbon (Vector Inking) |
|:---:|:---:|
| **Insert Tab**<br>[![Word Insert Tab](screenshots/word/03-insert.png)](screenshots/word/03-insert.png)<br>*Tables, stock icons, 3D shapes, headers, and footers* | **Draw Tab**<br>[![Word Draw Tab](screenshots/word/04-draw.png)](screenshots/word/04-draw.png)<br>*Touch drawing, pen/highlighter layers, and vector eraser* |

#### Formatting & Page Setup
| Design Ribbon | Layout Ribbon |
|:---:|:---:|
| **Design Tab**<br>[![Word Design Tab](screenshots/word/05-design.png)](screenshots/word/05-design.png)<br>*Document themes, color swatches, watermarks, and page borders* | **Layout Tab**<br>[![Word Layout Tab](screenshots/word/06-layout.png)](screenshots/word/06-layout.png)<br>*Margins, orientation, multi-column layouts, and spacing* |

#### Academic & Publishing Tools
| References Ribbon | Mailings Ribbon |
|:---:|:---:|
| **References Tab**<br>[![Word References Tab](screenshots/word/07-references.png)](screenshots/word/07-references.png)<br>*Table of contents generator, footnotes, endnotes, and citations* | **Mailings Tab**<br>[![Word Mailings Tab](screenshots/word/08-mailings.png)](screenshots/word/08-mailings.png)<br>*Envelopes, label generators, and mail merge fields* |

#### Proofing & Navigation
| Review Ribbon | View Ribbon |
|:---:|:---:|
| **Review Tab**<br>[![Word Review Tab](screenshots/word/09-review.png)](screenshots/word/09-review.png)<br>*Editor proofing, live word count, thesaurus, and track changes* | **View Tab**<br>[![Word View Tab](screenshots/word/10-view.png)](screenshots/word/10-view.png)<br>*Read Mode, Print Layout, Focus Mode, zoom, and navigation pane* |

#### Support & Autosave History
| Help Ribbon | Backstage & Revisions |
|:---:|:---:|
| **Help Tab**<br>[![Word Help Tab](screenshots/word/11-help.png)](screenshots/word/11-help.png)<br>*Keyboard shortcut reference, documentation, and diagnostics* | **Backstage & Drafts**<br>[![Word Backstage](screenshots/word/12-backstage.png)](screenshots/word/12-backstage.png)<br>*Local drafts, autosave timeline, and one-click revision restore* |

---

### Deck - Screenshot Gallery

#### Home & Presentation Workspace
| Home & Templates | Presentation Editor (Home Ribbon) |
|:---:|:---:|
| **Deck Home**<br>[![Deck Home](screenshots/deck/01-home.png)](screenshots/deck/01-home.png)<br>*Presentation templates, starter decks, and autosaved files* | **Presentation Editor**<br>[![Deck Presentation Editor](screenshots/deck/02-editor-home.png)](screenshots/deck/02-editor-home.png)<br>*16:9 widescreen canvas, slide thumbnails, and object inspector* |

#### Slide Insertion & Vector Drawing
| Insert Ribbon | Draw Ribbon (Vector Inking) |
|:---:|:---:|
| **Insert Tab**<br>[![Deck Insert Tab](screenshots/deck/03-insert.png)](screenshots/deck/03-insert.png)<br>*Slide layouts, shapes, tables, SmartArt, and vector assets* | **Draw Tab**<br>[![Deck Draw Tab](screenshots/deck/04-draw.png)](screenshots/deck/04-draw.png)<br>*Direct slide annotation, pen palette, and stroke controls* |

#### Theming & Transitions
| Design Ribbon | Transitions Ribbon |
|:---:|:---:|
| **Design Tab**<br>[![Deck Design Tab](screenshots/deck/05-design.png)](screenshots/deck/05-design.png)<br>*13 curated presentation themes, color palettes, and slide dimensions* | **Transitions Tab**<br>[![Deck Transitions Tab](screenshots/deck/06-transitions.png)](screenshots/deck/06-transitions.png)<br>*12 3D/2D slide transitions (Cube, Curtains, Flip, Zoom, Fade)* |

#### Dynamic Motion & Presentation Delivery
| Animations Ribbon | Slide Show Ribbon |
|:---:|:---:|
| **Animations Tab**<br>[![Deck Animations Tab](screenshots/deck/07-animations.png)](screenshots/deck/07-animations.png)<br>*Entrance, emphasis, and exit animations with trigger timeline* | **Slide Show Tab**<br>[![Deck Slide Show Tab](screenshots/deck/08-slide-show.png)](screenshots/deck/08-slide-show.png)<br>*Presenter mode, fullscreen viewer, and slide navigation HUD* |

#### Production & Review
| Record Ribbon | Review Ribbon |
|:---:|:---:|
| **Record Tab**<br>[![Deck Record Tab](screenshots/deck/09-record.png)](screenshots/deck/09-record.png)<br>*Audio recording, screen capture, and video export* | **Review Tab**<br>[![Deck Review Tab](screenshots/deck/10-review.png)](screenshots/deck/10-review.png)<br>*Accessibility checker, language tools, and slide comments* |

#### Display Views & Draft Management
| View Ribbon | Help Ribbon |
|:---:|:---:|
| **View Tab**<br>[![Deck View Tab](screenshots/deck/11-view.png)](screenshots/deck/11-view.png)<br>*Slide sorter, speaker notes pane, gridlines, and zoom controls* | **Help Tab**<br>[![Deck Help Tab](screenshots/deck/12-help.png)](screenshots/deck/12-help.png)<br>*Hotkeys cheat sheet, sample decks, and feature guide* |

#### Backstage & Autosaved Decks
| Backstage View |
|:---:|
| **Backstage & Autosaved Revisions**<br>[![Deck Backstage](screenshots/deck/13-backstage.png)](screenshots/deck/13-backstage.png)<br>*Autosave snapshots, revision management, and export center* |

---

## Key Highlights

- **Two Complete Suite Applications** — Word-compatible document editor and PowerPoint-compatible slide presentation editor sharing a unified Microsoft Fluent Design language.
- **100% Offline & Local-First** — All documents, revisions, and settings reside in your browser or local desktop storage. Zero telemetry, no cloud accounts, and no mandatory login.
- **True Client-Side File Formats** — Full OpenXML roundtrip import and export for `.docx` and `.pptx` right in the browser using binary encoders (`docx`, `mammoth`, `pptxgenjs`, `jszip`).
- **Routed Document Conversion Engine** — Built-in FastAPI conversion microservice routing PDF, scans (Tesseract OCR), Pandoc (Markdown/LaTeX/HTML), and LibreOffice (ODT/RTF) into native Word documents.
- **Continuous Autosave & Milestone Revisions** — Background autosave with dedicated Backstage views to inspect, preview, and restore previous revisions.
- **Native Vector Inking** — Pen and highlighter drawing canvas for stylus and mouse annotations across both apps.
- **Dual Deployment Options** — Run as ultra-fast web apps via Vite (ports 5174 & 5175) or package as native desktop apps via Electron.

---

## Word - Document Editor Features

### Writing and Layout
- **Paginated Document Canvas**: Authentic page-by-page layout with interactive drag-and-drop margin rulers.
- **Typography & Formatting**: Full font styling (size, growth/shrink, bold, italic, underline, strikethrough, subscript, superscript, highlight, hex color picker).
- **Paragraph Controls**: Text alignment (left, center, right, justify), bulleted and numbered lists, line spacing, and paragraph indentation.
- **Styles Gallery**: Word-standard styles (`Normal`, `Heading 1`, `Heading 2`, `Heading 3`, `Title`, `Quote`, `No Spacing`) with real-time typography inheritance.
- **Page Layout**: Margins (Normal, Narrow, Wide), paper sizes (Letter, A4, Legal), orientation, multi-column setups, and page breaks.

### Insert Ribbon
- **Pages**: Cover pages, blank pages, and section page breaks.
- **Tables**: Interactive visual grid picker for inserting dynamic tables with cell styling.
- **Illustrations**: Images, vector shapes, stock icon library, SmartArt, and 3D badges.
- **Structure**: Headers, footers, page numbering, text boxes, and WordArt.
- **Academic**: Hyperlinks, mathematical equations, and unicode symbols.

### Design Ribbon
- Built-in document themes and typography style pairings.
- Customizable theme color schemes, background page colors, watermarks, and border styling.

### References & Mailings
- **Table of Contents**: Automatic heading-based TOC generation and live updates.
- **Academic Footnotes**: Footnotes, endnotes, citations, and source manager.
- **Mailings Suite**: Envelopes, labels, mail merge recipient list, and merge field injection.

### Review & Proofing
- **Editor Panel**: Live spelling/grammar proofing panel, thesaurus lookup, and real-time word/character count.
- **Collaboration**: Commenting system, track changes with accept/reject revision workflow.
- **Inclusivity**: Accessibility validator ("Check Access"), text-to-speech Read Aloud, and language selector.

### Import & Export Engine
- **DOCX**: Native OpenXML import and export preserving formatting, headings, tables, and images.
- **PDF & OCR Pipeline**: Text PDFs parsed via PDF.js; scanned PDFs processed through local Tesseract or `tesseract.js` with layout preservation and table reconstruction.
- **Markdown & HTML**: Clean semantic Markdown import; WebKit/HTML sanitizer converting dirty tags into clean Word styles.
- **PDF Export**: Multi-page PDF export via `jspdf` and `html2canvas`, written through the app's own save path — a native *Save as* dialog on the desktop build, a download in the browser. The file keeps the document's name.

---

## Deck - Presentation Editor Features

### Slides & Presentation Canvas
- **16:9 Widescreen Workspace**: Click-to-edit placeholder layout engine for titles, subtitles, text blocks, and media.
- **Thumbnail Strip**: Drag-and-drop slide reordering, duplication, deletion, and slide section headers.
- **Speaker Notes**: Per-slide speaker notes editor accessible during presentation rehearsal.
- **Object Inspector**: Format pane for precise coordinate positioning, dimensions, fills, and stroke outlines.

### Insert Ribbon
- New slide layout picker (Title Slide, Title & Content, Two Content, Comparison, Blank).
- Vector shapes, data tables, charts, SmartArt diagrams, stock icons, audio, and video embeds.

### Design & Themes
- **13 Built-in Themes**: Office Theme, Modern Executive, Graphite Dark, Emerald Tech, Sunset Creative, Circuit Cobalt, Facet Mint, Ion Violet, and more.
- Color variants, font pairings, and one-click aspect ratio toggling between 16:9 Wide and 4:3 Standard.

### Transitions & Animations
- **12 Dynamic Transitions**: None, Fade, Push (Up, Down, Left, Right), Wipe, Split, Zoom, Flip, Curtains, and Cube.
- **Rich Animation Suite**: Entrance, emphasis, and exit animations (Fade In, Fly In, Zoom, Bounce, Pulse, Spin, Fade Out, Fly Out).
- Interactive **Animation Pane**, Animation Painter, click triggers, and duration timers.

### Presentation Mode & Recording
- **Fullscreen Slide Show**: Keyboard-driven viewer (`Arrow keys`, `F5`, `Esc`) with presenter HUD, slide counter, and transition rendering.
- **Record Suite**: Integrated slide narration recorder, screen capture, and video export.

### Import Capabilities
- **PPTX**: Native OpenXML import that opens a real PowerPoint file exactly as its author designed it — slide order, text, fonts, colours, images, tables and speaker notes are all carried over.
- **Layout & Master Inheritance**: Placeholder shapes that carry no position of their own (the way PowerPoint writes title and content placeholders) inherit their geometry and their default text size from the slide layout and, through it, from the slide master.
- **Theme Resolution**: Scheme colours (`accent1`, `tx1`, …) are read from the theme inside the file, so imported slides keep the palette they were designed with.
- **Also openable**: PDF (converted into slides), Markdown, HTML, plain text, Google Slides references and Deck Studio JSON.

### Export Capabilities
- **PPTX**: Real presentation packaging via `pptxgenjs` compatible with Microsoft PowerPoint, Keynote, and Google Slides.
- **Self-Contained HTML Presentation**: Export decks as standalone zero-dependency interactive HTML presentations.
- **Text Outline**: Slide-by-slide text and speaker notes outline export.
- **PDF**: One 16:9 page per slide, rendered at 2× slide resolution and written through the app's own save path — a native *Save as* dialog on the desktop build, a download in the browser. The file keeps the deck's name.

---

## Document Conversion Engine

Located in `conversion_service/`, this high-throughput Python/FastAPI microservice converts any document into formatted DOCX:

```
Input File (PDF, Scan, MD, HTML, ODT, RTF, LaTeX, TXT)
  │
  ├── 1. Signature & Magic-Byte Detection
  │      └── Scanned vs. Text PDF Classifier
  │
  ├── 2. Intelligent Routing Engine
  │      ├── Pandoc          ──> Markdown, HTML, LaTeX, TXT (MathML/LaTeX math)
  │      ├── LibreOffice     ──> Text PDF, ODT, RTF (Headless soffice)
  │      ├── Tesseract OCR   ──> Scanned PDF & Images (Bounding-box OCR)
  │      └── Native DOCX     ──> Passthrough validation
  │
  ├── 3. Pre & Post-Processing
  │      ├── Charset normalization & HTML sanitization
  │      ├── Heading level alignment to Word Heading 1-3
  │      └── Table reconstruction & image relinking
  │
  └── 4. Validation & Fidelity Scoring
         ├── XML structure verification & integrity checks
         └── Output DOCX + Detailed Fidelity Report
```

- **REST API**: Synchronous `/convert`, asynchronous job queue `/convert/async`, job status/download/cancellation endpoints, and interactive OpenAPI documentation at `/docs`.
- **CLI Utility**: Command-line converter script runnable via `npm run converter:cli`.

---

## What Makes Office Studio Different

| Feature | Microsoft 365 / Google Docs | Office Studio |
|---|---|---|
| **Privacy & Telemetry** | Documents stored on cloud servers; tracking enabled | **100% Local-First**; nothing leaves your machine |
| **Pricing & Accounts** | Monthly subscriptions; mandatory login | **Free & Open Source**; no account required |
| **Offline Reliability** | Degraded offline mode; sync conflicts | **Native offline architecture**; instant local load |
| **Desktop & Web** | Separate web and heavy native apps | **Single unified codebase** (React 19 + Electron 34) |
| **DOCX/PPTX Generation** | Cloud service or bulky desktop suite | **Client-side OpenXML generation** right in the browser |
| **Conversion Engine** | Opaque server conversion | **Local routed engine** with OCR and fidelity reports |
| **Revision History** | Requires cloud storage | **Local storage snapshots** with instant one-click restore |

---

## Tech Stack

```
office software/
├── Word (Frontend & Desktop)
│   ├── React 19 + TypeScript + Vite
│   ├── Electron 34 (Desktop runtime)
│   ├── docx, mammoth, jszip (DOCX OpenXML engine)
│   ├── pdfjs-dist, html2canvas, jspdf (PDF engine)
│   └── tesseract.js (Client-side fallback OCR)
├── Deck (Frontend & Desktop)
│   ├── React 19 + TypeScript + Vite
│   ├── Electron 34 (Desktop runtime)
│   ├── pptxgenjs, jszip (PPTX OpenXML engine)
│   └── Canvas / SVG (Vector inking & slide renderer)
└── Conversion Service (Backend Microservice)
    ├── Python 3.11+ / FastAPI / Uvicorn
    ├── Pandoc (Markdown, LaTeX, HTML parsing)
    ├── LibreOffice headless (PDF, ODT, RTF conversion)
    └── Tesseract OCR (Scanned document text extraction)
```

---

## Quick Start

### 1. Prerequisites
- **Node.js**: v18+ (v20+ recommended)
- **npm**: v9+
- **Python**: 3.10+ (for optional conversion service)

### 2. Install Dependencies

Install dependencies for both Word and Deck applications:

```bash
# Install Word app dependencies
npm --prefix word install

# Install Deck app dependencies
npm --prefix deck install
```

### 3. (Optional) Set Up the Conversion Service

```bash
# Create and activate Python virtual environment
python3 -m venv conversion_service/.venv

# Install Python requirements
conversion_service/.venv/bin/pip install -r conversion_service/requirements.txt
```

> **Note:** For full format routing, ensure system tools (`pandoc`, `libreoffice`, `tesseract`) are installed via `brew install pandoc tesseract libreoffice` (macOS) or `apt install pandoc tesseract-ocr libreoffice` (Linux).

---

## Running the Apps

### Web Development Servers (Browser)

Run the fast Vite development servers with hot module reloading:

```bash
# Start Word (port 5174)
npm run dev:word

# Start Deck (port 5175)
npm run dev:deck
```

### Native Desktop Apps (Electron)

Launch native desktop windows with native file dialogs and menus:

```bash
# Launch Word Desktop App
npm run word

# Launch Deck Desktop App
npm run deck
```

### Document Conversion Service

```bash
# Run the FastAPI REST server on port 8000
npm run converter:server

# Run the command-line interface
npm run converter:cli -- --input sample.pdf --output converted.docx
```

---

## Testing and Verification

Run the unified test suite across Word, Deck, and the Python Conversion Engine:

```bash
# Run all test suites
npm test
```

### Individual Test Suites

```bash
# Word: DOCX roundtrip/import, Markdown parser, PDF layout and fidelity,
# ribbon audit, table safety, native save-error handling
npm --prefix word test

# Deck: PPTX packaging, theme parity, draft persistence, native save-error
# handling, PPTX relationship path resolution
npm --prefix deck test

# Deck: End-to-end DOM slide interaction suite (launches Electron)
npm --prefix deck run test:e2e

# Conversion service: unit and regression suite (needs conversion_service/.venv,
# plus pandoc, libreoffice and tesseract for the full set)
npm run converter:test
```

### Open & Export Verification

These suites drive the real apps (Electron renderer, production bundle) and check
the two paths a user depends on most — opening a file and exporting it to PDF.
Nothing is judged by eye: the imported document is compared against the source
package, and the exported PDF is opened again and measured.

```bash
# Deck: opens the sample .pptx, checks every slide against the source package
# (text, geometry, placeholder inheritance, notes) and verifies the exported PDF
npm --prefix deck run test:open-pdf

# Word: opens a .docx and verifies the exported PDF
npm --prefix word run test:open-pdf

# Both
npm run test:open-pdf
```

### Opening files from the OS (Open With)

The packaged desktop apps register these extensions. "Open With" lists the app
for `docx`/`doc` (Word) and `pptx`/`ppt` (Deck); the other formats are
registered as the app's default handler for that type.

| App | Open With | Registered as default | Also on macOS/Linux |
| --- | --- | --- | --- |
| Word | `docx`, `doc` | `docm`, `dotx`, `dotm` | `rtf`, `txt`, `gdoc`, `pdf` (Open With) |
| Deck | `pptx`, `ppt` | `pptm`, `potx`, `potm`, `ppsx` | `odp`, `gslides`, `pdf` (Open With) |

### PDF to Word: the two options

Opening a PDF in Word always asks how it should become a Word document:

| Option | What it produces |
| --- | --- |
| **Extract the text** | The text is read from the PDF and rebuilt as tidy, editable blocks — real headings, paragraphs, lists and tables. Coloured bands stay as the background of the text that sits on them. |
| **Keep it exactly as the PDF** | Every page is reproduced as a picture of that page (≈144 DPI), with the text on top as an invisible but selectable layer. The exported Word file holds the page pictures and the text as hidden text, so the pages look identical to the PDF. |

The check drives the real app: it opens the sample PDF, picks each option, and
compares the result with the source PDF — word by word for the text, pixel by
pixel for the reproduced pages — including the exported Word file.

```bash
npm --prefix word run test:pdf-modes
```

---

## Production Builds

```bash
# Build production bundles for both Word and Deck
npm run build

# Build individual applications
npm run build:word
npm run build:deck

# Clean build artifacts, temporary caches, and scratch files
npm run clean
```

---

## Service Ports & Endpoints

| Service | Port / Path | Command | Description |
|---|---|---|---|
| **Word Web App** | Port 5174 | `npm run dev:word` | Document editor with ribbon and backstage |
| **Deck Web App** | Port 5175 | `npm run dev:deck` | Slide editor, animator, and presenter |
| **Conversion API** | Port 8000 | `npm run converter:server` | Document conversion REST microservice |
| **API Documentation** | `/docs` | — | Interactive Swagger / OpenAPI docs |

---

## Keyboard Shortcuts

### General Shortcuts
| Shortcut | Action |
|---|---|
| `Ctrl+S` / `Cmd+S` | Save document / presentation to local storage |
| `Ctrl+Z` / `Cmd+Z` | Undo last action |
| `Ctrl+Y` / `Cmd+Y` | Redo action |
| `Ctrl+C` / `Ctrl+X` / `Ctrl+V` | Standard Copy, Cut, and Paste |
| `Ctrl+F` / `Cmd+F` | Find in document |
| `Ctrl+H` / `Cmd+H` | Find and replace |
| `Ctrl+P` / `Cmd+P` | Print / Export to PDF |

### Word Shortcuts
| Shortcut | Action |
|---|---|
| `Ctrl+B` / `Cmd+B` | Toggle Bold |
| `Ctrl+I` / `Cmd+I` | Toggle Italic |
| `Ctrl+U` / `Cmd+U` | Toggle Underline |
| `Ctrl+E` / `Cmd+E` | Center align paragraph |
| `Ctrl+L` / `Cmd+L` | Left align paragraph |
| `Ctrl+R` / `Cmd+R` | Right align paragraph |
| `Ctrl+J` / `Cmd+J` | Justify paragraph |
| `Ctrl+K` / `Cmd+K` | Insert hyperlink |

### Deck Shortcuts
| Shortcut | Action |
|---|---|
| `Ctrl+M` / `Cmd+M` | Insert new slide |
| `F5` | Start slideshow from first slide |
| `Shift+F5` | Start slideshow from current slide |
| `Left Arrow` / `Page Up` | Previous slide |
| `Right Arrow` / `Page Down` / `Space` | Next slide |
| `Esc` | Exit fullscreen slideshow |
| `Delete` / `Backspace` | Delete selected shape, object, or slide |

---

## Project Structure

```
office software/
├── word/                       # Word desktop and web application
│   ├── electron/               # Electron main process and preload scripts
│   ├── public/                 # Favicons, branding assets, and icons
│   ├── src/
│   │   ├── components/         # Ribbon, document canvas, ruler, navigation, dialogs
│   │   ├── services/           # DOCX roundtrip, PDF.js, OCR, Markdown, SmartParser
│   │   ├── styles/             # Fluent UI design tokens, ribbon and theme CSS
│   │   └── types/              # Document, editor, and style interfaces
│   └── test/                   # Automated unit and integration tests
├── deck/                       # Deck presentation desktop and web application
│   ├── electron/               # Electron main process and preload scripts
│   ├── public/                 # Favicons, presentation presets, and icons
│   ├── samples/                # Sample presentation packages (.pptx and .deck.json)
│   ├── src/
│   │   ├── components/         # Slide canvas, ribbon, thumbnails, presenter, inspector
│   │   ├── services/           # PPTXgenjs export, PDF geometry, themes, inking
│   │   ├── styles/             # Fluent UI tokens, presentation theme definitions
│   │   └── types/              # Slide, animation, transition, and shape types
│   └── test/                   # Automated tests and DOM verification
├── conversion_service/         # Document conversion microservice (Python / FastAPI)
│   ├── converters/             # Format converters (Pandoc, LibreOffice, OCR)
│   ├── preprocessing/          # Charset sanitization, asset extraction
│   ├── postprocessing/         # Semantic Word heading alignment, table reconstructor
│   ├── validation/             # Integrity checking and fidelity scoring algorithms
│   ├── pipeline.py             # Conversion orchestrator
│   ├── server.py               # FastAPI REST endpoints
│   ├── cli.py                  # Command-line conversion runner
│   └── tests/                  # Unit and regression test suite
├── screenshots/                # 25 high-resolution PNG screenshots (1440x900)
│   ├── word/                   # 12 Word screenshots (home, ribbons, backstage)
│   ├── deck/                   # 13 Deck screenshots (home, ribbons, animations, backstage)
│   └── README.md               # Screenshot reference index
├── package.json                # Monorepo scripts and workflow automation
└── README.md                   # Primary project documentation
```

---

## License

This project is licensed under the MIT License — see the LICENSE file for details.
