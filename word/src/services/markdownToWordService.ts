export interface ConvertedMarkdownDocument {
  title: string;
  html: string;
  rawText: string;
  wordCount: number;
  metadata?: Record<string, string>;
  header?: { enabled: boolean; text?: string; align?: 'left' | 'center' | 'right' | 'split'; showPageNumber?: boolean };
  footer?: { enabled: boolean; text?: string; align?: 'left' | 'center' | 'right' | 'split'; showPageNumber?: boolean };
  settings?: any;
}

/**
 * Converts Markdown (.md, .markdown) content into professional, beautifully styled Word HTML.
 * Supports:
 * - YAML frontmatter (title, author, date, header, footer)
 * - Headings (H1 to H6) with hierarchy styling
 * - GitHub-flavored Markdown (GFM) tables with column alignment
 * - Unordered, ordered, and task checkbox lists
 * - Blockquotes and callout alert boxes (NOTE, TIP, IMPORTANT, WARNING, CAUTION)
 * - Code blocks with syntax containers, language badges, and monospace styling
 * - Inline formatting (bold, italic, strikethrough, inline code, links, images)
 * - Page breaks via '---' or '***' horizontal rules
 */
export async function convertMarkdownToWord(file: File): Promise<ConvertedMarkdownDocument> {
  const content = await file.text();
  const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, '');
  return parseMarkdownString(content, fileNameWithoutExt);
}

export function parseMarkdownString(content: string, defaultTitle: string): ConvertedMarkdownDocument {
  let text = content.replace(/\r\n/g, '\n');
  const metadata: Record<string, string> = {};

  // 1. Extract YAML Frontmatter if present
  if (text.startsWith('---')) {
    const endFm = text.indexOf('\n---', 3);
    if (endFm !== -1) {
      const fmContent = text.slice(3, endFm).trim();
      text = text.slice(endFm + 4).trimStart();
      fmContent.split('\n').forEach(line => {
        const colonIdx = line.indexOf(':');
        if (colonIdx !== -1) {
          const key = line.slice(0, colonIdx).trim().toLowerCase();
          const val = line.slice(colonIdx + 1).trim().replace(/^['"]|['"]$/g, '');
          metadata[key] = val;
        }
      });
    }
  }

  const title = metadata.title || defaultTitle;
  const lines = text.split('\n');
  let html = '';
  let fullRawText = '';

  let inList: 'ul' | 'ol' | null = null;
  let inCodeBlock = false;
  let codeBlockLang = '';
  let codeBlockLines: string[] = [];
  let inBlockquote = false;
  let blockquoteLines: string[] = [];
  let tableLines: string[] = [];

  const closeList = () => {
    if (inList) {
      html += inList === 'ul' ? '</ul>' : '</ol>';
      inList = null;
    }
  };

  const flushCodeBlock = () => {
    if (inCodeBlock) {
      const codeText = codeBlockLines.join('\n');
      const escaped = escapeHtml(codeText);
      const langBadge = codeBlockLang ? `<div style="position: absolute; top: 6px; right: 10px; font-size: 7.5pt; text-transform: uppercase; color: #94a3b8; font-family: monospace; letter-spacing: 0.5px;">${codeBlockLang}</div>` : '';
      html += `<div style="position: relative; background: #0f172a; color: #e2e8f0; border-radius: 6px; padding: 12pt 14pt; margin: 12pt 0; font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 9pt; line-height: 1.5; overflow-x: auto; box-shadow: 0 2px 6px rgba(0,0,0,0.15);">${langBadge}<pre style="margin: 0; white-space: pre-wrap; word-break: break-all;"><code>${escaped}</code></pre></div>`;
      fullRawText += ' ' + codeText;
      inCodeBlock = false;
      codeBlockLang = '';
      codeBlockLines = [];
    }
  };

  const flushBlockquote = () => {
    if (inBlockquote) {
      const quoteText = blockquoteLines.join(' ');
      // Detect callout styles: [!NOTE], [!TIP], [!IMPORTANT], [!WARNING], [!CAUTION]
      let borderCol = '#0f6cbd';
      let bgCol = '#f0f9ff';
      let icon = 'ℹ️';
      let titleTag = '';

      if (/^\[!(NOTE|INFO)\]/i.test(quoteText)) {
        borderCol = '#0284c7';
        bgCol = '#f0f9ff';
        icon = 'ℹ️';
        titleTag = 'Note';
      } else if (/^\[!TIP\]/i.test(quoteText)) {
        borderCol = '#059669';
        bgCol = '#ecfdf5';
        icon = '💡';
        titleTag = 'Tip';
      } else if (/^\[!IMPORTANT\]/i.test(quoteText)) {
        borderCol = '#7c3aed';
        bgCol = '#f5f3ff';
        icon = '📌';
        titleTag = 'Important';
      } else if (/^\[!WARNING\]/i.test(quoteText)) {
        borderCol = '#d97706';
        bgCol = '#fffbeb';
        icon = '⚠️';
        titleTag = 'Warning';
      } else if (/^\[!CAUTION\]/i.test(quoteText)) {
        borderCol = '#dc2626';
        bgCol = '#fef2f2';
        icon = '🛑';
        titleTag = 'Caution';
      }

      const cleanQuote = quoteText.replace(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|INFO)\]\s*/i, '');
      const renderedInner = parseInlineMarkdown(cleanQuote);

      if (titleTag) {
        html += `<div style="border-left: 4px solid ${borderCol}; background-color: ${bgCol}; padding: 10pt 14pt; margin: 12pt 0; border-radius: 0 6px 6px 0; font-size: 9.5pt; line-height: 1.5; color: #1e293b;"><div style="font-weight: 700; color: ${borderCol}; margin-bottom: 4pt; font-size: 9pt; display: flex; align-items: center; gap: 4px;"><span>${icon}</span> <span>${titleTag}</span></div><div>${renderedInner}</div></div>`;
      } else {
        html += `<blockquote style="border-left: 4px solid #94a3b8; background-color: #f8fafc; padding: 8pt 14pt; margin: 12pt 0; font-style: italic; color: #475569; font-size: 10pt; line-height: 1.55; border-radius: 0 4px 4px 0;">${renderedInner}</blockquote>`;
      }

      fullRawText += ' ' + cleanQuote;
      inBlockquote = false;
      blockquoteLines = [];
    }
  };

  const flushTable = () => {
    if (tableLines.length >= 2) {
      html += renderMarkdownTable(tableLines);
      tableLines.forEach(l => fullRawText += ' ' + l.replace(/\|/g, ' '));
      tableLines = [];
    } else if (tableLines.length === 1) {
      const line = tableLines[0];
      tableLines = [];
      html += `<p style="font-size: 10.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 10pt 0;">${parseInlineMarkdown(line)}</p>`;
      fullRawText += ' ' + line;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    // 1. Code blocks toggle
    if (line.startsWith('```') || line.startsWith('~~~')) {
      if (inCodeBlock) {
        flushCodeBlock();
      } else {
        closeList();
        flushBlockquote();
        flushTable();
        inCodeBlock = true;
        codeBlockLang = line.slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockLines.push(rawLine);
      continue;
    }

    // 2. Table lines (contain '|')
    if (line.startsWith('|') && line.endsWith('|')) {
      closeList();
      flushBlockquote();
      tableLines.push(line);
      continue;
    } else if (tableLines.length > 0) {
      flushTable();
    }

    // 3. Blockquotes (starts with '>')
    if (line.startsWith('>')) {
      closeList();
      inBlockquote = true;
      blockquoteLines.push(line.replace(/^>\s*/, ''));
      continue;
    } else if (inBlockquote) {
      if (line === '') {
        flushBlockquote();
      } else {
        blockquoteLines.push(line);
        continue;
      }
    }

    // 4. Horizontal Rule / Page Break ('---', '***', '___')
    if (/^(\-{3,}|\*{3,}|_{3,})$/.test(line)) {
      closeList();
      flushBlockquote();
      flushTable();
      html += '<div class="office-page-break" style="page-break-after: always; display: none;"></div>';
      continue;
    }

    // Blank line
    if (!line) {
      closeList();
      flushBlockquote();
      flushTable();
      continue;
    }

    // 5. Headings (# H1 to ###### H6)
    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      closeList();
      flushBlockquote();
      flushTable();
      const level = headingMatch[1].length;
      const headingText = headingMatch[2].trim();
      const parsedText = parseInlineMarkdown(headingText);
      fullRawText += ' ' + headingText;

      switch (level) {
        case 1:
          html += `<h1 style="font-size: 22pt; font-weight: 800; color: #0f172a; margin: 18pt 0 8pt 0; line-height: 1.2; letter-spacing: -0.4px;">${parsedText}</h1>`;
          break;
        case 2:
          html += `<h2 style="font-size: 15pt; font-weight: 700; color: #0f6cbd; margin: 16pt 0 6pt 0; line-height: 1.25;">${parsedText}</h2>`;
          break;
        case 3:
          html += `<h3 style="font-size: 12.5pt; font-weight: 700; color: #0f172a; margin: 12pt 0 4pt 0; line-height: 1.3;">${parsedText}</h3>`;
          break;
        case 4:
          html += `<h4 style="font-size: 11pt; font-weight: 700; color: #334155; margin: 10pt 0 3pt 0; line-height: 1.35;">${parsedText}</h4>`;
          break;
        default:
          html += `<h5 style="font-size: 10pt; font-weight: 600; color: #475569; margin: 8pt 0 2pt 0; line-height: 1.4;">${parsedText}</h5>`;
          break;
      }
      continue;
    }

    // 6. Lists
    // Unordered list item
    const ulMatch = line.match(/^([*\-+])\s+(.*)$/);
    if (ulMatch) {
      flushBlockquote();
      flushTable();
      if (inList !== 'ul') {
        closeList();
        html += '<ul style="margin: 0 0 10pt 20pt; padding: 0; font-size: 10.5pt; line-height: 1.6; color: #1e293b;">';
        inList = 'ul';
      }
      let itemContent = ulMatch[2].trim();
      // Check task list checkbox
      if (itemContent.startsWith('[ ] ')) {
        itemContent = `<input type="checkbox" disabled style="margin-right: 6px; vertical-align: middle;" /> ${itemContent.slice(4)}`;
      } else if (itemContent.startsWith('[x] ') || itemContent.startsWith('[X] ')) {
        itemContent = `<input type="checkbox" checked disabled style="margin-right: 6px; vertical-align: middle;" /> ${itemContent.slice(4)}`;
      }
      html += `<li style="margin-bottom: 4pt;">${parseInlineMarkdown(itemContent)}</li>`;
      fullRawText += ' ' + ulMatch[2];
      continue;
    }

    // Ordered list item
    const olMatch = line.match(/^(\d+)\.\s+(.*)$/);
    if (olMatch) {
      flushBlockquote();
      flushTable();
      if (inList !== 'ol') {
        closeList();
        html += '<ol style="margin: 0 0 10pt 22pt; padding: 0; font-size: 10.5pt; line-height: 1.6; color: #1e293b;">';
        inList = 'ol';
      }
      html += `<li style="margin-bottom: 4pt;">${parseInlineMarkdown(olMatch[2].trim())}</li>`;
      fullRawText += ' ' + olMatch[2];
      continue;
    }

    // 7. Regular Paragraph
    closeList();
    flushBlockquote();
    flushTable();

    html += `<p style="font-size: 10.5pt; line-height: 1.6; color: #1e293b; margin: 0 0 10pt 0;">${parseInlineMarkdown(line)}</p>`;
    fullRawText += ' ' + line;
  }

  closeList();
  flushBlockquote();
  flushTable();
  flushCodeBlock();

  const cleanRawText = fullRawText.trim();
  const wordCount = cleanRawText ? cleanRawText.split(/\s+/).filter(Boolean).length : 0;

  return {
    title,
    html: html || `<p>${defaultTitle}</p>`,
    rawText: cleanRawText,
    wordCount,
    metadata,
    header: metadata.header ? { enabled: true, text: metadata.header, align: 'split' } : undefined,
    footer: metadata.footer ? { enabled: true, text: metadata.footer, align: 'split', showPageNumber: true } : undefined,
    settings: {
      size: metadata.size || 'Letter',
      orientation: metadata.orientation || 'portrait',
      margins: { top: 1, bottom: 1, left: 1, right: 1 }
    }
  };
}

/**
 * Parses inline markdown elements (bold, italic, strikethrough, links, inline code, images).
 */
export function parseInlineMarkdown(text: string): string {
  let res = escapeHtml(text);

  // Images: ![alt](url)
  res = res.replace(/!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1" style="max-width: 100%; border-radius: 4px; margin: 8pt 0;" />');

  // Links: [text](url)
  res = res.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" style="color: #0f6cbd; text-decoration: underline;" target="_blank" rel="noreferrer">$1</a>');

  // Bold & Italic: ***text*** or ___text___
  res = res.replace(/(\*\*\*|___)(.*?)\1/g, '<strong><em>$2</em></strong>');

  // Bold: **text** or __text__
  res = res.replace(/(\*\*|__)(.*?)\1/g, '<strong>$2</strong>');

  // Italic: *text* or _text_
  res = res.replace(/(\*|_)(.*?)\1/g, '<em>$2</em>');

  // Strikethrough: ~~text~~
  res = res.replace(/~~(.*?)~~/g, '<del style="color: #94a3b8;">$1</del>');

  // Highlight: ==text==
  res = res.replace(/==(.*?)==/g, '<mark style="background-color: #fef08a; padding: 1px 3px; border-radius: 2px;">$1</mark>');

  // Inline code: `code`
  res = res.replace(/`([^`]+)`/g, '<code style="background-color: #f1f5f9; color: #0f172a; padding: 2px 5px; border-radius: 4px; font-family: monospace; font-size: 9pt; border: 1px solid #e2e8f0;">$1</code>');

  return res;
}

/**
 * Parses GFM Table lines into formatted HTML table.
 */
function renderMarkdownTable(tableLines: string[]): string {
  if (tableLines.length < 2) return '';

  const parseRow = (rowStr: string) => {
    return rowStr
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map(c => c.trim());
  };

  const headerCells = parseRow(tableLines[0]);
  const separatorCells = parseRow(tableLines[1]);

  // Determine alignments from separator (e.g. :---: -> center, ---: -> right, :--- -> left)
  const alignments = separatorCells.map(s => {
    const left = s.startsWith(':');
    const right = s.endsWith(':');
    if (left && right) return 'center';
    if (right) return 'right';
    return 'left';
  });

  let html = '<table style="width: 100%; border-collapse: collapse; margin: 12pt 0 16pt 0; font-size: 9.5pt;">';
  
  // Header
  html += '<thead><tr style="background-color: #f1f5f9; border-bottom: 2px solid #cbd5e1;">';
  headerCells.forEach((cell, idx) => {
    const align = alignments[idx] || 'left';
    html += `<th style="padding: 6pt 10pt; text-align: ${align}; font-weight: 700; color: #1e293b; border: 1px solid #e2e8f0;">${parseInlineMarkdown(cell)}</th>`;
  });
  html += '</tr></thead><tbody>';

  // Body rows
  for (let r = 2; r < tableLines.length; r++) {
    const cells = parseRow(tableLines[r]);
    const bg = r % 2 === 0 ? '#ffffff' : '#f8fafc';
    html += `<tr style="background-color: ${bg}; border-bottom: 1px solid #e2e8f0;">`;
    for (let c = 0; c < headerCells.length; c++) {
      const cellText = cells[c] !== undefined ? cells[c] : '';
      const align = alignments[c] || 'left';
      const isFirstCol = c === 0 ? 'font-weight: 600;' : '';
      html += `<td style="padding: 5pt 10pt; text-align: ${align}; color: #334155; border: 1px solid #e2e8f0; vertical-align: top; ${isFirstCol}">${parseInlineMarkdown(cellText)}</td>`;
    }
    html += '</tr>';
  }

  html += '</tbody></table>';
  return html;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
