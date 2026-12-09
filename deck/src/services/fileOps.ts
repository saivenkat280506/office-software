export async function saveBlobToFile(
  blob: Blob,
  suggestedName: string,
  acceptDescription: string = 'Document File',
  acceptExt: string = '.docx'
): Promise<void> {
  // Store reference on window for direct verification & desktop output
  if (typeof window !== 'undefined') {
    (window as any).__lastExportedBlob = blob;
    (window as any).__lastExportedName = suggestedName;
    (window as any).__lastExportedTime = Date.now();
  }

  // Desktop app: the main process owns the file system. It asks for the
  // location with a native dialog and writes the bytes itself.
  const electronAPI = typeof window !== 'undefined' ? (window as any).electronAPI : null;
  if (electronAPI && typeof electronAPI.saveFile === 'function') {
    let result: any = null;
    try {
      const data = new Uint8Array(await blob.arrayBuffer());
      result = await electronAPI.saveFile({ name: suggestedName, data });
    } catch (err) {
      console.warn('Native file save failed, falling back to download', err);
    }
    if (result && (result.saved || result.canceled)) return;
    // The main process reported a real write failure (disk full, read-only
    // folder, ...). Show it instead of opening a second save prompt.
    if (result && result.error) {
      const message = `Could not save ${suggestedName}: ${result.error}`;
      if (typeof window.alert === 'function') window.alert(message);
      throw new Error(message);
    }
  }

  // Check for native File System Access API
  if ('showSaveFilePicker' in window && !(window as any).__FORCE_DOWNLOAD__) {
    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName,
        types: [
          {
            description: acceptDescription,
            accept: {
              [blob.type || 'application/octet-stream']: [acceptExt]
            }
          }
        ]
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    } catch (err: any) {
      if (err.name === 'AbortError') return; // User cancelled
      console.warn('Native file save picker failed, falling back to download', err);
    }
  }

  // Fallback download
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = suggestedName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // The download keeps reading from this URL, so it may only be released once
  // the transfer is done. One second was not enough for a multi-megabyte
  // export: the download was cut off and the file stayed under a generated
  // name in the download folder.
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function promptOpenFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';

    input.onchange = (e: any) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        resolve(files[0]);
      } else {
        resolve(null);
      }
      document.body.removeChild(input);
    };

    input.oncancel = () => {
      resolve(null);
      document.body.removeChild(input);
    };

    document.body.appendChild(input);
    input.click();
  });
}
