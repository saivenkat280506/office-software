import { PresentationDocument, Slide, SlideObject, SlideLayoutType } from '../types/document';
import { DEFAULT_PPT_THEMES } from './storage';

export interface ConvertedMarkdownDeck {
  title: string;
  slideCount: number;
  slides: Slide[];
}

/**
 * Converts Markdown (.md, .markdown) files into interactive presentation slides.
 * Supports:
 * - Slide breaks via '---', '===', or top-level '# Slide Title'
 * - Layout classification ('title', 'title-content', 'two-content', 'quote')
 * - Tables parsed into presentation table objects (tableData: string[][])
 * - Bullet lists, numbered lists, task lists
 * - Code blocks with dark snippet styling
 * - Blockquotes formatted into quote slides
 * - Speaker notes via 'Note: ...' or '<!-- note: ... -->'
 * - YAML frontmatter for presentation metadata
 */
export async function convertMarkdownToDeck(file: File): Promise<PresentationDocument> {
  const content = await file.text();
  const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, '');
  return parseMarkdownToDeck(content, fileNameWithoutExt);
}

export function parseMarkdownToDeck(content: string, defaultTitle: string): PresentationDocument {
  let text = content.replace(/\r\n/g, '\n');
  const now = Date.now();
  const theme = DEFAULT_PPT_THEMES[0];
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

  const presentationTitle = metadata.title || defaultTitle;

  // 2. Split content into individual slides
  // Delimiters: explicit '---', '===', or top-level '# ' headers when not preceded by '---'
  const rawSections: string[] = [];
  const lines = text.split('\n');
  let currentSectionLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isDivider = /^(\-{3,}|\={3,})$/.test(line.trim());
    
    if (isDivider) {
      if (currentSectionLines.length > 0) {
        rawSections.push(currentSectionLines.join('\n').trim());
        currentSectionLines = [];
      }
    } else {
      currentSectionLines.push(line);
    }
  }
  if (currentSectionLines.length > 0) {
    rawSections.push(currentSectionLines.join('\n').trim());
  }

  // If only 1 section and multiple '# ' headers, split by '# '
  let slideChunks = rawSections.filter(s => s.length > 0);
  if (slideChunks.length === 1 && (slideChunks[0].match(/\n#\s+/g) || []).length >= 1) {
    const subChunks = slideChunks[0].split(/\n(?=#\s+)/);
    if (subChunks.length > 1) {
      slideChunks = subChunks.map(c => c.trim()).filter(Boolean);
    }
  }

  const slides: Slide[] = [];

  slideChunks.forEach((chunk, index) => {
    const isCover = index === 0;
    const slide = parseSlideChunk(chunk, index + 1, isCover, presentationTitle, theme);
    slides.push(slide);
  });

  // Fallback if empty presentation
  if (slides.length === 0) {
    slides.push({
      id: `slide_1_${now}`,
      layout: 'title',
      background: { type: 'color', value: '#ffffff' },
      notes: '',
      transition: 'none',
      objects: [
        {
          id: 's1_title',
          type: 'textbox',
          x: 80,
          y: 200,
          width: 800,
          height: 100,
          rotation: 0,
          zIndex: 1,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
          text: presentationTitle,
          fontSize: 44,
          fontFamily: theme.fontHeading,
          fontColor: theme.colorText || '#242424',
          fontWeight: '700',
          textAlign: 'center'
        }
      ]
    });
  }

  return {
    meta: {
      id: 'ppt_' + now + '_' + Math.random().toString(36).substr(2, 6),
      title: presentationTitle,
      type: 'powerpoint',
      createdAt: now,
      updatedAt: now,
      slideCount: slides.length,
      isDraft: true,
      draftStatus: 'draft',
      lastAutosavedAt: now
    },
    content: {
      aspectRatio: '16:9',
      theme,
      slides
    }
  };
}

function parseSlideChunk(
  chunk: string, 
  slideNumber: number, 
  isCover: boolean, 
  defaultTitle: string,
  theme: any
): Slide {
  const lines = chunk.split('\n');
  const slideId = `slide_${slideNumber}_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
  
  let slideTitle = isCover ? defaultTitle : `Slide ${slideNumber}`;
  let subtitle = '';
  let notes = '';
  const bodyBullets: string[] = [];
  const tableLines: string[] = [];
  const quoteLines: string[] = [];
  const codeLines: string[] = [];
  let inCode = false;

  lines.forEach(rawLine => {
    const line = rawLine.trim();
    if (!line) return;

    // Speaker notes: Note: ... or <!-- note: ... -->
    if (/^(note:\s*|<!--\s*note:\s*)/i.test(line)) {
      const noteClean = line.replace(/^(note:\s*|<!--\s*note:\s*)/i, '').replace(/-->$/, '').trim();
      notes += (notes ? '\n' : '') + noteClean;
      return;
    }

    // Code block toggle
    if (line.startsWith('```') || line.startsWith('~~~')) {
      inCode = !inCode;
      return;
    }
    if (inCode) {
      codeLines.push(rawLine);
      return;
    }

    // Table line
    if (line.startsWith('|') && line.endsWith('|')) {
      tableLines.push(line);
      return;
    }

    // Blockquote
    if (line.startsWith('>')) {
      quoteLines.push(line.replace(/^>\s*/, ''));
      return;
    }

    // Heading #
    if (line.startsWith('# ')) {
      slideTitle = line.replace(/^#\s+/, '').trim();
      return;
    } else if (line.startsWith('## ')) {
      if (isCover && !subtitle) {
        subtitle = line.replace(/^##\s+/, '').trim();
      } else if (!slideTitle || slideTitle.startsWith('Slide ')) {
        slideTitle = line.replace(/^##\s+/, '').trim();
      } else {
        bodyBullets.push(`**${line.replace(/^##\s+/, '').trim()}**`);
      }
      return;
    } else if (line.startsWith('### ')) {
      bodyBullets.push(`**${line.replace(/^###\s+/, '').trim()}**`);
      return;
    }

    // Bullet / List
    if (/^[*\-+]\s+/.test(line)) {
      bodyBullets.push(line.replace(/^[*\-+]\s+/, '').trim());
      return;
    }
    if (/^\d+\.\s+/.test(line)) {
      bodyBullets.push(line.trim());
      return;
    }

    // Normal line
    if (isCover && !subtitle) {
      subtitle = line;
    } else {
      bodyBullets.push(line);
    }
  });

  const objects: SlideObject[] = [];
  let layout: SlideLayoutType = isCover ? 'title' : 'title-content';

  if (isCover) {
    // 1. Cover / Title Slide
    objects.push({
      id: `${slideId}_title`,
      type: 'textbox',
      x: 80,
      y: subtitle ? 160 : 210,
      width: 800,
      height: 110,
      rotation: 0,
      zIndex: 1,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
      text: slideTitle,
      fontSize: 44,
      fontFamily: theme.fontHeading,
      fontColor: theme.colorText || '#1e293b',
      fontWeight: '700',
      textAlign: 'center'
    });

    if (subtitle) {
      objects.push({
        id: `${slideId}_sub`,
        type: 'textbox',
        x: 100,
        y: 285,
        width: 760,
        height: 60,
        rotation: 0,
        zIndex: 2,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: 1,
        text: subtitle,
        fontSize: 22,
        fontFamily: theme.fontBody,
        fontColor: '#64748b',
        fontWeight: '400',
        textAlign: 'center'
      });
    }

    // Optional metadata line
    if (bodyBullets.length > 0) {
      objects.push({
        id: `${slideId}_meta`,
        type: 'textbox',
        x: 120,
        y: 360,
        width: 720,
        height: 60,
        rotation: 0,
        zIndex: 3,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: 1,
        text: bodyBullets.slice(0, 2).join(' • '),
        fontSize: 14,
        fontFamily: theme.fontBody,
        fontColor: '#94a3b8',
        fontWeight: '500',
        textAlign: 'center'
      });
    }
  } else if (quoteLines.length > 0 && bodyBullets.length === 0) {
    // 2. Quote Slide
    layout = 'quote';
    objects.push({
      id: `${slideId}_quote`,
      type: 'textbox',
      x: 120,
      y: 160,
      width: 720,
      height: 180,
      rotation: 0,
      zIndex: 1,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
      text: `“${quoteLines.join(' ')}”`,
      fontSize: 28,
      fontFamily: 'Georgia, serif',
      fontColor: theme.colorText || '#1e293b',
      fontStyle: 'italic',
      fontWeight: '400',
      textAlign: 'center'
    });

    if (slideTitle && !slideTitle.startsWith('Slide ')) {
      objects.push({
        id: `${slideId}_author`,
        type: 'textbox',
        x: 120,
        y: 360,
        width: 720,
        height: 40,
        rotation: 0,
        zIndex: 2,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: 1,
        text: `— ${slideTitle}`,
        fontSize: 18,
        fontFamily: theme.fontBody,
        fontColor: '#64748b',
        fontWeight: '600',
        textAlign: 'center'
      });
    }
  } else if (tableLines.length >= 2) {
    // 3. Table Slide
    layout = 'title-content';
    // Title
    objects.push({
      id: `${slideId}_title`,
      type: 'textbox',
      x: 60,
      y: 40,
      width: 840,
      height: 50,
      rotation: 0,
      zIndex: 1,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
      text: slideTitle,
      fontSize: 32,
      fontFamily: theme.fontHeading,
      fontColor: theme.colorPrimary || '#0f6cbd',
      fontWeight: '700',
      textAlign: 'left'
    });

    // Accent line
    objects.push({
      id: `${slideId}_line`,
      type: 'shape',
      shapeType: 'rectangle',
      x: 60,
      y: 96,
      width: 840,
      height: 2,
      rotation: 0,
      zIndex: 2,
      fill: theme.colorPrimary || '#0f6cbd',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 0.6
    });

    // Parse table rows
    const tableData: string[][] = [];
    tableLines.forEach(l => {
      if (/^\|[-:\s|]+\|$/.test(l.trim())) return; // skip separator row
      const cells = l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
      tableData.push(cells);
    });

    objects.push({
      id: `${slideId}_table`,
      type: 'table',
      x: 60,
      y: 120,
      width: 840,
      height: Math.min(360, Math.max(160, tableData.length * 40)),
      rotation: 0,
      zIndex: 3,
      fill: '#ffffff',
      stroke: '#e2e8f0',
      strokeWidth: 1,
      opacity: 1,
      tableData
    });
  } else {
    // 4. Standard Title + Content / Bullets / Code Slide
    layout = 'title-content';

    // Slide Title
    objects.push({
      id: `${slideId}_title`,
      type: 'textbox',
      x: 60,
      y: 40,
      width: 840,
      height: 50,
      rotation: 0,
      zIndex: 1,
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
      text: slideTitle,
      fontSize: 32,
      fontFamily: theme.fontHeading,
      fontColor: theme.colorPrimary || '#0f6cbd',
      fontWeight: '700',
      textAlign: 'left'
    });

    // Accent divider line
    objects.push({
      id: `${slideId}_line`,
      type: 'shape',
      shapeType: 'rectangle',
      x: 60,
      y: 96,
      width: 840,
      height: 2,
      rotation: 0,
      zIndex: 2,
      fill: theme.colorPrimary || '#0f6cbd',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 0.6
    });

    // Code block if present
    if (codeLines.length > 0) {
      objects.push({
        id: `${slideId}_code`,
        type: 'textbox',
        x: 60,
        y: 120,
        width: 840,
        height: 360,
        rotation: 0,
        zIndex: 3,
        fill: '#0f172a',
        stroke: '#334155',
        strokeWidth: 1,
        opacity: 1,
        text: codeLines.join('\n'),
        fontSize: 14,
        fontFamily: 'Consolas, monospace',
        fontColor: '#38bdf8',
        fontWeight: '400',
        textAlign: 'left'
      });
    } else {
      // Bullets
      const formattedBullets = bodyBullets.length > 0
        ? bodyBullets.map(b => (b.startsWith('•') || b.startsWith('-') || /^\d+\./.test(b)) ? b : `•  ${b}`).join('\n\n')
        : '• Content for ' + slideTitle;

      objects.push({
        id: `${slideId}_body`,
        type: 'textbox',
        x: 60,
        y: 125,
        width: 840,
        height: 360,
        rotation: 0,
        zIndex: 3,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: 1,
        text: formattedBullets,
        fontSize: 18,
        fontFamily: theme.fontBody,
        fontColor: '#242424',
        fontWeight: '400',
        textAlign: 'left'
      });
    }
  }

  return {
    id: slideId,
    layout,
    background: {
      type: 'color',
      value: '#ffffff'
    },
    notes: notes || `Slide ${slideNumber}: ${slideTitle}`,
    transition: 'fade',
    objects
  };
}
