import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { execFile } from 'child_process';

function pdfConverterPlugin(): Plugin {
  const registerConversionRoutes = (server: any) => {
      const repoRoot = path.resolve(__dirname, '..');

      const findPython = (): string => {
        const candidateBins = [
          path.resolve(repoRoot, 'conversion_service/.venv/bin/python'),
          path.resolve(repoRoot, 'conversion_service/.venv/bin/python3'),
          path.resolve(process.cwd(), '../conversion_service/.venv/bin/python'),
          path.resolve(process.cwd(), 'conversion_service/.venv/bin/python'),
          'python3',
          'python'
        ];
        return candidateBins.find(p => fs.existsSync(p)) || 'python3';
      };

      const readBody = (req: any): Promise<Buffer> => new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
        req.on('end', () => resolve(Buffer.concat(chunks)));
        req.on('error', reject);
      });

      const sendDocx = (res: any, docxPath: string) => {
        if (!fs.existsSync(docxPath)) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({ error: 'Output DOCX was not generated' }));
        }
        const docxData = fs.readFileSync(docxPath);
        try { fs.unlinkSync(docxPath); } catch (e) {}
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', 'attachment; filename="converted.docx"');
        res.end(docxData);
      };

      // PDF -> DOCX through pdf2docx (the desktop/server DOCX flow path).
      server.middlewares.use('/api/convert-pdf', (req: any, res: any) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          return res.end('Method Not Allowed');
        }

        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
        req.on('end', async () => {
          try {
            const pdfBuffer = Buffer.concat(chunks);
            if (pdfBuffer.length === 0) {
              res.statusCode = 400;
              return res.end(JSON.stringify({ error: 'Empty PDF payload' }));
            }

            const tempDir = os.tmpdir();
            const inputPdf = path.join(tempDir, `vite_in_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.pdf`);
            const outputDocx = path.join(tempDir, `vite_out_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.docx`);

            await fs.promises.writeFile(inputPdf, pdfBuffer);

            const pythonBin = findPython();

            const scriptCandidates = [
              path.resolve(__dirname, '../conversion_service/convert_pdf_to_docx.py'),
              path.resolve(process.cwd(), '../conversion_service/convert_pdf_to_docx.py'),
              path.resolve(process.cwd(), 'conversion_service/convert_pdf_to_docx.py')
            ];
            const scriptPath = scriptCandidates.find(p => fs.existsSync(p)) || scriptCandidates[0];

            execFile(pythonBin, [scriptPath, inputPdf, outputDocx], { maxBuffer: 50 * 1024 * 1024 }, async (error, stdout, stderr) => {
              try { await fs.promises.unlink(inputPdf); } catch (e) {}
              if (error) {
                console.error('Vite PDF to DOCX conversion error:', stderr || stdout || error.message);
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                return res.end(JSON.stringify({ error: stderr || stdout || error.message }));
              }

              sendDocx(res, outputDocx);
            });
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message }));
          }
        });
      });

      // RTF -> DOCX through the conversion service, whose native RTF parser
      // keeps the paragraph alignment (\qc, \qr, \qj) that a plain text import
      // would throw away.
      server.middlewares.use('/api/convert-rtf', (req: any, res: any) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          return res.end('Method Not Allowed');
        }

        readBody(req).then(async (rtfBuffer) => {
          try {
            if (rtfBuffer.length === 0) {
              res.statusCode = 400;
              return res.end(JSON.stringify({ error: 'Empty RTF payload' }));
            }

            const tempDir = os.tmpdir();
            const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            const inputRtf = path.join(tempDir, `vite_in_${stamp}.rtf`);
            const outputDocx = path.join(tempDir, `vite_out_${stamp}.docx`);

            await fs.promises.writeFile(inputRtf, rtfBuffer);

            execFile(
              findPython(),
              ['-m', 'conversion_service.cli', inputRtf, outputDocx],
              { cwd: repoRoot, maxBuffer: 50 * 1024 * 1024 },
              async (error, stdout, stderr) => {
                try { await fs.promises.unlink(inputRtf); } catch (e) {}
                if (error) {
                  console.error('Vite RTF to DOCX conversion error:', stderr || stdout || error.message);
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json');
                  return res.end(JSON.stringify({ error: stderr || stdout || error.message }));
                }
                sendDocx(res, outputDocx);
              }
            );
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message }));
          }
        }).catch((err: any) => {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err.message }));
        });
      });
  };

  return {
    name: 'pdf-converter-plugin',
    configureServer: registerConversionRoutes,
    // The preview server hosts the production build, so it needs the same
    // conversion endpoints as the dev server.
    configurePreviewServer: registerConversionRoutes
  };
}

export default defineConfig({
  plugins: [react(), pdfConverterPlugin()],
  base: './',
  server: {
    port: 5174,
    open: false
  }
});
