import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef, useCallback } from 'react';
import { WordPageSettings, WordShape, WordIconItemDoc, InkStroke, WordPageDecoration, WordHeaderFooter } from '../types/document';
import { WordInkingLayer } from './WordInkingLayer';
import { WordFloatingObjects } from './WordFloatingObjects';
import { cleanAndSanitizePastedHtml } from '../services/smartContentParser';
import { WordMiniToolbar } from './WordMiniToolbar';
import { WordTableTools } from './WordTableTools';

export const PAGE_BREAK_MARKER = '<div class="office-page-break" style="page-break-after: always; display: none;"></div>';
export const EXPLICIT_PAGE_BREAK_MARKER = '<div class="office-explicit-page-break" data-explicit-break="1" style="page-break-after: always; display: none;"></div>';

/** Hidden page-break markers cannot host a caret and must be skipped when the
 *  editor places one at the start or end of a page. */
function isPageBreakMarker(el: Element | null): boolean {
  if (!el) return false;
  return el.classList.contains('office-page-break') ||
    el.classList.contains('office-explicit-page-break') ||
    el.getAttribute('data-explicit-break') === '1';
}

export interface WordCanvasHandle {
  insertBlankPage: () => void;
  insertPageBreak: () => void;
  focusActivePage: (atEnd?: boolean) => void;
  scrollToPage: (pageIndex: number) => void;
  getTotalPages: () => number;
  getCurrentPage: () => number;
  insertCleanHtml: (cleanHtml: string) => void;
  repaginate: () => void;
}

export interface WordCanvasProps {
  html: string;
  settings: WordPageSettings;
  zoom: number;
  onZoomChange?: (newZoom: number) => void;
  viewMode: 'print' | 'web' | 'read';
  onChange: (newHtml: string, rawText: string, immediate?: boolean) => void;
  onPageCountChange: (count: number) => void;
  currentPage?: number;
  onCurrentPageChange?: (current: number) => void;
  containerRef?: React.RefObject<HTMLDivElement | null>;
  editorRef?: React.RefObject<HTMLDivElement | null>;
  // Header and Footer
  header?: WordHeaderFooter;
  footer?: WordHeaderFooter;
  onUpdateHeader?: (header: WordHeaderFooter) => void;
  onUpdateFooter?: (footer: WordHeaderFooter) => void;
  // Real Shapes & Icons
  shapes?: WordShape[];
  icons?: WordIconItemDoc[];
  selectedObjectId?: string | null;
  onSelectObject?: (id: string | null) => void;
  onUpdateShape?: (shape: WordShape) => void;
  onDeleteShape?: (id: string) => void;
  onUpdateIcon?: (icon: WordIconItemDoc) => void;
  onDeleteIcon?: (id: string) => void;
  // Real Inking
  inkStrokes?: InkStroke[];
  activeDrawTool?: 'select' | 'pen' | 'highlighter' | 'eraser';
  penColor?: string;
  penWidth?: number;
  onInkStrokesChange?: (strokes: InkStroke[]) => void;
  // Real Design / Page Decoration
  decoration?: WordPageDecoration;
  onScroll?: (e: React.UIEvent<HTMLDivElement>) => void;
  onFormatText?: (command: string, value?: any) => void;
  onAddComment?: (text: string, anchorText?: string, anchorId?: string) => void;
}

// Real-layout measurement context for pagination (set each render by WordCanvas)
let paginationMeasure: { width: number; font: string } | null = null;
let measurerEl: HTMLDivElement | null = null;

function themeFontFor(theme?: string): string {
  switch (theme) {
    case 'facet': return 'Georgia, serif';
    case 'integral': return 'Garamond, serif';
    case 'ion': return 'Trebuchet MS, sans-serif';
    case 'organic': return 'Arial, sans-serif';
    case 'retrospect': return 'Times New Roman, serif';
    default: return 'Aptos, Calibri, Segoe UI, sans-serif';
  }
}

// Measures a block's true rendered height (incl. margins) at the page's printable width
function measureBlockHeight(child: Element): number | null {
  if (typeof document === 'undefined' || !paginationMeasure) return null;
  if (!measurerEl || !measurerEl.isConnected) {
    measurerEl = document.createElement('div');
    measurerEl.className = 'word-editor-body';
    measurerEl.setAttribute('aria-hidden', 'true');
    measurerEl.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;pointer-events:none;min-height:0;box-sizing:border-box;';
    document.body.appendChild(measurerEl);
  }
  measurerEl.style.width = `${paginationMeasure.width}px`;
  measurerEl.style.fontFamily = paginationMeasure.font;
  measurerEl.innerHTML = '';
  measurerEl.appendChild(child.cloneNode(true));
  const el = measurerEl.firstElementChild as HTMLElement | null;
  if (!el) return null;
  const cs = window.getComputedStyle(el);
  const h = el.offsetHeight + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
  measurerEl.innerHTML = '';
  return h > 0 ? h : null;
}

// Helper function to estimate block height for accurate pagination
function estimateBlockHeight(child: Element): number {
  // Exact-layout containers (converted PDF pages) carry their own fixed height
  if (child.getAttribute('data-office-exact') === '1' || child.classList.contains('office-pdf-exact')) {
    const inlineH = parseFloat((child as HTMLElement).style.height || '');
    if (!Number.isNaN(inlineH) && inlineH > 0) return inlineH;
    const dataH = parseFloat(child.getAttribute('data-page-h') || '');
    if (!Number.isNaN(dataH) && dataH > 0) return dataH;
  }

  const tag = child.tagName.toLowerCase();
  const textLen = (child.textContent || '').trim().length;

  // Direct Image
  if (tag === 'img') {
    const inlineH = parseFloat((child as HTMLElement).style.height || child.getAttribute('height') || '');
    return !Number.isNaN(inlineH) && inlineH > 0 ? inlineH + 24 : 280;
  }

  // Image wrapper div or figure
  const innerImg = child.querySelector('img');
  if (innerImg) {
    const inlineH = parseFloat((innerImg as HTMLElement).style.height || innerImg.getAttribute('height') || '');
    const naturalH = innerImg instanceof HTMLImageElement && innerImg.naturalHeight > 0 ? innerImg.naturalHeight : 0;
    const imgH = Math.max(1, Math.min(720, !Number.isNaN(inlineH) && inlineH > 0 ? inlineH : naturalH || 260));
    const copy = (child.textContent || '').trim();
    const textH = copy ? Math.max(24, Math.ceil(copy.length / 70) * 22) : 0;
    const isParagraph = tag === 'p';
    return imgH + textH + (isParagraph ? 12 : 36);
  }

  // Table or Table wrapper div
  // Prefer true measured layout height for text/table/list blocks (images keep explicit sizes above)
  const measuredH = measureBlockHeight(child);
  if (measuredH !== null) return Math.ceil(measuredH);

  const innerTable = tag === 'table' ? child : child.querySelector('table');
  if (innerTable) {
    const trs = Array.from(innerTable.querySelectorAll('tr'));
    let tblH = 36;
    trs.forEach(tr => {
      let maxCellLines = 1;
      tr.querySelectorAll('td, th').forEach(cell => {
        const cLen = (cell.textContent || '').trim().length;
        maxCellLines = Math.max(maxCellLines, Math.ceil(cLen / 22));
      });
      tblH += maxCellLines * 24 + 20;
    });
    const captionEl = child.querySelector('p, span, figcaption');
    const captionH = captionEl && captionEl !== innerTable ? 36 : 0;
    return Math.max(100, tblH + captionH + 16);
  }

  if (tag === 'h1') {
    const lines = Math.max(1, Math.ceil(textLen / 36));
    return lines * 36 + 32;
  }
  if (tag === 'h2') {
    const lines = Math.max(1, Math.ceil(textLen / 42));
    return lines * 28 + 26;
  }
  if (tag === 'h3') {
    const lines = Math.max(1, Math.ceil(textLen / 50));
    return lines * 24 + 20;
  }
  if (tag === 'ul' || tag === 'ol') {
    const lis = child.querySelectorAll('li');
    let totalLiH = 20;
    lis.forEach(li => {
      const len = (li.textContent || '').trim().length;
      const lines = Math.max(1, Math.ceil(len / 60));
      totalLiH += lines * 22 + 6;
    });
    return Math.max(48, totalLiH);
  }
  if (tag === 'blockquote') {
    const lines = Math.max(1, Math.ceil(textLen / 55));
    return lines * 26 + 36;
  }
  if (tag === 'hr') {
    return 24;
  }
  if (tag === 'p') {
    if (textLen === 0) return 24;
    const lines = Math.max(1, Math.ceil(textLen / 65));
    return lines * 24 + 16;
  }
  if (child.children.length > 0) {
    let innerH = 0;
    Array.from(child.children).forEach(sub => {
      innerH += estimateBlockHeight(sub);
    });
    return Math.max(innerH, 32);
  }
  if (textLen > 0) {
    const lines = Math.max(1, Math.ceil(textLen / 65));
    return lines * 24 + 16;
  }
  return 28;
}

function placeCaretBookmark(root: HTMLElement): string | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount || !root.contains(selection.anchorNode)) return null;
  try {
    const markerId = `office-caret-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const marker = document.createElement('span');
    marker.setAttribute('data-office-caret-bookmark', markerId);
    const range = selection.getRangeAt(0);
    if (!range.collapsed) return null;
    range.insertNode(marker);
    range.setStartBefore(marker);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    return markerId;
  } catch {
    return null;
  }
}

interface CaretBookmark {
  pageIndex: number;
  blockIndex: number;
  offset: number;
}

// Convert the transient DOM marker into a position that survives the HTML
// round-trip through pagination, then strip the marker from the page HTML so
// later renders cannot resurrect it.
function extractCaretBookmark(pages: string[], markerId: string): { pages: string[]; bookmark: CaretBookmark | null } {
  const cleaned = [...pages];
  for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
    if (!pages[pageIndex].includes(markerId)) continue;
    const host = document.createElement('div');
    host.innerHTML = pages[pageIndex];
    const marker = host.querySelector(`[data-office-caret-bookmark="${markerId}"]`);
    if (!marker) continue;

    let block: Element | null = marker.parentElement;
    if (block === host) block = null;
    while (block && block.parentElement !== host) block = block.parentElement;
    const blockIndex = block ? Array.prototype.indexOf.call(host.children, block) : -1;

    let offset = 0;
    if (block) {
      try {
        const range = document.createRange();
        range.setStart(block, 0);
        range.setEndBefore(marker);
        offset = range.toString().length;
      } catch {
        offset = 0;
      }
    }

    const markerHtml = marker.outerHTML;
    cleaned[pageIndex] = cleaned[pageIndex].split(markerHtml).join('');
    if (cleaned[pageIndex].includes(markerId)) {
      const escapedId = markerId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      cleaned[pageIndex] = cleaned[pageIndex].replace(new RegExp(`<span[^>]*data-office-caret-bookmark="${escapedId}"[^>]*>\\s*</span>`, 'g'), '');
    }

    if (block && blockIndex >= 0) {
      return { pages: cleaned, bookmark: { pageIndex, blockIndex, offset } };
    }
  }
  return { pages: cleaned, bookmark: null };
}

function restoreCaretBookmark(editor: HTMLElement, bookmark: CaretBookmark): boolean {
  const block = editor.children[bookmark.blockIndex] as HTMLElement | undefined;
  if (!block) return false;
  const target = locateTextOffset(block, bookmark.offset);
  if (!target) return false;
  const selection = window.getSelection();
  if (!selection) return false;
  try {
    const range = document.createRange();
    range.setStart(target.node, target.offset);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    return true;
  } catch {
    return false;
  }
}

function getCaretEdge(editor: HTMLElement): 'start' | 'end' | 'middle' | null {
  const selection = window.getSelection();
  if (!selection?.isCollapsed || !selection.rangeCount || !editor.contains(selection.anchorNode)) return null;
  const caret = selection.getRangeAt(0).cloneRange();
  const start = document.createRange();
  start.selectNodeContents(editor);
  start.collapse(true);
  if (caret.compareBoundaryPoints(Range.START_TO_START, start) === 0) return 'start';
  const end = document.createRange();
  end.selectNodeContents(editor);
  end.collapse(false);
  return caret.compareBoundaryPoints(Range.START_TO_START, end) === 0 ? 'end' : 'middle';
}


function locateTextOffset(root: Element, offset: number): { node: Node; offset: number } | null {
  if (offset <= 0) return { node: root, offset: 0 };
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let remaining = offset;
  let node = walker.nextNode() as Text | null;
  while (node) {
    const len = node.nodeValue?.length ?? 0;
    if (remaining <= len) return { node, offset: remaining };
    remaining -= len;
    node = walker.nextNode() as Text | null;
  }
  return { node: root, offset: root.childNodes.length };
}

function extractHtmlRange(block: Element, from: number, to: number): string {
  const total = (block.textContent || '').length;
  const start = from <= 0 ? { node: block, offset: 0 } : locateTextOffset(block, from);
  const end = to >= total ? { node: block, offset: block.childNodes.length } : locateTextOffset(block, to);
  if (!start || !end) return '';
  try {
    const range = document.createRange();
    range.setStart(start.node, start.offset);
    range.setEnd(end.node, end.offset);
    const temp = document.createElement('div');
    temp.appendChild(range.cloneContents());
    return temp.innerHTML;
  } catch {
    return '';
  }
}

function makeSplitBlock(block: Element, html: string, edge: 'first' | 'rest'): HTMLElement {
  const clone = block.cloneNode(false) as HTMLElement;
  clone.innerHTML = html;
  if (edge === 'first') clone.style.marginBottom = '0';
  else clone.style.marginTop = '0';
  return clone;
}

// Splits a paragraph at a word boundary so its first part fits the space left on the page.
// This is what makes text flow line-by-line across pages instead of jumping whole paragraphs.
function splitParagraphToFit(block: Element, availableHeight: number): { firstEl: HTMLElement; restEl: HTMLElement; firstHeight: number } | null {
  if (availableHeight < 24) return null;
  const text = block.textContent || '';
  const total = text.length;
  if (total < 2) return null;

  const measurePrefix = (offset: number): number => {
    const html = extractHtmlRange(block, 0, offset);
    if (!html.trim()) return Number.POSITIVE_INFINITY;
    const el = makeSplitBlock(block, html, 'first');
    return measureBlockHeight(el) ?? estimateBlockHeight(el);
  };

  let low = 1;
  let high = total - 1;
  let best = 0;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    let cut = mid;
    while (cut > 0 && !/\s/.test(text[cut - 1])) cut--;
    if (cut <= 0) cut = mid;
    const height = measurePrefix(cut);
    if (height > 0 && height <= availableHeight) {
      if (cut > best) best = cut;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  if (best <= 0) return null;

  let restStart = best;
  while (restStart < total && /\s/.test(text[restStart])) restStart++;
  if (restStart >= total) return null;

  const firstHtml = extractHtmlRange(block, 0, best);
  const restHtml = extractHtmlRange(block, restStart, total);
  if (!firstHtml.trim() || !restHtml.trim()) return null;

  const firstEl = makeSplitBlock(block, firstHtml, 'first');
  const restEl = makeSplitBlock(block, restHtml, 'rest');
  return {
    firstEl,
    restEl,
    firstHeight: measureBlockHeight(firstEl) ?? estimateBlockHeight(firstEl)
  };
}

function paginateSection(sectionHtml: string, printableHeight: number): string[] {
  // Strip <style> and <script> from sectionHtml
  const cleanSection = (sectionHtml || '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${cleanSection}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root || root.children.length === 0) {
    return [sectionHtml];
  }

  // Wrap stray top-level inline/text nodes into paragraphs, and unwrap non-semantic container divs
  const normalizedNodes: Element[] = [];
  let inlineGroup: Node[] = [];
  const flushInline = () => {
    if (inlineGroup.length > 0) {
      const p = doc.createElement('p');
      inlineGroup.forEach(n => p.appendChild(n));
      normalizedNodes.push(p);
      inlineGroup = [];
    }
  };

  const processNode = (node: Node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      const tag = el.tagName.toLowerCase();
      if (tag === 'style' || tag === 'script') return;

      // If it's a generic div container or a p containing nested block elements (from contentEditable paste), unwrap its children
      const hasBlockChildren = Boolean(el.querySelector('h1, h2, h3, h4, h5, h6, table, ul, ol, div, p'));
      if ((tag === 'div' || (tag === 'p' && hasBlockChildren)) && el.children.length > 0 && !el.classList.contains('office-page-break') && !el.classList.contains('office-explicit-page-break') && !el.classList.contains('office-pdf-exact') && !el.hasAttribute('data-office-exact')) {
        flushInline();
        Array.from(el.childNodes).forEach(childNode => processNode(childNode));
        return;
      }

      const isBlock = /^(p|h[1-6]|div|table|ul|ol|blockquote|pre|hr|section|article|header|footer)$/i.test(tag);
      if (isBlock) {
        flushInline();
        normalizedNodes.push(el);
      } else {
        inlineGroup.push(node);
      }
    } else if (node.nodeType === Node.TEXT_NODE && (node.textContent || '').trim().length > 0) {
      inlineGroup.push(node);
    }
  };

  Array.from(root.childNodes).forEach(processNode);
  flushInline();

  if (normalizedNodes.length === 0) {
    return [sectionHtml];
  }

  const pages: string[] = [];
  let currentPageNodes: Element[] = [];
  let currentHeight = 0;

  const flushPage = () => {
    if (currentPageNodes.length === 0) return;
    const pageWrap = doc.createElement('div');
    currentPageNodes.forEach(n => pageWrap.appendChild(n.cloneNode(true)));
    pages.push(pageWrap.innerHTML);
    currentPageNodes = [];
    currentHeight = 0;
  };

  for (let i = 0; i < normalizedNodes.length; i++) {
    const child = normalizedNodes[i];
    const estimatedH = estimateBlockHeight(child);
    const tag = child.tagName.toLowerCase();
    const isHeading = /^h[1-6]$/i.test(tag);
    const textContent = (child.textContent || '').trim();
    const isCaption = isHeading || /^(table|figure|fig\.)\s+[0-9ivx]+/i.test(textContent);

    // Keep-with-next: if child is a heading or caption, ensure it has at least following content buffer
    let requiredH = estimatedH;
    if (isCaption) {
      if (i + 1 < normalizedNodes.length) {
        requiredH += Math.min(220, Math.max(90, estimateBlockHeight(normalizedNodes[i + 1])));
      } else {
        requiredH += 80;
      }
    }

    // Split multi-item lists (ul / ol) if exceeding page height
    if ((tag === 'ul' || tag === 'ol') && child.children.length > 1 && (currentHeight + estimatedH > printableHeight)) {
      const lis = Array.from(child.children);
      let curList = doc.createElement(tag);
      Array.from(child.attributes).forEach(attr => curList.setAttribute(attr.name, attr.value));
      let curListH = 16;

      for (let liIdx = 0; liIdx < lis.length; liIdx++) {
        const li = lis[liIdx];
        const liLen = (li.textContent || '').trim().length;
        const liH = Math.max(1, Math.ceil(liLen / 60)) * 22 + 6;

        if (currentPageNodes.length > 0 && (currentHeight + curListH + liH > printableHeight)) {
          if (curList.children.length > 0) {
            currentPageNodes.push(curList);
          }
          const pageWrap = doc.createElement('div');
          currentPageNodes.forEach(n => pageWrap.appendChild(n.cloneNode(true)));
          pages.push(pageWrap.innerHTML);
          currentPageNodes = [];
          currentHeight = 0;

          curList = doc.createElement(tag);
          Array.from(child.attributes).forEach(attr => curList.setAttribute(attr.name, attr.value));
          curList.appendChild(li.cloneNode(true));
          curListH = 16 + liH;
        } else {
          curList.appendChild(li.cloneNode(true));
          curListH += liH;
        }
      }
      if (curList.children.length > 0) {
        currentPageNodes.push(curList);
        currentHeight += curListH;
      }
      continue;
    }

    // Split multi-row tables if exceeding page height
    if (tag === 'table' && (currentHeight + estimatedH > printableHeight)) {
      const tableEl = child as HTMLTableElement;
      const thead = tableEl.querySelector('thead');
      const rows = Array.from(tableEl.querySelectorAll('tbody tr'));
      if (rows.length > 1) {
        let curTable = doc.createElement('table');
        Array.from(tableEl.attributes).forEach(attr => curTable.setAttribute(attr.name, attr.value));
        if (thead) curTable.appendChild(thead.cloneNode(true));
        let curTbody = doc.createElement('tbody');
        curTable.appendChild(curTbody);
        let curTableH = thead ? 36 : 10;

        for (let rIdx = 0; rIdx < rows.length; rIdx++) {
          const tr = rows[rIdx];
          let maxCellLines = 1;
          tr.querySelectorAll('td, th').forEach(cell => {
            const cLen = (cell.textContent || '').trim().length;
            maxCellLines = Math.max(maxCellLines, Math.ceil(cLen / 22));
          });
          const rowH = maxCellLines * 24 + 18;

          if (currentPageNodes.length > 0 && (currentHeight + curTableH + rowH > printableHeight)) {
            if (curTbody.children.length > 0) {
              currentPageNodes.push(curTable);
            }
            const pageWrap = doc.createElement('div');
            currentPageNodes.forEach(n => pageWrap.appendChild(n.cloneNode(true)));
            pages.push(pageWrap.innerHTML);
            currentPageNodes = [];
            currentHeight = 0;

            curTable = doc.createElement('table');
            Array.from(tableEl.attributes).forEach(attr => curTable.setAttribute(attr.name, attr.value));
            if (thead) curTable.appendChild(thead.cloneNode(true));
            curTbody = doc.createElement('tbody');
            curTable.appendChild(curTbody);
            curTbody.appendChild(tr.cloneNode(true));
            curTableH = (thead ? 36 : 10) + rowH;
          } else {
            curTbody.appendChild(tr.cloneNode(true));
            curTableH += rowH;
          }
        }
        if (curTbody.children.length > 0) {
          currentPageNodes.push(curTable);
          currentHeight += curTableH;
        }
        continue;
      }
    }

    // Flow paragraphs line-by-line across pages (Word-style page jump).
    // If the paragraph does not fit the space left on this page, keep the lines
    // that fit and carry the remainder to the next page.
    if (tag === 'p' && (currentHeight + estimatedH > printableHeight)) {
      const available = printableHeight - currentHeight;
      const split = splitParagraphToFit(child, available);
      if (split) {
        currentPageNodes.push(split.firstEl);
        currentHeight += split.firstHeight;
        flushPage();

        let remainder: HTMLElement | null = split.restEl;
        while (remainder) {
          const remH = estimateBlockHeight(remainder);
          if (currentHeight + remH <= printableHeight) {
            currentPageNodes.push(remainder);
            currentHeight += remH;
            break;
          }
          const splitAgain = splitParagraphToFit(remainder, printableHeight - currentHeight);
          if (!splitAgain) {
            if (currentPageNodes.length > 0) flushPage();
            currentPageNodes.push(remainder);
            currentHeight = remH;
            break;
          }
          currentPageNodes.push(splitAgain.firstEl);
          currentHeight += splitAgain.firstHeight;
          flushPage();
          remainder = splitAgain.restEl;
        }
        continue;
      }
    }

    if (currentPageNodes.length > 0 && (currentHeight + requiredH > printableHeight)) {
      const pageWrap = doc.createElement('div');
      currentPageNodes.forEach(n => pageWrap.appendChild(n.cloneNode(true)));
      pages.push(pageWrap.innerHTML);
      currentPageNodes = [child];
      currentHeight = estimatedH;
    } else {
      currentPageNodes.push(child);
      currentHeight += estimatedH;
    }
  }

  if (currentPageNodes.length > 0) {
    const pageWrap = doc.createElement('div');
    currentPageNodes.forEach(n => pageWrap.appendChild(n.cloneNode(true)));
    pages.push(pageWrap.innerHTML);
  }

  return pages.length > 0 ? pages : [sectionHtml];
}

// Helper to accurately split HTML into pages based on explicit page breaks or printable height
export function splitHtmlIntoPages(fullHtml: string, printableHeight: number = 864): string[] {
  if (!fullHtml || fullHtml.trim() === '') {
    return ['<p><br></p>'];
  }

  // Automatic page boundaries are soft: strip them so margin/spacing changes can
  // reflow the whole document. Only explicit user page breaks stay hard.
  const softBreakRegex = /<div(?![^>]*office-explicit-page-break)[^>]*class="[^"]*office-page-break[^"]*"[^>]*>[\s\S]*?<\/div>/gi;
  const flowHtml = fullHtml.replace(softBreakRegex, '');

  // A hard break must survive every re-pagination round trip. The canvas rebuilds
  // the document from the page editors' innerHTML, so the marker has to stay
  // attached to the page it terminates instead of being consumed by the split.
  const breakRegex = /(<div[^>]*class="[^"]*office-explicit-page-break[^"]*"[^>]*>[\s\S]*?<\/div>|<div[^>]*data-explicit-break="1"[^>]*>[\s\S]*?<\/div>|<!--\s*office-page-break\s*-->)/gi;

  // Split into segments, keeping each marker with the segment it terminates.
  const segments: Array<{ html: string; marker: string }> = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  breakRegex.lastIndex = 0;
  while ((match = breakRegex.exec(flowHtml)) !== null) {
    segments.push({ html: flowHtml.slice(cursor, match.index), marker: match[0] });
    cursor = match.index + match[0].length;
  }
  segments.push({ html: flowHtml.slice(cursor), marker: '' });

  const finalPages: string[] = [];
  for (const segment of segments) {
    const sectionHtml = segment.html.trim();

    if (!sectionHtml) {
      // A break with no content still has to stay attached to the page before it.
      if (segment.marker && finalPages.length > 0) {
        finalPages[finalPages.length - 1] += segment.marker;
      }
      continue;
    }

    // Exact-layout pages (converted PDFs) carry their own fixed geometry and must not be re-flowed
    if (sectionHtml.includes('data-office-exact="1"') || sectionHtml.includes('office-pdf-exact')) {
      finalPages.push(sectionHtml + segment.marker);
      continue;
    }

    // Paginate flow sections to fit within printableHeight
    const subPages = paginateSection(sectionHtml, printableHeight);
    if (subPages.length > 0 && segment.marker) {
      subPages[subPages.length - 1] += segment.marker;
    }
    finalPages.push(...subPages);
  }

  return finalPages.length > 0 ? finalPages : ['<p><br></p>'];
}

/** Shows this page's number wherever an imported header or footer had a page field. */
const numberPageFields = (html: string, page: number, total: number) =>
  html.replace(/(<span data-page-field="(PAGE|NUMPAGES)">)[^<]*/g, (_match, open, field) => `${open}${field === 'NUMPAGES' ? total : page}`);

export const WordCanvas = forwardRef<WordCanvasHandle, WordCanvasProps>(({
  html,
  settings,
  zoom,
  onZoomChange,
  viewMode,
  onChange,
  onPageCountChange,
  currentPage = 1,
  onCurrentPageChange,
  containerRef,
  editorRef: externalEditorRef,
  header,
  footer,
  onUpdateHeader,
  onUpdateFooter,
  shapes = [],
  icons = [],
  selectedObjectId = null,
  onSelectObject = () => {},
  onUpdateShape = () => {},
  onDeleteShape = () => {},
  onUpdateIcon = () => {},
  onDeleteIcon = () => {},
  inkStrokes = [],
  activeDrawTool = 'select',
  penColor = '#000000',
  penWidth = 2,
  onInkStrokesChange = () => {},
  decoration,
  onScroll,
  onFormatText,
  onAddComment
}, ref) => {
  // Dimensions
  const isLandscape = settings.orientation === 'landscape';
  const isA4 = settings.size === 'A4';
  const isLegal = settings.size === 'Legal';
  
  let baseWidth = 816; // Letter portrait (8.5" x 96dpi)
  let baseHeight = 1056; // Letter portrait (11" x 96dpi)

  if (isA4) {
    baseWidth = 794; // A4 portrait (210mm)
    baseHeight = 1123; // A4 portrait (297mm)
  } else if (isLegal) {
    baseWidth = 816; // US Legal portrait (8.5in)
    baseHeight = 1344; // US Legal portrait (14in)
  }

  if (isLandscape) {
    const temp = baseWidth;
    baseWidth = baseHeight;
    baseHeight = temp;
  }

  const isZeroMargins = (settings.margins.top + settings.margins.bottom + settings.margins.left + settings.margins.right) === 0;
  const printableHeight = isZeroMargins
    ? baseHeight
    : Math.max(300, baseHeight - (settings.margins.top + settings.margins.bottom) * 96 - 12);
  const printableWidth = isZeroMargins
    ? baseWidth
    : Math.max(300, baseWidth - (settings.margins.left + settings.margins.right) * 96);
  const paddingStyle = isZeroMargins
    ? '0px'
    : `${settings.margins.top * 96}px ${settings.margins.right * 96}px ${settings.margins.bottom * 96}px ${settings.margins.left * 96}px`;

  // Multi-page state
  paginationMeasure = { width: printableWidth, font: themeFontFor(decoration?.theme) };
  const [pages, setPages] = useState<string[]>(() => splitHtmlIntoPages(html, printableHeight));
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [isHeaderActive, setIsHeaderActive] = useState(false);
  const [isFooterActive, setIsFooterActive] = useState(false);

  const pageEditorsRef = useRef<(HTMLDivElement | null)[]>([]);
  const pageSheetsRef = useRef<(HTMLDivElement | null)[]>([]);
  const overflowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSentHtmlRef = useRef<string>(html);
  const isLocalEditRef = useRef<boolean>(false);
  const pagesRef = useRef<string[]>(pages);
  const lastLayoutKeyRef = useRef<string>('');
  const pendingCaretBookmarkRef = useRef<CaretBookmark | null>(null);

  const layoutKey = `${baseWidth}:${baseHeight}:${printableWidth}:${printableHeight}`;

  // Floating Selection Mini-Toolbar
  const [miniToolbar, setMiniToolbar] = useState<{ visible: boolean; position: { top: number; left: number } }>({
    visible: false,
    position: { top: 0, left: 0 }
  });

  const updateMiniToolbar = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount || !sel.toString().trim()) {
      setMiniToolbar(prev => prev.visible ? { visible: false, position: { top: 0, left: 0 } } : prev);
      return;
    }
    const range = sel.getRangeAt(0);
    const ed = range.commonAncestorContainer;
    const isInsideEditor = ed && (ed.nodeType === 1 ? (ed as Element).closest('.word-editor-body') : ed.parentElement?.closest('.word-editor-body'));
    if (!isInsideEditor) {
      setMiniToolbar(prev => prev.visible ? { visible: false, position: { top: 0, left: 0 } } : prev);
      return;
    }
    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;
    setMiniToolbar({
      visible: true,
      position: {
        top: Math.max(12, rect.top - 46),
        left: Math.max(16, rect.left + rect.width / 2 - 160)
      }
    });
  }, []);

  useEffect(() => {
    const handleMouseUp = () => {
      setTimeout(updateMiniToolbar, 30);
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.shiftKey) setTimeout(updateMiniToolbar, 30);
      else setMiniToolbar({ visible: false, position: { top: 0, left: 0 } });
    };
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('keyup', handleKeyUp);
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('keyup', handleKeyUp);
    };
  }, [updateMiniToolbar]);

  // Cross-page drag selection: pages are separate contentEditable hosts, so the browser
  // clamps a drag to the page it started in. Extend the selection manually across pages.
  useEffect(() => {
    let anchor: { node: Node; offset: number; host: Element } | null = null;
    const caretAt = (x: number, y: number): { node: Node; offset: number } | null => {
      const doc = document as any;
      if (doc.caretPositionFromPoint) {
        const p = doc.caretPositionFromPoint(x, y);
        return p ? { node: p.offsetNode, offset: p.offset } : null;
      }
      const r = doc.caretRangeFromPoint?.(x, y);
      return r ? { node: r.startContainer, offset: r.startOffset } : null;
    };
    const onDown = (e: MouseEvent) => {
      anchor = null;
      if (e.button !== 0 || e.shiftKey) return;
      const host = (e.target as HTMLElement | null)?.closest?.('.word-editor-body');
      if (!host) return;
      const pos = caretAt(e.clientX, e.clientY);
      if (pos) anchor = { ...pos, host };
    };
    const onMove = (e: MouseEvent) => {
      if (!anchor || e.buttons !== 1) return;
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const host = under?.closest?.('.word-editor-body');
      if (!host || host === anchor.host) return;
      const pos = caretAt(e.clientX, e.clientY);
      const sel = window.getSelection();
      if (pos && sel) {
        sel.setBaseAndExtent(anchor.node, anchor.offset, pos.node, pos.offset);
      }
    };
    const onUp = () => { anchor = null; };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
  }, []);

  const handleMiniToolbarFormat = (command: string, value?: any) => {
    if (onFormatText) {
      onFormatText(command, value);
    } else {
      document.execCommand(command, false, value);
      handleInput(activePageIndex);
    }
  };

  const handleMiniToolbarComment = () => {
    const sel = window.getSelection();
    const anchorText = sel?.toString() || '';
    const commentText = prompt('Enter comment for selected text:');
    if (commentText && commentText.trim()) {
      const anchorId = 'anchor_' + Date.now();
      onAddComment?.(commentText.trim(), anchorText, anchorId);
    }
    setMiniToolbar({ visible: false, position: { top: 0, left: 0 } });
  };

  // LibreOffice-style Table Tools Floating Bar
  const [tableTools, setTableTools] = useState<{
    visible: boolean;
    position: { top: number; left: number };
    cell: HTMLTableCellElement | null;
  }>({
    visible: false,
    position: { top: 0, left: 0 },
    cell: null
  });

  const handleEditorClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const cell = target.closest('td, th') as HTMLTableCellElement | null;
    if (cell) {
      const rect = cell.getBoundingClientRect();
      const tableRect = cell.closest('table')?.getBoundingClientRect() || rect;
      setTableTools({
        visible: true,
        position: {
          top: Math.max(12, tableRect.top - 38),
          left: Math.max(16, tableRect.left)
        },
        cell
      });
    } else {
      setTableTools({ visible: false, position: { top: 0, left: 0 }, cell: null });
    }

    // Footnote navigation
    const fnRef = target.closest('.word-footnote-ref') as HTMLElement | null;
    if (fnRef) {
      const pageEl = target.closest('.office-word-page');
      const fnSection = pageEl?.querySelector('.word-footnotes-section');
      if (fnSection) {
        fnSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
        (fnSection as HTMLElement).style.outline = '2px solid #0f6cbd';
        setTimeout(() => { (fnSection as HTMLElement).style.outline = ''; }, 1200);
      }
    }
  };

  // Synchronize when external html changes (new document load, template selection, undo/redo)
  useEffect(() => {
    const layoutChanged = lastLayoutKeyRef.current !== layoutKey;
    lastLayoutKeyRef.current = layoutKey;

    // A page-size or margin change must repaginate even when the HTML string
    // has not changed. This was previously skipped because the HTML matched
    // lastSentHtmlRef, leaving the editor visually stale after Layout actions.
    if (layoutChanged) {
      // A different document was loaded (its html no longer matches what this
      // canvas last sent), so the incoming html wins over the live editors.
      const incomingDocument = html !== lastSentHtmlRef.current;
      const livePageHtml = pageEditorsRef.current.filter(Boolean).map(editor => editor!.innerHTML);
      const sourceHtml = incomingDocument
        ? html
        : (livePageHtml.length > 0
          ? livePageHtml.join('')
          : (pagesRef.current.length > 0 ? pagesRef.current.join('') : html));
      const newPages = splitHtmlIntoPages(sourceHtml, printableHeight);
      pagesRef.current = newPages;
      setPages(newPages);
      onPageCountChange(newPages.length);
      return;
    }

    // If local edit is in progress or pending sync, do not let stale external html overwrite.
    if (isLocalEditRef.current || syncTimerRef.current !== null || html === lastSentHtmlRef.current) return;
    lastSentHtmlRef.current = html;
    const newPages = splitHtmlIntoPages(html, printableHeight);
    pagesRef.current = newPages;
    setPages(newPages);
    onPageCountChange(newPages.length);
    newPages.forEach((pageHtml, idx) => {
      const editor = pageEditorsRef.current[idx];
      if (editor && editor.innerHTML !== pageHtml) {
        editor.innerHTML = pageHtml;
      }
    });
  }, [html, layoutKey, printableHeight, onPageCountChange]);

  // Ensure DOM innerHTML strictly matches pages state on external updates (undo, redo)
  useEffect(() => {
    pages.forEach((pageHtml, idx) => {
      const editor = pageEditorsRef.current[idx];
      if (editor && editor.innerHTML !== pageHtml) {
        editor.innerHTML = pageHtml;
      }
    });

    if (isLocalEditRef.current) isLocalEditRef.current = false;

    const bookmark = pendingCaretBookmarkRef.current;
    if (bookmark) {
      const pageIndex = Math.min(bookmark.pageIndex, pages.length - 1);
      const editor = pageEditorsRef.current[pageIndex];
      if (editor) {
        // Focus first: focusing a contentEditable host can reset the selection,
        // so the caret must be restored afterwards.
        editor.focus();
        const restored = restoreCaretBookmark(editor, { ...bookmark, pageIndex });
        if (restored) {
          setActivePageIndex(pageIndex);
          onCurrentPageChange?.(pageIndex + 1);
          if (externalEditorRef) externalEditorRef.current = editor;
        } else {
          focusAndPlaceCaret(Math.min(activePageIndex, pages.length - 1), true);
        }
      } else {
        focusAndPlaceCaret(Math.min(activePageIndex, pages.length - 1), true);
      }
      pendingCaretBookmarkRef.current = null;
    }
  }, [pages]);

  // Keep externalEditorRef pointed to the currently active page editor
  useEffect(() => {
    const currentEditor = pageEditorsRef.current[activePageIndex] || pageEditorsRef.current[0];
    if (externalEditorRef && currentEditor) {
      externalEditorRef.current = currentEditor;
    }
  }, [activePageIndex, externalEditorRef, pages]);

  // Support Ctrl + MouseWheel Zooming on canvas
  useEffect(() => {
    const scroller = containerRef?.current;
    if (!scroller || !onZoomChange) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 5 : -5;
        onZoomChange(Math.max(50, Math.min(200, zoom + delta)));
      }
    };

    scroller.addEventListener('wheel', handleWheel, { passive: false });
    return () => scroller.removeEventListener('wheel', handleWheel);
  }, [containerRef, zoom, onZoomChange]);

  // Auto-focus and place active blinking cursor (|) at start/end of page editor
  const focusAndPlaceCaret = useCallback((pageIndex = 0, atEnd = false) => {
    const editor = pageEditorsRef.current[pageIndex] || pageEditorsRef.current[0];
    if (!editor) return;

    editor.focus();
    setActivePageIndex(pageIndex);
    if (externalEditorRef) {
      externalEditorRef.current = editor;
    }

    try {
      const sel = window.getSelection();
      if (!sel) return;

      const range = document.createRange();

      if (!editor.hasChildNodes() || !editor.innerHTML.trim()) {
        editor.innerHTML = '<p><br></p>';
      }

      if (atEnd) {
        let lastEl = editor.lastElementChild as HTMLElement | null;
        // Skip trailing page-break markers: they are hidden and cannot hold a caret.
        while (lastEl && isPageBreakMarker(lastEl)) {
          const prev = lastEl.previousElementSibling as HTMLElement | null;
          if (!prev) break;
          lastEl = prev;
        }
        if (!lastEl) {
          const newP = document.createElement('p');
          newP.innerHTML = '<br>';
          const marker = editor.lastElementChild;
          if (marker) editor.insertBefore(newP, marker);
          else editor.appendChild(newP);
          lastEl = newP;
        }

        // If the last element is non-text block (table, img, hr, exact-pdf), append a paragraph so user can type
        const tag = lastEl.tagName.toLowerCase();
        if (tag === 'table' || tag === 'img' || tag === 'hr' || (tag === 'div' && lastEl.classList.contains('office-pdf-exact'))) {
          const newP = document.createElement('p');
          newP.innerHTML = '<br>';
          editor.appendChild(newP);
          lastEl = newP;
        }

        // Place caret inside lastEl - walk to deepest last text node or br
        let targetNode: Node = lastEl;
        while (targetNode.lastChild) {
          targetNode = targetNode.lastChild;
        }

        if (targetNode.nodeType === Node.TEXT_NODE) {
          range.setStart(targetNode, (targetNode.nodeValue || '').length);
        } else if (targetNode.nodeName === 'BR') {
          range.setStartBefore(targetNode);
        } else {
          range.selectNodeContents(targetNode);
          range.collapse(false);
        }
      } else {
        // At start of page
        let firstEl = editor.firstElementChild as HTMLElement | null;
        // Skip leading page-break markers for the same reason as trailing ones.
        while (firstEl && isPageBreakMarker(firstEl)) {
          const next = firstEl.nextElementSibling as HTMLElement | null;
          if (!next) break;
          firstEl = next;
        }
        if (!firstEl) {
          const newP = document.createElement('p');
          newP.innerHTML = '<br>';
          editor.insertBefore(newP, editor.firstElementChild);
          firstEl = newP;
        }
        let targetNode: Node = firstEl;
        while (targetNode.firstChild) {
          targetNode = targetNode.firstChild;
        }
        if (targetNode.nodeType === Node.TEXT_NODE) {
          range.setStart(targetNode, 0);
        } else if (targetNode.nodeName === 'BR') {
          range.setStartBefore(targetNode);
        } else {
          range.setStart(targetNode, 0);
        }
      }

      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch {
      editor.focus();
    }
  }, [externalEditorRef]);

  // When document mounts or external html loads, auto-focus editor and position blinking cursor
  useEffect(() => {
    const timer = setTimeout(() => {
      focusAndPlaceCaret(0, false);
    }, 60);
    return () => clearTimeout(timer);
  }, [focusAndPlaceCaret]);

  // Notify parent of total pages on mount & pages update
  useEffect(() => {
    onPageCountChange(pages.length);
  }, [pages.length, onPageCountChange]);

  // Commit changes to parent with high-performance debouncing and zero DOM thrashing
  const commitPagesChange = useCallback((updatedPages: string[], immediate: boolean = false) => {
    pagesRef.current = updatedPages;
    setPages(updatedPages);
    const fullHtml = updatedPages.join(PAGE_BREAK_MARKER);
    lastSentHtmlRef.current = fullHtml;

    // Fast text extraction without creating heavy DOM nodes or forcing layout reflow
    const rawText = fullHtml
      .replace(/<style[^>]*>[\s\S]*?<\/style>|<script[^>]*>[\s\S]*?<\/script>|<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim();

    onPageCountChange(updatedPages.length);

    if (immediate) {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
      onChange(fullHtml, rawText, true);
    } else {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => {
        syncTimerRef.current = null;
        onChange(fullHtml, rawText, false);
      }, 200);
    }
  }, [onChange, onPageCountChange]);

  // Repaginate the entire document across standard-height pages
  const repaginateDocument = useCallback((focusPageIndex?: number) => {
    const pageBodies = pageEditorsRef.current;
    const caretPageIndex = focusPageIndex !== undefined ? focusPageIndex : activePageIndex;
    const activeEditor = pageBodies[caretPageIndex];
    const caretBookmark = activeEditor ? placeCaretBookmark(activeEditor) : null;
    const currentHtmls = pages.map((pageHtml, idx) => {
      const ed = pageBodies[idx];
      return ed ? ed.innerHTML : pageHtml;
    });
    const fullHtml = currentHtmls.join('');
    const splitPages = splitHtmlIntoPages(fullHtml, printableHeight);
    const extracted = caretBookmark
      ? extractCaretBookmark(splitPages, caretBookmark)
      : { pages: splitPages, bookmark: null };
    const newPages = extracted.pages;

    pendingCaretBookmarkRef.current = extracted.bookmark;
    isLocalEditRef.current = true;
    commitPagesChange(newPages, true);

    const targetIdx = Math.min(Math.max(0, caretPageIndex), newPages.length - 1);
    setActivePageIndex(targetIdx);
    onCurrentPageChange?.(targetIdx + 1);

  }, [pages, printableHeight, commitPagesChange, activePageIndex, onCurrentPageChange, externalEditorRef]);

  // Imperative actions exposed to parent (WordApp)
  useImperativeHandle(ref, () => ({
    insertBlankPage: () => {
      const insertAt = activePageIndex + 1;
      const newPages = [...pages];
      newPages.splice(insertAt, 0, '<p><br></p>');
      isLocalEditRef.current = true;
      commitPagesChange(newPages, true);
      setActivePageIndex(insertAt);
      onCurrentPageChange?.(insertAt + 1);
      setTimeout(() => {
        const sheet = pageSheetsRef.current[insertAt];
        sheet?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        focusAndPlaceCaret(insertAt, false);
      }, 40);
    },
    insertPageBreak: () => {
      const activeEd = pageEditorsRef.current[activePageIndex];
      let splitHtml = '<p><br></p>';
      
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && activeEd && activeEd.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        const clonedRange = range.cloneRange();
        clonedRange.selectNodeContents(activeEd);
        clonedRange.setStart(range.endContainer, range.endOffset);
        const extracted = clonedRange.extractContents();
        const tempDiv = document.createElement('div');
        tempDiv.appendChild(extracted);
        if (tempDiv.innerHTML.trim()) {
          splitHtml = tempDiv.innerHTML;
        }
      }

      const insertAt = activePageIndex + 1;
      const newPages = [...pages];
      if (activeEd) {
        newPages[activePageIndex] = (activeEd.innerHTML || '<p><br></p>') + EXPLICIT_PAGE_BREAK_MARKER;
      }
      newPages.splice(insertAt, 0, splitHtml);
      isLocalEditRef.current = true;
      commitPagesChange(newPages, true);
      setActivePageIndex(insertAt);
      onCurrentPageChange?.(insertAt + 1);
      setTimeout(() => {
        const sheet = pageSheetsRef.current[insertAt];
        sheet?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        focusAndPlaceCaret(insertAt, false);
      }, 40);
    },
    focusActivePage: (atEnd = false) => {
      focusAndPlaceCaret(activePageIndex, atEnd);
    },
    scrollToPage: (pageIndex: number) => {
      const sheet = pageSheetsRef.current[pageIndex];
      sheet?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActivePageIndex(pageIndex);
      onCurrentPageChange?.(pageIndex + 1);
    },
    getTotalPages: () => pages.length,
    getCurrentPage: () => activePageIndex + 1,
    insertCleanHtml: (cleanHtml: string) => {
      const ed = pageEditorsRef.current[activePageIndex] || pageEditorsRef.current[0];
      if (ed) {
        ed.focus();
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && ed.contains(sel.anchorNode)) {
          const range = sel.getRangeAt(0);
          range.deleteContents();
          const temp = document.createElement('div');
          temp.innerHTML = cleanHtml;
          const frag = document.createDocumentFragment();
          let n: Node | null;
          let last: Node | null = null;
          while ((n = temp.firstChild)) {
            last = frag.appendChild(n);
          }
          range.insertNode(frag);
          if (last) {
            range.setStartAfter(last);
            range.collapse(true);
            sel.removeAllRanges();
            sel.addRange(range);
          }
        } else {
          ed.innerHTML += cleanHtml;
        }
        repaginateDocument(activePageIndex);
      }
    },
    repaginate: () => {
      repaginateDocument(activePageIndex);
    }
  }));

  // Handle Input on specific page
  const handleInput = (pageIndex: number) => {
    const editor = pageEditorsRef.current[pageIndex];
    if (!editor) return;

    const currentHtml = editor.innerHTML;
    const updatedPages = [...pages];
    updatedPages[pageIndex] = currentHtml;

    isLocalEditRef.current = true;
    commitPagesChange(updatedPages, false);

    // If editor has overflowed printable height, trigger reflow after typing pause
    if (editor.scrollHeight > printableHeight + 4) {
      if (overflowTimerRef.current) clearTimeout(overflowTimerRef.current);
      overflowTimerRef.current = setTimeout(() => {
        repaginateDocument(pageIndex);
      }, 80);
    }
  };

  // Smart Paste Handler on specific page
  const handlePaste = (pageIndex: number, e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rawHtml = e.clipboardData.getData('text/html') || '';
    const rawText = e.clipboardData.getData('text/plain') || '';

    const cleanHtml = cleanAndSanitizePastedHtml(rawHtml, rawText);

    const ed = pageEditorsRef.current[pageIndex];
    if (ed) {
      ed.focus();
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && ed.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const temp = document.createElement('div');
        temp.innerHTML = cleanHtml;
        const frag = document.createDocumentFragment();
        let n: Node | null;
        let last: Node | null = null;
        while ((n = temp.firstChild)) {
          last = frag.appendChild(n);
        }
        range.insertNode(frag);
        if (last) {
          range.setStartAfter(last);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
        }
      } else {
        ed.innerHTML += cleanHtml;
      }
      repaginateDocument(pageIndex);
    }
  };

  // Keyboard shortcut: Ctrl+Enter (Insert Page Break) & Natural Enter overflow
  const handleKeyDown = (pageIndex: number, e: React.KeyboardEvent<HTMLDivElement>) => {
    // Select All across every page (each page is its own contentEditable host)
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'a') {
      const editors = pageEditorsRef.current.filter(Boolean) as HTMLDivElement[];
      const sel = window.getSelection();
      if (editors.length > 1 && sel) {
        e.preventDefault();
        const range = document.createRange();
        range.setStart(editors[0], 0);
        range.setEnd(editors[editors.length - 1], editors[editors.length - 1].childNodes.length);
        sel.removeAllRanges();
        sel.addRange(range);
        return;
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      const activeEd = pageEditorsRef.current[pageIndex];
      let splitHtml = '<p><br></p>';
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && activeEd && activeEd.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        const clonedRange = range.cloneRange();
        clonedRange.selectNodeContents(activeEd);
        clonedRange.setStart(range.endContainer, range.endOffset);
        const extracted = clonedRange.extractContents();
        const tempDiv = document.createElement('div');
        tempDiv.appendChild(extracted);
        if (tempDiv.innerHTML.trim()) {
          splitHtml = tempDiv.innerHTML;
        }
      }

      const insertAt = pageIndex + 1;
      const newPages = [...pages];
      if (activeEd) {
        newPages[pageIndex] = (activeEd.innerHTML || '<p><br></p>') + EXPLICIT_PAGE_BREAK_MARKER;
      }
      newPages.splice(insertAt, 0, splitHtml);
      isLocalEditRef.current = true;
      setPages(newPages);
      commitPagesChange(newPages, true);
      setActivePageIndex(insertAt);
      onCurrentPageChange?.(insertAt + 1);
      setTimeout(() => {
        const sheet = pageSheetsRef.current[insertAt];
        sheet?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        focusAndPlaceCaret(insertAt, false);
      }, 40);
      return;
    }

    // Backspace/Delete at a page boundary should merge with adjacent page text.
    // Keep the browser's native key behavior for all other caret positions.
    if ((e.key === 'Backspace' || e.key === 'Delete') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const editor = pageEditorsRef.current[pageIndex];
      const caretEdge = editor ? getCaretEdge(editor) : null;
      if (editor && caretEdge === 'start' && e.key === 'Backspace' && pageIndex > 0) {
        e.preventDefault();
        mergePageAtCaret(pageIndex, 'start');
        return;
      }
      if (editor && caretEdge === 'end' && e.key === 'Delete' && pageIndex < pages.length - 1) {
        e.preventDefault();
        mergePageAtCaret(pageIndex, 'end');
        return;
      }
    }

  };

  const mergePageAtCaret = (pageIndex: number, edge: 'start' | 'end') => {
    const current = pageEditorsRef.current[pageIndex];
    const adjacent = pageEditorsRef.current[edge === 'start' ? pageIndex - 1 : pageIndex + 1];
    if (!current || !adjacent) return;

    const previousIndex = edge === 'start' ? pageIndex - 1 : pageIndex;
    const previous = pageEditorsRef.current[previousIndex];
    const next = pageEditorsRef.current[previousIndex + 1];
    if (!previous || !next) return;

    const left = document.createElement('div');
    const right = document.createElement('div');
    left.innerHTML = previous.innerHTML;
    right.innerHTML = next.innerHTML;
    const lastParagraph = left.lastElementChild;
    const firstParagraph = right.firstElementChild;
    const caretBookmark = `office-caret-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    if (lastParagraph?.tagName === 'P' && firstParagraph?.tagName === 'P') {
      const placeholderBreak = lastParagraph.lastElementChild;
      if (placeholderBreak?.tagName === 'BR' && lastParagraph.textContent?.trim() === '') placeholderBreak.remove();
      const bookmark = document.createElement('span');
      bookmark.setAttribute('data-office-caret-bookmark', caretBookmark);
      lastParagraph.appendChild(bookmark);
      while (firstParagraph.firstChild) lastParagraph.appendChild(firstParagraph.firstChild);
      firstParagraph.remove();
    } else if (lastParagraph) {
      const bookmark = document.createElement('span');
      bookmark.setAttribute('data-office-caret-bookmark', caretBookmark);
      lastParagraph.appendChild(bookmark);
    } else {
      return;
    }
    const leftHtml = left.innerHTML;
    const rightHtml = right.innerHTML;
    const mergedHtml = `${leftHtml}${rightHtml}`;
    const combined = [...pages];
    combined[previousIndex] = mergedHtml;
    combined.splice(previousIndex + 1, 1);
    const extracted = extractCaretBookmark(combined, caretBookmark);
    pendingCaretBookmarkRef.current = extracted.bookmark;
    isLocalEditRef.current = true;
    commitPagesChange(extracted.pages, true);
    setActivePageIndex(previousIndex);
    onCurrentPageChange?.(previousIndex + 1);
    pageSheetsRef.current[previousIndex]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  // Theme typography
  let themeFont = 'Aptos, Calibri, Segoe UI, sans-serif';
  if (decoration?.theme === 'facet') themeFont = 'Georgia, serif';
  if (decoration?.theme === 'integral') themeFont = 'Garamond, serif';
  if (decoration?.theme === 'ion') themeFont = 'Trebuchet MS, sans-serif';
  if (decoration?.theme === 'organic') themeFont = 'Arial, sans-serif';
  if (decoration?.theme === 'retrospect') themeFont = 'Times New Roman, serif';

  // Page Border style
  let pageBorderStyle = 'none';
  if (decoration?.pageBorder === 'box') {
    pageBorderStyle = `2px solid ${decoration.pageBorderColor || '#201f1e'}`;
  } else if (decoration?.pageBorder === 'double') {
    pageBorderStyle = `3px double ${decoration.pageBorderColor || '#0078d4'}`;
  } else if (decoration?.pageBorder === 'shadow') {
    pageBorderStyle = `1px solid ${decoration.pageBorderColor || '#0078d4'}`;
  }

  // Scroll detection: update current page based on viewport
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    onScroll?.(e);
    const container = containerRef?.current;
    if (!container) return;

    const scrollTop = container.scrollTop;
    const pageTotalHeight = (baseHeight * (zoom / 100)) + 28;
    const visiblePageIndex = Math.max(0, Math.min(pages.length - 1, Math.round(scrollTop / pageTotalHeight)));
    if (visiblePageIndex !== activePageIndex) {
      setActivePageIndex(visiblePageIndex);
      onCurrentPageChange?.(visiblePageIndex + 1);
    }
  };

  return (
    <div 
      className="word-canvas-scroller" 
      ref={containerRef}
      onScroll={handleScroll}
      style={{
        backgroundColor: viewMode === 'read' ? '#fcfbf9' : '#f3f3f3',
        cursor: activeDrawTool !== 'select' ? 'crosshair' : 'default',
        padding: '24px 16px 80px 16px'
      }}
      onClick={() => {
        onSelectObject(null);
        setIsHeaderActive(false);
        setIsFooterActive(false);
      }}
    >
      {/* Zoom Layout Box: Expands scroll bounds so horizontal/vertical centering and scrolling remain in exact 100% sync */}
      <div 
        className="word-page-zoom-container"
        style={{
          width: viewMode === 'web' ? '100%' : baseWidth * (zoom / 100),
          minHeight: viewMode === 'web' ? 'auto' : baseHeight * (zoom / 100),
          display: 'flex',
          justifyContent: 'center',
          flexShrink: 0,
          position: 'relative',
          transition: 'width 0.15s ease'
        }}
      >
        <div 
          className="word-pages-container"
          style={{
            transform: viewMode === 'web' ? 'none' : `scale(${zoom / 100})`,
            transformOrigin: 'top center',
            gap: 28,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
          }}
        >
          {pages.map((pageHtml, pageIndex) => {
            const pageNum = pageIndex + 1;
            const total = pages.length;

            return (
              <React.Fragment key={pageIndex}>
                {/* Page Break Separator (between pages) */}
                {pageIndex > 0 && (
                  <div className="word-page-separator">
                    <div className="word-page-separator-line" />
                    <span className="word-page-separator-badge">
                      Page Break • Page {pageNum}
                    </span>
                  </div>
                )}

                {/* Physical Sheet of Paper (US Letter 816x1056px or A4 794x1123px) */}
                <div 
                  ref={el => { pageSheetsRef.current[pageIndex] = el; }}
                  className={`office-word-page ${isA4 ? 'a4' : ''} ${isLegal ? 'legal' : ''} ${isLandscape ? 'landscape' : ''}`}
                  data-page-number={pageNum}
                  style={{
                    position: 'relative',
                    width: viewMode === 'web' ? '100%' : baseWidth,
                    minHeight: viewMode === 'web' ? 'auto' : baseHeight,
                    height: viewMode === 'web' ? 'auto' : baseHeight,
                    maxHeight: viewMode === 'web' ? 'none' : baseHeight,
                    overflow: viewMode === 'web' ? 'visible' : 'hidden',
                    padding: paddingStyle,
                    backgroundColor: decoration?.pageColor || '#ffffff',
                    border: pageBorderStyle,
                    boxShadow: decoration?.pageBorder === 'shadow'
                      ? '0 12px 36px rgba(0,0,0,0.22), 0 0 0 2px #0078d4'
                      : (viewMode === 'web' ? 'none' : '0 1px 3px rgba(0,0,0,0.1), 0 4px 12px rgba(0,0,0,0.05)'),
                    fontFamily: themeFont,
                    boxSizing: 'border-box'
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsHeaderActive(false);
                    setIsFooterActive(false);
                    setActivePageIndex(pageIndex);
                    onCurrentPageChange?.(pageNum);
                    if (externalEditorRef && pageEditorsRef.current[pageIndex]) {
                      externalEditorRef.current = pageEditorsRef.current[pageIndex];
                    }
                    const target = e.target as HTMLElement;
                    // If clicking margin area OR clicking directly on the empty editor body
                    const hasRangeSelection = !!window.getSelection() && !window.getSelection()!.isCollapsed;
                    if (hasRangeSelection) return;
                    if (!target.closest('.word-editor-body') || target.classList.contains('word-editor-body')) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const clickY = e.clientY - rect.top;
                      const atEnd = clickY > rect.height * 0.45;
                      focusAndPlaceCaret(pageIndex, atEnd);
                    }
                  }}
                >
                  {/* Header Area inside Top Margin */}
                  <div 
                    className={`page-header-zone ${isHeaderActive ? 'active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsHeaderActive(true);
                      setIsFooterActive(false);
                      setActivePageIndex(pageIndex);
                    }}
                    title="Click to edit Header"
                    style={{
                      position: 'absolute',
                      top: Math.max(10, Math.round(settings.margins.top * 96 * 0.28)),
                      left: settings.margins.left * 96,
                      right: settings.margins.right * 96,
                      height: 22,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: header?.align === 'center' ? 'center' : (header?.align === 'right' ? 'flex-end' : 'space-between'),
                      borderBottom: isHeaderActive
                        ? '1.5px dashed #0078d4'
                        : (header?.enabled && (header?.text || header?.showPageNumber) ? '1px solid #cbd5e1' : 'none'),
                      paddingBottom: 2,
                      fontSize: 11,
                      color: '#64748b',
                      cursor: 'text',
                      zIndex: 20,
                      backgroundColor: isHeaderActive ? 'rgba(239, 246, 255, 0.85)' : 'transparent',
                      borderRadius: '2px 2px 0 0',
                      boxSizing: 'border-box'
                    }}
                  >
                    {isHeaderActive && (
                      <span 
                        style={{
                          position: 'absolute',
                          top: -16,
                          left: 0,
                          fontSize: 10,
                          fontWeight: 600,
                          color: '#0078d4',
                          background: '#e0ecfd',
                          padding: '1px 6px',
                          borderRadius: 2
                        }}
                      >
                        Header
                      </span>
                    )}
                    {isHeaderActive ? (
                      <input 
                        type="text"
                        autoFocus
                        className="header-inline-input"
                        value={header?.text ?? ''}
                        placeholder="Type header text here..."
                        onChange={(e) => onUpdateHeader?.({ ...(header || {}), enabled: true, text: e.target.value })}
                        onBlur={() => setIsHeaderActive(false)}
                        style={{
                          flex: 1,
                          border: 'none',
                          background: 'transparent',
                          outline: 'none',
                          fontSize: 11,
                          color: '#334155',
                          textAlign: header?.align === 'center' ? 'center' : (header?.align === 'right' ? 'right' : 'left'),
                          fontFamily: 'inherit'
                        }}
                      />
                    ) : (
                      (header?.enabled || header?.text) && (
                        <div 
                          className="header-display-box"
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: header?.align === 'center' ? 'center' : (header?.align === 'right' ? 'flex-end' : 'space-between'),
                            fontSize: 11,
                            lineHeight: '16px',
                            color: '#475569'
                          }}
                        >
                          {(pageIndex === 0 && header?.firstPageHtml || pageNum % 2 === 0 && header?.evenPageHtml || header?.html) ? (
                            <div style={{ flex: 1 }} dangerouslySetInnerHTML={{ __html: numberPageFields((pageIndex === 0 && header?.firstPageHtml) || (pageNum % 2 === 0 && header?.evenPageHtml) || header?.html || '', pageNum, total) }} />
                          ) : header?.align === 'center' ? (
                            <div style={{ textAlign: 'center', flex: 1, fontWeight: 500 }}>
                              {header?.text || ''}
                            </div>
                          ) : header?.align === 'split' ? (
                            <>
                              <div style={{ flex: 1, textAlign: 'left' }}>{(header?.text || '').split('|')[0]?.trim()}</div>
                              <div style={{ flex: 1, textAlign: 'center', color: '#64748b' }}>{(header?.text || '').split('|')[1]?.trim()}</div>
                              <div style={{ flex: 1, textAlign: 'right', color: '#94a3b8' }}>{(header?.text || '').split('|')[2]?.trim() || (header?.showPageNumber ? `Page ${pageNum} of ${total}` : '')}</div>
                            </>
                          ) : (
                            <>
                              <div style={{ flex: 1, textAlign: header?.align === 'right' ? 'right' : 'left' }}>
                                {header?.text || ''}
                              </div>
                              {header?.showPageNumber && (
                                <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 8, whiteSpace: 'nowrap' }}>
                                  Page {pageNum} of {total}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      )
                    )}
                  </div>

                  {/* Watermark Layer */}
                  {decoration?.watermark && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%) rotate(-45deg)',
                        fontSize: 84,
                        fontWeight: 900,
                        color: 'rgba(0, 0, 0, 0.08)',
                        letterSpacing: 12,
                        textTransform: 'uppercase',
                        pointerEvents: 'none',
                        userSelect: 'none',
                        zIndex: 1,
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {decoration.watermark}
                    </div>
                  )}

                  {/* Interactive Floating Shapes & Icons Layer (assigned to this page) */}
                  <WordFloatingObjects
                    shapes={shapes.filter(s => (s as any).pageIndex ?? 0 === pageIndex)}
                    icons={icons.filter(i => (i as any).pageIndex ?? 0 === pageIndex)}
                    selectedId={selectedObjectId}
                    onSelect={onSelectObject}
                    onUpdateShape={onUpdateShape}
                    onDeleteShape={onDeleteShape}
                    onUpdateIcon={onUpdateIcon}
                    onDeleteIcon={onDeleteIcon}
                  />

                  {/* Real Inking Canvas Layer */}
                  {pageIndex === 0 && (
                    <WordInkingLayer
                      width={baseWidth}
                      height={baseHeight}
                      strokes={inkStrokes}
                      activeTool={activeDrawTool}
                      penColor={penColor}
                      penWidth={penWidth}
                      onStrokesChange={onInkStrokesChange}
                    />
                  )}

                  {/* Core ContentEditable Canvas for this page */}
                  <div
                    ref={el => {
                      pageEditorsRef.current[pageIndex] = el;
                      if (el && !el.hasChildNodes()) {
                        el.innerHTML = pageHtml;
                      }
                    }}
                    className="word-editor-body"
                    contentEditable={activeDrawTool === 'select'}
                    suppressContentEditableWarning
                    onClick={handleEditorClick}
                    onPaste={(e) => handlePaste(pageIndex, e)}
                    onInput={() => handleInput(pageIndex)}
                    onBlur={() => handleInput(pageIndex)}
                    onKeyDown={(e) => handleKeyDown(pageIndex, e)}
                    onFocus={() => {
                      setActivePageIndex(pageIndex);
                      onCurrentPageChange?.(pageNum);
                      if (externalEditorRef && pageEditorsRef.current[pageIndex]) {
                        externalEditorRef.current = pageEditorsRef.current[pageIndex];
                      }
                    }}
                    style={{
                      position: 'relative',
                      zIndex: 5,
                      minHeight: printableHeight,
                      maxHeight: viewMode === 'web' ? 'none' : printableHeight,
                      height: viewMode === 'web' ? 'auto' : printableHeight,
                      overflow: viewMode === 'web' ? 'visible' : 'hidden',
                      outline: 'none',
                      cursor: activeDrawTool === 'select' ? 'text' : 'crosshair',
                      boxSizing: 'border-box',
                      columnCount: (settings.columns || 1) > 1 ? settings.columns : 'auto',
                      columnGap: (settings.columns || 1) > 1 ? `${settings.columnGap || 28}px` : 'normal',
                      columnRule: (settings.columns || 1) > 1 && settings.columnRule ? '1px solid #cbd5e1' : 'none'
                    }}
                  />

                  {/* LibreOffice-style Line Numbering Gutter */}
                  {settings.lineNumbers && (
                    <div
                      className="office-line-numbers-gutter"
                      style={{
                        position: 'absolute',
                        top: settings.margins.top * 96,
                        left: Math.max(6, settings.margins.left * 96 - 28),
                        width: 22,
                        bottom: settings.margins.bottom * 96,
                        pointerEvents: 'none',
                        userSelect: 'none',
                        display: 'flex',
                        flexDirection: 'column',
                        fontSize: 10,
                        fontFamily: 'Consolas, monospace',
                        color: '#94a3b8',
                        textAlign: 'right',
                        lineHeight: '24px',
                        overflow: 'hidden',
                        zIndex: 4
                      }}
                    >
                      {Array.from({ length: 42 }).map((_, li) => (
                        <div key={li} style={{ height: 24, paddingRight: 4 }}>
                          {li + 1}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Footer Area inside Bottom Margin */}
                  <div 
                    className={`page-footer-zone ${isFooterActive ? 'active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsFooterActive(true);
                      setIsHeaderActive(false);
                      setActivePageIndex(pageIndex);
                    }}
                    title="Click to edit Footer"
                    style={{
                      position: 'absolute',
                      bottom: Math.max(10, Math.round(settings.margins.bottom * 96 * 0.28)),
                      left: settings.margins.left * 96,
                      right: settings.margins.right * 96,
                      height: 22,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: footer?.align === 'center' ? 'center' : (footer?.align === 'left' ? 'flex-start' : 'space-between'),
                      borderTop: isFooterActive
                        ? '1.5px dashed #0078d4'
                        : (footer?.enabled || footer?.showPageNumber === true || footer?.text ? '1px solid #cbd5e1' : 'none'),
                      paddingTop: 2,
                      fontSize: 11,
                      color: '#64748b',
                      cursor: 'text',
                      zIndex: 20,
                      backgroundColor: isFooterActive ? 'rgba(239, 246, 255, 0.85)' : 'transparent',
                      borderRadius: '0 0 2px 2px',
                      boxSizing: 'border-box'
                    }}
                  >
                    {isFooterActive && (
                      <span 
                        style={{
                          position: 'absolute',
                          bottom: -16,
                          left: 0,
                          fontSize: 10,
                          fontWeight: 600,
                          color: '#0078d4',
                          background: '#e0ecfd',
                          padding: '1px 6px',
                          borderRadius: 2
                        }}
                      >
                        Footer
                      </span>
                    )}
                    {isFooterActive ? (
                      <input 
                        type="text"
                        autoFocus
                        className="footer-inline-input"
                        value={footer?.text ?? ''}
                        placeholder="Type footer text here..."
                        onChange={(e) => onUpdateFooter?.({ ...(footer || {}), enabled: true, text: e.target.value })}
                        onBlur={() => setIsFooterActive(false)}
                        style={{
                          flex: 1,
                          border: 'none',
                          background: 'transparent',
                          outline: 'none',
                          fontSize: 11,
                          color: '#334155',
                          textAlign: footer?.align === 'center' ? 'center' : (footer?.align === 'right' ? 'right' : 'left'),
                          fontFamily: 'inherit'
                        }}
                      />
                    ) : (
                      <div 
                        className="footer-display-box"
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: footer?.align === 'center' ? 'center' : (footer?.align === 'left' ? 'flex-start' : 'space-between'),
                          fontSize: 11,
                          lineHeight: '16px',
                          color: '#64748b'
                        }}
                      >
                        {(pageIndex === 0 && footer?.firstPageHtml || pageNum % 2 === 0 && footer?.evenPageHtml || footer?.html) ? (
                          <div style={{ flex: 1 }} dangerouslySetInnerHTML={{ __html: numberPageFields((pageIndex === 0 && footer?.firstPageHtml) || (pageNum % 2 === 0 && footer?.evenPageHtml) || footer?.html || '', pageNum, total) }} />
                        ) : footer?.align === 'center' ? (
                          <div style={{ textAlign: 'center', flex: 1 }}>
                            {footer?.text ? <span>{footer.text}</span> : null}
                            {footer?.showPageNumber === true && (
                              <span style={{ marginLeft: footer?.text ? 8 : 0, color: '#94a3b8' }}>
                                Page {pageNum} of {total}
                              </span>
                            )}
                          </div>
                        ) : footer?.align === 'split' ? (
                          <>
                            <div style={{ flex: 1, textAlign: 'left' }}>{footer?.text || 'Document'}</div>
                            {footer?.showPageNumber === true && (
                              <div style={{ flex: 1, textAlign: 'right', color: '#94a3b8' }}>
                                Page {pageNum} of {total}
                              </div>
                            )}
                          </>
                        ) : footer?.align === 'left' ? (
                          <>
                            <div style={{ flex: 1, textAlign: 'left' }}>
                              {footer?.text || ''}
                              {footer?.showPageNumber === true && (
                                <span style={{ marginLeft: 8, color: '#94a3b8' }}>Page {pageNum} of {total}</span>
                              )}
                            </div>
                          </>
                        ) : (
                          // Standard (Page number right, text left)
                          <>
                            <div style={{ flex: 1, textAlign: 'left' }}>{footer?.text || ''}</div>
                            {footer?.showPageNumber === true && (
                              <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 8, whiteSpace: 'nowrap' }}>
                                Page {pageNum} of {total}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Floating Mini Formatting Toolbar */}
      <WordMiniToolbar
        visible={miniToolbar.visible}
        position={miniToolbar.position}
        onFormat={handleMiniToolbarFormat}
        onAddComment={onAddComment ? handleMiniToolbarComment : undefined}
        onClose={() => setMiniToolbar({ visible: false, position: { top: 0, left: 0 } })}
      />

      {/* LibreOffice-style Floating Table Operations Bar */}
      <WordTableTools
        visible={tableTools.visible}
        position={tableTools.position}
        targetCell={tableTools.cell}
        onModifyTable={() => handleInput(activePageIndex)}
        onClose={() => setTableTools({ visible: false, position: { top: 0, left: 0 }, cell: null })}
      />
    </div>
  );
});

WordCanvas.displayName = 'WordCanvas';
