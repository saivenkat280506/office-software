const fs = require('fs');
const path = require('path');
const { dialog } = require('electron');

/**
 * Registers the handler that writes an exported file to disk.
 *
 * The renderer cannot save files itself: a browser download inside Electron
 * lands in the download folder under a generated name, or not at all, so the
 * export would end up as an unnamed file. The desktop app asks for the
 * location with a native dialog and writes the bytes itself.
 *
 * Setting OFFICE_STUDIO_EXPORT_DIR writes the file into that folder without
 * asking, which is how the automated checks capture the result.
 */
function registerSaveFileHandler(ipcMain, getWindow) {
  ipcMain.handle('save-file', async (_event, payload) => {
    try {
      const name = path.basename(String((payload && payload.name) || 'export'));
      const ext = path.extname(name).toLowerCase();
      const filters = ext === '.pdf'
        ? [{ name: 'PDF Document', extensions: ['pdf'] }]
        : ext === '.docx'
          ? [{ name: 'Microsoft Word Document', extensions: ['docx'] }]
          : ext === '.pptx'
            ? [{ name: 'Microsoft PowerPoint Presentation', extensions: ['pptx'] }]
            : [{ name: 'File', extensions: [ext.slice(1) || '*'] }];

      const autoDir = process.env.OFFICE_STUDIO_EXPORT_DIR;
      let filePath = null;
      let canceled = false;

      if (autoDir) {
        fs.mkdirSync(autoDir, { recursive: true });
        filePath = path.join(autoDir, name);
      } else {
        const window = typeof getWindow === 'function' ? getWindow() : null;
        const result = await dialog.showSaveDialog(window || undefined, {
          title: 'Save Export',
          defaultPath: name,
          filters
        });
        canceled = result.canceled;
        filePath = result.filePath;
      }

      if (canceled || !filePath) return { saved: false, canceled: true };

      const bytes = payload.data;
      const buffer = Buffer.from(bytes.buffer || bytes, bytes.byteOffset || 0, bytes.byteLength || bytes.length);
      // Write to a sibling temp file and rename it into place, so a failed
      // write (disk full, permissions) never truncates the user's existing file.
      const tempPath = path.join(path.dirname(filePath), `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`);
      try {
        fs.writeFileSync(tempPath, buffer);
        fs.renameSync(tempPath, filePath);
      } catch (writeErr) {
        try { fs.unlinkSync(tempPath); } catch { /* temp file may not exist */ }
        throw writeErr;
      }
      console.log('Saved export:', filePath, `(${buffer.length} bytes)`);
      return { saved: true, path: filePath };
    } catch (err) {
      console.error('Failed to save exported file', err);
      return { saved: false, error: String(err && err.message ? err.message : err) };
    }
  });
}

module.exports = { registerSaveFileHandler };
