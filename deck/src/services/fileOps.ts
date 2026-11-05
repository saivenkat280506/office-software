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
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
