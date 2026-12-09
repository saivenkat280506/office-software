const { app, BrowserWindow, ipcMain } = require('electron');
const { registerSaveFileHandler } = require('./save-file.cjs');
const path = require('path');
const fs = require('fs');

app.name = 'Word';
app.setPath('userData', path.join(app.getPath('appData'), 'WordStudio'));

let mainWindow = null;
let fileToOpen = null;
let isQuitting = false;

const SUPPORTED_WORD_EXTENSIONS = [
  '.docx',
  '.doc',
  '.docm',
  '.dotx',
  '.dotm',
  '.gdoc',
  '.rtf',
  '.txt',
  '.md',
  '.markdown',
  '.html',
  '.htm',
  '.pdf',
  '.json'
];

function parseCandidatePath(candidate) {
  if (!candidate || typeof candidate !== 'string') return null;
  if (candidate.startsWith('-')) return null; // skip flags like -psn_0_xxxx

  let cleaned = candidate.trim();
  if (cleaned.startsWith('file://')) {
    try {
      cleaned = decodeURIComponent(new URL(cleaned).pathname);
    } catch (e) {
      cleaned = cleaned.replace(/^file:\/\//, '');
    }
  }

  // Remove surrounding quotes if any
  cleaned = cleaned.replace(/^["']|["']$/g, '');

  try {
    const resolved = path.resolve(cleaned);
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      const ext = path.extname(resolved).toLowerCase();
      if (SUPPORTED_WORD_EXTENSIONS.includes(ext)) {
        return resolved;
      }
    }
  } catch (err) {
    // ignore filesystem errors
  }
  return null;
}

function findFileInArgs(argvList = process.argv) {
  const args = argvList.slice(1);
  for (const arg of args) {
    const parsed = parseCandidatePath(arg);
    if (parsed) return parsed;
  }
  return null;
}

// Check initial process.argv on startup
const initialFile = findFileInArgs();
if (initialFile) {
  fileToOpen = initialFile;
}

// Single instance lock to prevent duplicate windows when opening via "Open With"
const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, commandLine) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
    const targetFile = findFileInArgs(commandLine);
    if (targetFile) {
      fileToOpen = targetFile;
      notifyFileOpened(targetFile);
    }
  });
}

function notifyFileOpened(filePath) {
  if (!mainWindow || !mainWindow.webContents) return;
  try {
    const ext = path.extname(filePath).toLowerCase();
    const name = path.basename(filePath);
    const buffer = fs.readFileSync(filePath);
    mainWindow.webContents.send('file-opened', {
      name,
      path: filePath,
      base64: buffer.toString('base64'),
      ext
    });
  } catch (err) {
    console.error('Failed to notify renderer of opened file', err);
  }
}

app.on('open-file', (event, filePath) => {
  event.preventDefault();
  const resolved = parseCandidatePath(filePath);
  if (!resolved) return;
  fileToOpen = resolved;

  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    notifyFileOpened(resolved);
  }
});

function createWindow() {
  const iconPath = path.join(__dirname, '../public/word-icon-rounded.png');

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: 'Word',
    icon: iconPath,
    backgroundColor: '#f3f2f1',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs')
    }
  });

  if (process.platform === 'darwin' && app.dock) {
    try {
      const isInsideAppBundle = process.execPath.includes('.app/Contents/MacOS');
      if (!isInsideAppBundle) {
        app.dock.setIcon(iconPath);
      }
    } catch (e) {
      // Ignore if icon format not supported
    }
  }

  const devUrl = 'http://localhost:5174';
  const prodPath = path.join(__dirname, '../dist/index.html');

  const http = require('http');
  const req = http.get(devUrl, (_res) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.loadURL(devUrl);
    }
  });
  req.on('error', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.loadFile(prodPath);
    }
  });
  req.setTimeout(300, () => {
    req.destroy();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.loadFile(prodPath);
    }
  });

  mainWindow.webContents.on('did-fail-load', (_event, _code, _desc, validatedURL) => {
    if (validatedURL && validatedURL.startsWith('http://localhost') && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.loadFile(prodPath);
    }
  });

  mainWindow.webContents.on('did-finish-load', () => {
    const target = fileToOpen || findFileInArgs();
    if (target) {
      notifyFileOpened(target);
    }
  });

  if (process.env.ELECTRON_TEST === 'true') {
    mainWindow.webContents.on('did-finish-load', () => {
      console.log('WORD_ELECTRON_LOADED_SUCCESSFULLY');
      isQuitting = true;
      setTimeout(() => app.quit(), 500);
    });
  }

  mainWindow.on('close', (e) => {
    if (isQuitting) return;
    e.preventDefault();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('app-close-requested');
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('before-quit', (e) => {
  if (!isQuitting && mainWindow && !mainWindow.isDestroyed()) {
    e.preventDefault();
    mainWindow.webContents.send('app-close-requested');
  }
});

// Window control IPC handlers
ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-maximize', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on('window-close', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.close();
  }
});

ipcMain.on('window-force-close', () => {
  isQuitting = true;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.close();
  } else {
    // Window already gone (e.g. quit initiated twice) - finish quitting now.
    app.quit();
  }
});

ipcMain.handle('window-is-maximized', () => {
  return mainWindow ? mainWindow.isMaximized() : false;
});

registerSaveFileHandler(ipcMain, () => mainWindow);

ipcMain.handle('get-opened-file', () => {
  const target = fileToOpen || findFileInArgs();
  if (target && fs.existsSync(target)) {
    try {
      const ext = path.extname(target).toLowerCase();
      const name = path.basename(target);
      const buffer = fs.readFileSync(target);
      return {
        name,
        path: target,
        base64: buffer.toString('base64'),
        ext
      };
    } catch (e) {
      return null;
    }
  }
  return null;
});

ipcMain.handle('convert-pdf-to-docx', async (_event, payload) => {
  try {
    const { base64, filename } = payload || {};
    if (!base64) throw new Error('No base64 data provided');
    const os = require('os');
    const { execFile } = require('child_process');
    const tempDir = os.tmpdir();
    const inputPdf = path.join(tempDir, `electron_in_${Date.now()}_${path.basename(filename || 'doc.pdf')}`);
    const outputDocx = path.join(tempDir, `electron_out_${Date.now()}_${path.basename(filename || 'doc.pdf').replace(/\.[^/.]+$/, '')}.docx`);

    fs.writeFileSync(inputPdf, Buffer.from(base64, 'base64'));

    const candidateBins = [
      path.resolve(__dirname, '../../conversion_service/.venv/bin/python'),
      path.resolve(__dirname, '../../conversion_service/.venv/bin/python3'),
      'python3',
      'python'
    ];
    const pythonBin = candidateBins.find(p => fs.existsSync(p)) || 'python3';
    const candidateScripts = [
      path.resolve(__dirname, '../../conversion_service/convert_pdf_to_docx.py'),
      path.resolve(process.cwd(), 'conversion_service/convert_pdf_to_docx.py')
    ];
    const scriptPath = candidateScripts.find(p => fs.existsSync(p)) || candidateScripts[0];

    return await new Promise((resolve, reject) => {
      execFile(pythonBin, [scriptPath, inputPdf, outputDocx], { maxBuffer: 50 * 1024 * 1024 }, (error, stdout, stderr) => {
        try { fs.unlinkSync(inputPdf); } catch (e) {}
        if (error) {
          console.error('Electron PDF to DOCX conversion failed:', stderr || stdout || error.message);
          return reject(new Error(stderr || stdout || error.message));
        }
        if (!fs.existsSync(outputDocx)) {
          return reject(new Error('DOCX output file was not generated'));
        }
        const docxBuffer = fs.readFileSync(outputDocx);
        try { fs.unlinkSync(outputDocx); } catch (e) {}
        resolve({
          success: true,
          docxBase64: docxBuffer.toString('base64'),
          filename: path.basename(outputDocx)
        });
      });
    });
  } catch (err) {
    console.error('convert-pdf-to-docx error:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('convert-rtf-to-docx', async (_event, payload) => {
  try {
    const { base64, filename } = payload || {};
    if (!base64) throw new Error('No base64 data provided');
    const os = require('os');
    const { execFile } = require('child_process');
    const tempDir = os.tmpdir();
    const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const inputRtf = path.join(tempDir, `electron_in_${stamp}.rtf`);
    const outputDocx = path.join(tempDir, `electron_out_${stamp}.docx`);

    fs.writeFileSync(inputRtf, Buffer.from(base64, 'base64'));

    const candidateBins = [
      path.resolve(__dirname, '../../conversion_service/.venv/bin/python'),
      path.resolve(__dirname, '../../conversion_service/.venv/bin/python3'),
      'python3',
      'python'
    ];
    const pythonBin = candidateBins.find(p => fs.existsSync(p)) || 'python3';
    const repoRoot = path.resolve(__dirname, '../..');

    return await new Promise((resolve, reject) => {
      execFile(
        pythonBin,
        ['-m', 'conversion_service.cli', inputRtf, outputDocx],
        { cwd: repoRoot, maxBuffer: 50 * 1024 * 1024 },
        (error, stdout, stderr) => {
          try { fs.unlinkSync(inputRtf); } catch (e) {}
          if (error) {
            console.error('Electron RTF to DOCX conversion failed:', stderr || stdout || error.message);
            return reject(new Error(stderr || stdout || error.message));
          }
          if (!fs.existsSync(outputDocx)) {
            return reject(new Error('DOCX output file was not generated'));
          }
          const docxBuffer = fs.readFileSync(outputDocx);
          try { fs.unlinkSync(outputDocx); } catch (e) {}
          resolve({
            success: true,
            docxBase64: docxBuffer.toString('base64'),
            filename: path.basename(outputDocx)
          });
        }
      );
    });
  } catch (err) {
    console.error('convert-rtf-to-docx error:', err);
    return { success: false, error: err.message };
  }
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // On macOS a plain window close normally keeps the app alive, but once the
  // renderer confirmed a close/quit request (isQuitting) the quit sequence
  // that was cancelled by before-quit must be restarted here - otherwise the
  // process lingers forever with no window ("app will not close").
  if (process.platform !== 'darwin' || isQuitting) {
    app.quit();
  }
});
