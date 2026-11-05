/**
 * Stage 5: Local OCR & Text Recovery
 * Runs local offline Optical Character Recognition (OCR) on scanned pages or image regions.
 * Uses local system Tesseract when available, or tesseract.js WebAssembly worker.
 */
import { createWorker } from 'tesseract.js';
import { PdfParagraph, Rect } from './types';

export interface OcrResult {
  text: string;
  confidence: number;
  paragraphs: PdfParagraph[];
  warnings: string[];
}

/**
 * Checks if local Tesseract engine is available.
 */
export async function isLocalOcrAvailable(): Promise<boolean> {
  // Check if running in Node / Electron environment with child_process
  if (typeof process !== 'undefined' && process.versions && process.versions.node) {
    try {
      const fs = await import(/* @vite-ignore */ 'fs');
      if (fs.existsSync('/opt/homebrew/bin/tesseract') || fs.existsSync('/usr/local/bin/tesseract')) {
        return true;
      }
      const { execSync } = await import(/* @vite-ignore */ 'child_process');
      const envPath = `${process.env.PATH || ''}:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin`;
      execSync('tesseract --version', { stdio: 'ignore', env: { ...process.env, PATH: envPath } });
      return true;
    } catch {
      // CLI not in PATH, will use tesseract.js
    }
  }
  return true; // tesseract.js is bundled
}

/**
 * Runs OCR on an image data URL or canvas buffer completely locally.
 */
export async function performLocalOcr(
  imageDataUrl: string,
  language: string = 'eng',
  pageWidthPt: number = 612,
  pageHeightPt: number = 792,
  signal?: AbortSignal
): Promise<OcrResult> {
  if (signal?.aborted) {
    throw new Error('OCR process aborted by user.');
  }

  const warnings: string[] = [];

  // Try CLI execution first if in Electron / Node for maximum speed
  if (typeof process !== 'undefined' && process.versions && process.versions.node) {
    try {
      const fs = await import(/* @vite-ignore */ 'fs');
      const path = await import(/* @vite-ignore */ 'path');
      const os = await import(/* @vite-ignore */ 'os');
      const { execFile } = await import(/* @vite-ignore */ 'child_process');

      const matches = imageDataUrl.match(/^data:image\/([A-Za-z]+);base64,(.+)$/);
      if (matches) {
        const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
        const buffer = Buffer.from(matches[2], 'base64');
        const tmpImgPath = path.join(os.tmpdir(), `ocr_input_${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`);
        const tmpOutBase = path.join(os.tmpdir(), `ocr_out_${Date.now()}_${Math.random().toString(36).substring(7)}`);
        fs.writeFileSync(tmpImgPath, buffer);

        const envPath = `${process.env.PATH || ''}:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin`;
        const tesseractBinary = fs.existsSync('/opt/homebrew/bin/tesseract')
          ? '/opt/homebrew/bin/tesseract'
          : (fs.existsSync('/usr/local/bin/tesseract') ? '/usr/local/bin/tesseract' : 'tesseract');

        const ocrText = await new Promise<string>((resolve, reject) => {
          if (signal?.aborted) {
            try { fs.unlinkSync(tmpImgPath); } catch {}
            return reject(new Error('OCR process aborted by user.'));
          }

          execFile(
            tesseractBinary,
            [tmpImgPath, tmpOutBase, '-l', language],
            { env: { ...process.env, PATH: envPath } },
            (err) => {
              try { fs.unlinkSync(tmpImgPath); } catch {}
              if (err) return reject(err);
              try {
                const resultFile = `${tmpOutBase}.txt`;
                const text = fs.readFileSync(resultFile, 'utf8');
                fs.unlinkSync(resultFile);
                resolve(text);
              } catch (readErr) {
                reject(readErr);
              }
            }
          );
        });

        const rawLines = ocrText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        const paragraphs: PdfParagraph[] = [];

        let currentLines: string[] = [];
        const flushParagraph = () => {
          if (currentLines.length === 0) return;
          const paraText = currentLines.join(' ');
          paragraphs.push({
            type: 'p',
            bbox: { x: 54, y: 54, width: pageWidthPt - 108, height: 24 },
            lines: [{
              bbox: { x: 54, y: 54, width: pageWidthPt - 108, height: 24 },
              spans: [{
                text: paraText,
                bbox: { x: 54, y: 54, width: pageWidthPt - 108, height: 24 },
                fontSize: 12,
                fontFamily: 'Arial, sans-serif',
                fontWeight: 'normal',
                fontStyle: 'normal',
                color: '#111111',
                baselineY: 54
              }],
              text: paraText
            }],
            text: paraText,
            align: 'left',
            fontSize: 12,
            fontWeight: 'normal',
            fontStyle: 'normal',
            fontFamily: 'Arial, sans-serif',
            color: '#111111'
          });
          currentLines = [];
        };

        for (const line of rawLines) {
          if (line.length === 0) {
            flushParagraph();
          } else {
            currentLines.push(line);
          }
        }
        flushParagraph();

        return {
          text: ocrText.trim(),
          confidence: 90,
          paragraphs,
          warnings
        };
      }
    } catch (cliErr) {
      warnings.push(`Local CLI OCR failed, falling back to WebAssembly: ${cliErr}`);
    }
  }

  // Fallback: pure tesseract.js worker
  try {
    const worker = await createWorker(language);
    if (signal?.aborted) {
      await worker.terminate();
      throw new Error('OCR process aborted by user.');
    }

    const ret = await worker.recognize(imageDataUrl);
    await worker.terminate();

    const confidence = ret.data.confidence;
    if (confidence < 60) {
      warnings.push(`Low OCR confidence (${Math.round(confidence)}%). Some characters may need manual review.`);
    }

    const text = ret.data.text.trim();
    const paragraphs: PdfParagraph[] = [];

    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    for (const line of lines) {
      paragraphs.push({
        type: 'p',
        bbox: { x: 54, y: 54, width: pageWidthPt - 108, height: 24 },
        lines: [{
          bbox: { x: 54, y: 54, width: pageWidthPt - 108, height: 24 },
          spans: [{
            text: line,
            bbox: { x: 54, y: 54, width: pageWidthPt - 108, height: 24 },
            fontSize: 12,
            fontFamily: 'Arial, sans-serif',
            fontWeight: 'normal',
            fontStyle: 'normal',
            color: '#111111',
            baselineY: 54
          }],
          text: line
        }],
        text: line,
        align: 'left',
        fontSize: 12,
        fontWeight: 'normal',
        fontStyle: 'normal',
        fontFamily: 'Arial, sans-serif',
        color: '#111111'
      });
    }

    return {
      text,
      confidence,
      paragraphs,
      warnings
    };
  } catch (wasmErr: any) {
    throw new Error(`OCR processing failed: ${wasmErr?.message || wasmErr}`);
  }
}
