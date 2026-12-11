/**
 * Builds the placeholder document shown for a Google Docs shortcut (.gdoc).
 *
 * The .gdoc file is untrusted JSON: its doc_id and url end up in HTML that the
 * editor renders with innerHTML, so both are escaped and only http(s) links
 * are kept (a javascript: url would otherwise run in the app on click).
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHttpUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

export function buildGdocReference(text: string, fallbackTitle: string): { title: string; url: string; html: string } {
  let title = fallbackTitle;
  let url = '';
  try {
    const parsed = JSON.parse(text);
    url = safeHttpUrl(parsed?.url);
    if (typeof parsed?.doc_id === 'string' && parsed.doc_id) title = parsed.doc_id;
  } catch {
    // Not JSON: keep the file name as the title and no link.
  }
  const safeTitle = escapeHtml(title);
  const link = url
    ? `<a href="${escapeHtml(url)}" target="_blank" rel="noreferrer">${escapeHtml(url)}</a>`
    : 'Online Document';
  const html = `<h2>${safeTitle}</h2><p><strong>Google Docs reference:</strong> ${link}</p><p>Document loaded from Google Drive / Google Doc link.</p>`;
  return { title, url, html };
}
