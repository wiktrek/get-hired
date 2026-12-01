import { PAGE } from "./CVDocument";

// How the CV is split into A4 pages. Shared by the PDF export and the preview's page-break markers,
// so both always agree.

export const CONTINUED_MARGIN = 40; // px of breathing room where a page break cuts the CV

export interface Box { top: number; bottom: number; left: number; width: number }
export interface TextLine extends Box { text: string; fontSize: number }

/** Every visible line of text, word by word, relative to the page. */
export function textLines(page: HTMLElement): TextLine[] {
  const origin = page.getBoundingClientRect();
  const k = origin.width / page.offsetWidth || 1; // undo a CSS scale (the preview is zoomed)
  const range = document.createRange();
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  const lines: TextLine[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const style = getComputedStyle(node.parentElement!);
    const upper = style.textTransform === "uppercase";
    let line: TextLine | undefined;
    for (const m of node.textContent!.matchAll(/\S+/g)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (!r.width) continue;
      const word = upper ? m[0].toUpperCase() : m[0];
      const top = (r.top - origin.top) / k;
      if (line && Math.abs(top - line.top) < 2) {
        line.text += ` ${word}`;
        line.width = (r.right - origin.left) / k - line.left;
      } else {
        line = { text: word, top, bottom: (r.bottom - origin.top) / k, left: (r.left - origin.left) / k, width: r.width / k, fontSize: parseFloat(style.fontSize) };
        lines.push(line);
      }
    }
  }
  return lines;
}

/** Bottom of the actual content (text and images), ignoring empty padding below it. */
export function contentBottom(page: HTMLElement, lines: TextLine[]) {
  const origin = page.getBoundingClientRect();
  const k = origin.width / page.offsetWidth || 1;
  const imgs = [...page.querySelectorAll("img")].map((img) => (img.getBoundingClientRect().bottom - origin.top) / k);
  return Math.max(0, ...lines.map((l) => l.bottom), ...imgs);
}

/** Where each PDF page starts, moving cuts up so no line of text is split. */
export function pageStarts(lines: TextLine[], bottom: number) {
  const starts = [0];
  for (;;) {
    const start = starts[starts.length - 1];
    const room = PAGE.height - (starts.length > 1 ? CONTINUED_MARGIN : 0) - CONTINUED_MARGIN;
    // only start another page for real content, not for bottom padding that spills over
    if (bottom - start <= PAGE.height - (starts.length > 1 ? CONTINUED_MARGIN : 0)) return starts;
    let cut = start + room;
    for (let moved = true; moved; ) {
      moved = false;
      for (const l of lines) {
        if (l.top < cut && l.bottom > cut) {
          cut = l.top - 2;
          moved = true;
        }
      }
    }
    starts.push(cut > start + room / 2 ? cut : start + room);
  }
}

/** Where the PDF's pages start, in CSS px from the top of the rendered CV (shared with the preview). */
export function pageBreaks(page: HTMLElement) {
  const lines = textLines(page);
  return pageStarts(lines, contentBottom(page, lines));
}
