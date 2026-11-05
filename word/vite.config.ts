import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { execFile } from 'child_process';

function pdfConverterPlugin(): Plugin {
  return {
    name: 'pdf-converter-plugin',
    configureServer(server) {
      server.middlewares.use('/api/convert-pdf', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          return res.end('Method Not Allowed');
        }

        const chunks: Buffer[] = [];
        req.on('data', chunk => chunks.push(Buffer.from(chunk)));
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

            const candidateBins = [
              path.resolve(__dirname, '../conversion_service/.venv/bin/python'),
              path.resolve(__dirname, '../conversion_service/.venv/bin/python3'),
              path.resolve(process.cwd(), '../conversion_service/.venv/bin/python'),
              path.resolve(process.cwd(), 'conversion_service/.venv/bin/python'),
              'python3',
              'python'
            ];
            const pythonBin = candidateBins.find(p => fs.existsSync(p)) || 'python3';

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

              if (!fs.existsSync(outputDocx)) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                return res.end(JSON.stringify({ error: 'Output DOCX was not generated' }));
              }

              const docxData = await fs.promises.readFile(outputDocx);
              try { await fs.promises.unlink(outputDocx); } catch (e) {}

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
              res.setHeader('Content-Disposition', 'attachment; filename="converted.docx"');
              res.end(docxData);
            });
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message }));
          }
        });
      });
    }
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
