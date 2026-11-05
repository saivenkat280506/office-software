# High-Fidelity Document Conversion Engine

Production-grade modular document conversion engine for converting multiple document formats (**PDF**, **Markdown**, **HTML**, **ODT**, **RTF**, **TXT**, **LaTeX**, and **scanned/image-based PDFs**) into accurate, well-formatted **DOCX** files with full structural fidelity reporting.

---

## Architecture Pipeline

```mermaid
graph TD
    A[Input Source] --> B[Stage 1: Input Detection]
    B -->|Magic bytes, Signatures, Text layer vs Scanned| C[Stage 2: Pre-processing]
    C -->|UTF-8 Normalize, HTML Clean & CSS Inline, Asset Extract| D[Stage 3: Conversion Routing]
    
    D -->|Markdown, HTML, LaTeX, TXT| E[Pandoc AST Engine]
    D -->|PDF text-based, ODT, RTF| F[LibreOffice Headless]
    D -->|Scanned / Image PDF| G[Tesseract OCR Engine]
    D -->|Native DOCX / DOTX| H[Passthrough Validator]
    
    F -.->|Fallback if broken / failed| E
    F -.->|PDF visual layout fallback| G
    
    E --> I[Stage 4: Post-processing / Cleanup]
    F --> I
    G --> I
    H --> I
    
    I -->|Empty Para Trimming, Heading Normalization, Image Relinking, Table Reconstruction| J[Stage 5: Validation]
    J -->|Integrity Check, Content Check, Placeholder Detection, Multi-metric Fidelity Score| K[Stage 6: Output & Report]
```

---

## Features

1. **Automatic Input Detection**:
   - Magic bytes / file signatures (e.g. `%PDF-`, `{\rtf`, ZIP manifest for DOCX vs ODT).
   - Scanned vs text-based PDF classification by checking extractable text density and embedded images.
   - Early detection and handling of password-protected PDFs.

2. **Fidelity-Optimized Routing**:
   - **Markdown, HTML, LaTeX, TXT** -> Pandoc CLI with native OMML/MathML math support (`--math-method=mathml`).
   - **PDF (text-based), ODT, RTF** -> LibreOffice headless (`soffice --headless --convert-to docx`) running in isolated user profile instances to prevent lock conflicts.
   - **Scanned PDFs** -> High-resolution rendering + Tesseract OCR with heading font-size ratio heuristics and multi-column linear reading order preservation.
   - **Native DOCX/DOTX** -> Passthrough with OpenXML validation and metadata preservation.

3. **Pre-processing**:
   - Charset detection and UTF-8 normalization (handling BOMs, Windows-1252, ISO-8859-1).
   - HTML sanitization (strips tracking pixels, `<script>`, inline event handlers) and critical CSS inliner (bold, italics, alignments, table borders).
   - PDF asset pre-extraction (extracts embedded images and fonts for re-linking).
   - LaTeX preamble normalization and formula counting.

4. **Post-processing / Cleanup**:
   - Collapses redundant consecutive empty paragraphs and removes trailing blanks.
   - Normalizes ad-hoc font-size-based headings to standard Word styles (`Heading 1`, `Heading 2`, `Heading 3`).
   - Re-links dropped source images into an extracted figures section so no media is lost.
   - Reconstructs plain text grids / pipe tables into native Word XML tables (`w:tbl`).
   - Injects source metadata (Title, Author, Subject, Keywords) into Word core properties.
   - Bidi & complex script preservation.

5. **Validation & Fidelity Scoring**:
   - Programmatically loads the resulting DOCX to ensure no XML corruption.
   - Verifies non-zero content.
   - Detects unresolved converter placeholders (e.g. `[IMAGE_NOT_LOADED]`, `Error! Reference source not found`, `NaN`, `???`).
   - Calculates weighted 0–100% Fidelity Score across text, headings, tables, images, and metadata.
   - Flags `needs_manual_review` when fidelity score is low or unresolved placeholders exist.

6. **Asynchronous Job Queue**:
   - Thread-pooled queue for background execution of slow conversions without blocking.
   - Tracks job status (`queued`, `processing`, `completed`, `failed`), progress, and cancellation.

---

## API & Usage

### 1. Python API

```python
from conversion_service import convert_document, ConversionOptions

# Convert a file
result = convert_document(
    input_source="sample.pdf",
    filename="sample.pdf",
    output_docx_path="output.docx",
    options=ConversionOptions(password="optional_pass")
)

print(f"Success: {result.success}")
print(f"Fidelity Score: {result.report.fidelity_score} / 100.0")
print(f"Method Used: {result.report.conversion_method}")
print(f"Approximations/Dropped: {result.report.approximations_or_dropped}")
```

### 2. Command Line Interface (CLI)

```bash
# Basic conversion
npm run converter:cli -- input.md output.docx

# Convert with JSON fidelity report
npm run converter:cli -- invoice.pdf --json

# Password-protected PDF
npm run converter:cli -- protected.pdf --password secret
```

### 3. FastAPI REST Service

Start the conversion service:
```bash
npm run converter:server
```

Endpoints available on port 8000:
- `GET /health`: Dependency check (Pandoc, LibreOffice, Tesseract).
- `POST /convert`: Synchronous upload, returns JSON with Base64 DOCX + Fidelity Report.
- `POST /convert/download`: Returns converted DOCX directly as a binary attachment.
- `POST /convert/async`: Enqueues background job, returns `job_id`.
- `GET /jobs/{job_id}`: Polls job status, progress, and fidelity report.
- `GET /jobs/{job_id}/download`: Downloads converted DOCX for completed job.

### 4. TypeScript Client

Import and invoke from the web or desktop Word application:
```typescript
import { convertDocumentViaEngine } from './services/documentConversionEngine';

const result = await convertDocumentViaEngine(file, file.name);
console.log(`Fidelity Score: ${result.report.fidelity_score}%`);
// result.docxBlob is ready for editor loading or local save!
```

---

## Automated Verification

Run all test suites:
```bash
npm run converter:test
```
