/**
 * Smart Content Parser & Sanitizer for Word and Office Apps
 * Cleans clipboard junk (Apple WebKit styles, CSS declarations, mso garbage)
 * and transforms unformatted/semi-structured plain text into publication-ready HTML.
 */

// Strip raw CSS rules that leak from macOS clipboard or text clippings
export function stripRawCssDeclarations(text: string): string {
  if (!text) return '';
  return text
    // Strip <style> tags and their contents
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    // Strip raw CSS declarations like: p.p1 {margin: 0.0px ...} or td.td1 {border...}
    .replace(/(?:[a-z0-9_-]+)?\.[a-z0-9_-]+\s*\{[^}]*\}/gi, '')
    // Strip @media or @page rules
    .replace(/@(media|page|keyframes)[^{]*\{[^{}]*\{[^}]*\}[^}]*\}/gi, '')
    // Strip stray CSS property declarations like: font: 12.0px Helvetica; min-height: 14.0px;
    .replace(/font:\s*[^;{}]+;\s*/gi, '')
    .replace(/margin:\s*[^;{}]+;\s*/gi, '')
    .trim();
}

// Format markdown links [text](url) and bare URLs
export function linkifyUrls(text: string): string {
  if (!text) return '';
  // 1. Markdown links [text](url)
  let result = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:#0284c7; text-decoration:underline;">$1</a>');
  // 2. Bare URLs that aren't already inside href="..." or >...<
  result = result.replace(/(^|[\s>(])(https?:\/\/[^\s<)]+)/g, (match, prefix, url) => {
    return `${prefix}<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:#0284c7; text-decoration:underline;">${url}</a>`;
  });
  return result;
}

/**
 * Intelligent structure detector for document content (e.g. SIH problem statements, research briefs, specs)
 */
export function formatStructuredDocumentText(raw: string): string {
  const cleaned = stripRawCssDeclarations(raw);
  if (!cleaned) return '<p><br></p>';

  const lines = cleaned.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return '<p><br></p>';

  const htmlChunks: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Check for Problem Statement ID / Title pair
    if (/^Problem\s*Statement\s*ID\b/i.test(line)) {
      const nextLine = (i + 1 < lines.length) ? lines[i + 1] : '';
      if (/^\d+$/.test(nextLine)) {
        htmlChunks.push(
          `<div style="display:inline-block; background-color:#eff6ff; color:#1e40af; border:1px solid #bfdbfe; font-size:9.5pt; font-weight:700; padding:3px 10px; border-radius:4px; margin-bottom:10px; letter-spacing:0.5px;">` +
          `PROBLEM STATEMENT ID: ${nextLine}</div>`
        );
        i += 2;
        continue;
      }
    }

    if (/^Problem\s*Statement\s*Title\b/i.test(line)) {
      const nextLine = (i + 1 < lines.length) ? lines[i + 1] : '';
      if (nextLine) {
        htmlChunks.push(
          `<h1 style="font-size:20pt; font-weight:700; color:#0f172a; margin:10px 0 12px 0; line-height:1.25; letter-spacing:-0.3px;">` +
          `${linkifyUrls(nextLine)}</h1>`
        );
        i += 2;
        continue;
      }
    }

    // Handle placeholder markers like (Insert table here)
    if (/^\(Insert table here\)/i.test(line)) {
      htmlChunks.push(`<p style="color:#64748b; font-style:italic; font-size:9pt; margin:4pt 0 10pt 0;">(Dataset specifications detailed in Training Input Datasets table below)</p>`);
      i++;
      continue;
    }

    // Check for Table Headers (either 3 lines: Variable \n Product & Resolution \n Details, or single line: Variable [tab/spaces] Product & Resolution [tab/spaces] Details)
    const is3LineHeader = /^Variable$/i.test(line) && i + 2 < lines.length && /Product\s*&\s*Resolution/i.test(lines[i + 1]) && /Details/i.test(lines[i + 2]);
    const is1LineHeader = /^Variable(?:\t|\s{2,}|\s+Product\s*&\s*Resolution)/i.test(line);

    if (is3LineHeader || is1LineHeader) {
      let tableHtml = `<table style="width:100%; border-collapse:collapse; margin:14px 0 16px 0; font-size:9.5pt;"><thead><tr style="background-color:#1e4d58; color:#ffffff;"><th style="padding:7px 10px; text-align:left; border:1px solid #1e4d58; width:20%;">Variable</th><th style="padding:7px 10px; text-align:left; border:1px solid #1e4d58; width:35%;">Product & Resolution</th><th style="padding:7px 10px; text-align:left; border:1px solid #1e4d58; width:45%;">Details</th></tr></thead><tbody>`;
      if (is3LineHeader) {
        i += 3;
      } else {
        i += 1;
      }
      let rowIndex = 0;
      while (i < lines.length) {
        const rowLine = lines[i];
        if (!rowLine) break;
        // Stop if it looks like a new section heading
        if (/^(Organization|Department|Category|Theme|Description|Expected|Training Target|In-situ|Contact)/i.test(rowLine)) break;

        let varName = '';
        let prodRes = '';
        let details = '';

        if (rowLine.includes('\t')) {
          const cells = rowLine.split('\t');
          varName = cells[0]?.trim() || '';
          prodRes = cells[1]?.trim() || '';
          details = cells.slice(2).join(' ').trim();
          i++;
        } else if (/^(SST|SSS|SSH|Currents|Winds)\b/i.test(rowLine) && (rowLine.includes('http') || rowLine.includes('daily') || rowLine.includes('°'))) {
          // Single-line row e.g. "SST OSTIA: 0.05° , daily https://doi.org/10.48670/moi-00168"
          const match = rowLine.match(/^(SST|SSS|SSH|Currents|Winds)\s+([^\t]+?(?:daily|resolution|reanalysis|\d+°)?)\s+(https?:\/\/.*)$/i);
          if (match) {
            varName = match[1];
            prodRes = match[2];
            details = match[3];
          } else {
            const parts = rowLine.split(/\s+(?=https?:\/\/)/);
            const firstParts = parts[0].split(/\s+(.*)/);
            varName = firstParts[0];
            prodRes = firstParts[1] || '';
            details = parts[1] || '';
          }
          i++;
        } else {
          // Multi-line row
          if (/^\[?https?:\/\//i.test(rowLine)) break;
          varName = rowLine;
          prodRes = (i + 1 < lines.length) ? lines[i + 1] : '';
          details = (i + 2 < lines.length) ? lines[i + 2] : '';
          i += 3;
        }

        // Collect any additional link lines for this variable's details (e.g. multiple wind datasets)
        while (i < lines.length && /^\[?https?:\/\//i.test(lines[i])) {
          details += '<br/>' + lines[i];
          i++;
        }

        if (varName) {
          const bg = rowIndex % 2 === 0 ? '#ffffff' : '#f8fafc';
          tableHtml += `<tr style="background-color:${bg};"><td style="padding:7px 10px; border:1px solid #cbd5e1; font-weight:600; color:#0f172a; vertical-align:top;">${varName}</td><td style="padding:7px 10px; border:1px solid #cbd5e1; color:#334155; vertical-align:top;">${prodRes}</td><td style="padding:7px 10px; border:1px solid #cbd5e1; color:#334155; vertical-align:top; word-break:break-word; overflow-wrap:anywhere;">${linkifyUrls(details)}</td></tr>`;
          rowIndex++;
        }
      }
      tableHtml += `</tbody></table><p><br></p>`;
      htmlChunks.push(tableHtml);
      i--; // Offset so outer for-loop's i++ starts on next unconsumed line
      continue;
    }

    // Check for Organization section block
    if (/^Organization\b/i.test(line)) {
      htmlChunks.push(
        `<h2 style="font-size:14pt; font-weight:700; color:#1e3a8a; margin:16px 0 8px 0; border-bottom:1.5px solid #e2e8f0; padding-bottom:3px;">` +
        `Organization & Project Overview</h2>`
      );
      i++;

      const metaItems: { label: string; value: string }[] = [];
      while (i < lines.length) {
        const curr = lines[i];
        if (/^(Variable|Description|Detailed Description|Expected Solution|Training)/i.test(curr)) break;

        if (/^(Department|Category|Theme|Youtube Link|Dataset Link|Additional Information regarding PS|Contact info)\b/i.test(curr)) {
          const label = curr.replace(/^Additional Information regarding PS/i, 'Additional Info');
          const next = (i + 1 < lines.length && !/^(Department|Category|Theme|Youtube Link|Dataset Link|Additional Information|Contact info|Variable)/i.test(lines[i + 1])) ? lines[i + 1] : '';
          if (next) {
            metaItems.push({ label, value: next });
            i += 2;
          } else {
            // Label with no separate next line, or link attached
            const parts = curr.split(/\s+(https?:\/\/.*)/i);
            if (parts.length > 1) {
              metaItems.push({ label: parts[0], value: parts[1] });
            } else {
              metaItems.push({ label, value: 'None provided' });
            }
            i++;
          }
        } else {
          // This line is the organization value or an unlabelled meta line
          metaItems.push({ label: 'Organization', value: curr });
          i++;
        }
      }

      if (metaItems.length > 0) {
        let cardHtml = `<div style="background-color:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:10px 14px; margin:8px 0 14px 0; font-size:9.5pt;">`;
        for (const item of metaItems) {
          const valDisplay = item.value === 'None provided' 
            ? `<span style="color:#94a3b8; font-style:italic;">None provided</span>`
            : linkifyUrls(item.value);
          cardHtml += `<div style="display:flex; margin-bottom:5pt; line-height:1.4;"><span style="width:140px; font-weight:600; color:#475569; flex-shrink:0;">${item.label}:</span><span style="color:#0f172a; flex:1;">${valDisplay}</span></div>`;
        }
        cardHtml += `</div>`;
        htmlChunks.push(cardHtml);
      }
      i--; // Offset so outer for-loop's i++ starts on next unconsumed line
      continue;
    }

    // Check for Section Headings
    if (/^(Description|Detailed Description|Expected Solution|Training Input Datasets)$/i.test(line)) {
      htmlChunks.push(
        `<h2 style="font-size:14pt; font-weight:700; color:#1e3a8a; margin:16px 0 6px 0; border-bottom:1.5px solid #e2e8f0; padding-bottom:3px;">` +
        `${line}</h2>`
      );
      i++;
      continue;
    }

    if (/^(Background|Training Target Dataset|In-situ Observations Dataset)$/i.test(line)) {
      htmlChunks.push(
        `<h3 style="font-size:11.5pt; font-weight:700; color:#0e7490; margin:12px 0 4px 0;">` +
        `${line}</h3>`
      );
      i++;
      continue;
    }

    // Check for Bullet points
    if (/^[•\-\*]\s+/.test(line)) {
      const listItems: string[] = [];
      while (i < lines.length && /^[•\-\*]\s+/.test(lines[i])) {
        const itemText = lines[i].replace(/^[•\-\*]\s+/, '').trim();
        listItems.push(linkifyUrls(itemText));
        i++;
      }
      htmlChunks.push(
        `<ul style="margin:6px 0 10px 24px; padding:0; color:#334155; font-size:10pt; line-height:1.5;">` +
        listItems.map(it => `<li style="margin-bottom:4pt;">${it}</li>`).join('') +
        `</ul>`
      );
      continue;
    }

    // Check for Numbered lists (e.g. "1 Develop...", "2 Standardize all datasets to:")
    if (/^\d+[\.\s]/.test(line)) {
      const listItems: string[] = [];
      while (i < lines.length && (/^\d+[\.\s]/.test(lines[i]) || /^[a-z][\.\s]/.test(lines[i]))) {
        const currentLine = lines[i];
        if (/^\d+[\.\s]/.test(currentLine)) {
          const mainNum = currentLine.replace(/^\d+[\.\s]+/, '');
          listItems.push(`<div style="margin-top:6pt; margin-bottom:3pt; font-weight:600; color:#1e293b;">${currentLine.match(/^\d+/)?.[0]}. ${mainNum}</div>`);
        } else if (/^[a-z][\.\s]/.test(currentLine)) {
          // Sub-item a, b, c
          const letter = currentLine.match(/^[a-z]/)?.[0] || '•';
          const subText = currentLine.replace(/^[a-z][\.\s]+/, '');
          listItems.push(`<div style="margin-left:22pt; margin-bottom:2.5pt; color:#475569;"><strong>${letter})</strong> ${subText}</div>`);
        }
        i++;
      }
      htmlChunks.push(`<div style="margin:8px 0 12px 0; font-size:10pt; line-height:1.45;">${listItems.join('')}</div>`);
      continue;
    }

    // Link or note
    if (/^https?:\/\//i.test(line) || /^Additional Information regarding PS/i.test(line)) {
      htmlChunks.push(`<p style="margin:6pt 0 8pt 0; font-size:9.5pt; color:#475569;">${linkifyUrls(line)}</p>`);
      i++;
      continue;
    }

    // Normal paragraph
    htmlChunks.push(`<p style="margin:0 0 8pt 0; line-height:1.55; color:#334155; font-size:10pt;">${linkifyUrls(line)}</p>`);
    i++;
  }

  return htmlChunks.join('\n');
}

/**
 * Universal paste sanitizer for Word editor and other office components
 */
export function cleanAndSanitizePastedHtml(rawHtml: string, rawText: string): string {
  // If the raw text has telltale signs of raw CSS declarations (e.g. p.p1 {margin: ...})
  const hasRawCss = /p\.p\d+\s*\{|td\.td\d+\s*\{|span\.Apple-tab-span|font:\s*\d+\.\d+px/i.test(rawText) ||
                    /<style[^>]*>[\s\S]*?p\.p\d+/i.test(rawHtml);

  // If the pasted input is a structured problem statement or specs document
  const isStructuredDocument = /(?:Problem Statement ID|Problem Statement Title|Detailed Description|Expected Solution|Training Input Datasets)/i.test(rawText);

  if (isStructuredDocument || (hasRawCss && rawText.length > 200)) {
    return formatStructuredDocumentText(rawText);
  }

  // Otherwise, if HTML is available, sanitize it
  if (rawHtml && rawHtml.trim()) {
    let clean = rawHtml
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<!--[\s\S]*?-->/gi, '')
      .replace(/class="[^"]*Apple-[^"]*"/gi, '')
      .replace(/class="[^"]*mso[^"]*"/gi, '');
    
    // Clean raw CSS declarations that may have leaked inside plain elements
    clean = stripRawCssDeclarations(clean);

    return clean;
  }

  // Fallback: clean rawText into paragraphs
  const cleanText = stripRawCssDeclarations(rawText);
  if (!cleanText) return '<p><br></p>';

  const paragraphs = cleanText
    .split(/\r?\n\r?\n/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => `<p style="margin-bottom:8pt; line-height:1.5;">${linkifyUrls(p.replace(/\r?\n/g, '<br/>'))}</p>`);

  return paragraphs.length > 0 ? paragraphs.join('') : `<p>${linkifyUrls(cleanText)}</p>`;
}
