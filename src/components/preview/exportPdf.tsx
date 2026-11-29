import fontUrl from "dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url";
import { jsPDF } from "jspdf";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { CV } from "../../lib/types";
import { CVDocument, PAGE } from "./CVDocument";

// The page is drawn as a high-resolution image (exactly what the preview shows), with an invisible
// text layer on top so the text stays selectable and readable by applicant tracking systems, plus
// clickable link areas.

const A4 = { width: 595.28, height: 841.89 }; // pt
const PT = A4.width / PAGE.width; // pt per CSS px
const RESOLUTION = 3;
const CONTINUED_MARGIN = 40; // px of breathing room where a page break cuts the CV

interface Box { top: number; bottom: number; left: number; width: number }
interface TextLine extends Box { text: string; fontSize: number }
interface LinkBox extends Box { url: string }

async function renderOffscreen(cv: CV) {
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${PAGE.width}px`;
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(<CVDocument cv={cv} />));
  await document.fonts.ready;
  await Promise.all([...host.querySelectorAll("img")].map((img) => img.decode().catch(() => {})));
  return { page: host.firstElementChild as HTMLElement, dispose: () => { root.unmount(); host.remove(); } };
}

/** Every visible line of text, word by word, relative to the page. */
function textLines(page: HTMLElement): TextLine[] {
  const origin = page.getBoundingClientRect();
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
      const top = r.top - origin.top;
      if (line && Math.abs(top - line.top) < 2) {
        line.text += ` ${word}`;
        line.width = r.right - origin.left - line.left;
      } else {
        line = { text: word, top, bottom: r.bottom - origin.top, left: r.left - origin.left, width: r.width, fontSize: parseFloat(style.fontSize) };
        lines.push(line);
      }
    }
  }
  return lines;
}

function links(page: HTMLElement): LinkBox[] {
  const origin = page.getBoundingClientRect();
  return [...page.querySelectorAll("a[href]")].flatMap((a) =>
    [...a.getClientRects()].map((r) => ({
      url: (a as HTMLAnchorElement).href, top: r.top - origin.top, bottom: r.bottom - origin.top, left: r.left - origin.left, width: r.width,
    })),
  );
}

const dataUrl = async (url: string) => {
  const blob = await (await fetch(url)).blob();
  return new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });
};

/** @font-face rules for the fonts used on the page, with the font files inlined. */
async function fontFaces(page: HTMLElement) {
  const used = new Set(
    [page, ...page.querySelectorAll("*")].map((el) => getComputedStyle(el).fontFamily.split(",")[0].replace(/["']/g, "").trim()),
  );
  const rules = [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .filter((r): r is CSSFontFaceRule => r instanceof CSSFontFaceRule && used.has(r.style.getPropertyValue("font-family").replace(/["']/g, "").trim()));
  const faces = await Promise.all(
    rules.map(async (r) => {
      const url = r.style.getPropertyValue("src").match(/url\("?([^")]+)"?\)/)?.[1];
      if (!url) return "";
      const src = await dataUrl(new URL(url, location.href).href);
      return r.cssText.replace(/src:[^;]+;/, `src: url("${src}");`);
    }),
  );
  return faces.join("\n");
}

/**
 * Draws the page with the app's own stylesheet inside an SVG, so the browser lays it out exactly like the
 * preview. (Libraries that freeze every element's computed size made text wrap differently.)
 */
async function rasterize(page: HTMLElement) {
  const width = PAGE.width;
  const height = page.offsetHeight;
  const appCss = [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .filter((r) => !(r instanceof CSSFontFaceRule))
    .map((r) => r.cssText)
    .join("\n");
  const css = `${await fontFaces(page)}\n${appCss}`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width * RESOLUTION}" height="${height * RESOLUTION}" viewBox="0 0 ${width} ${height}">` +
    `<foreignObject width="${width}" height="${height}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px">` +
    `<style><![CDATA[${css}]]></style>${new XMLSerializer().serializeToString(page)}</div></foreignObject></svg>`;
  const img = new Image();
  // a data: URL, not a blob: URL — Chrome treats foreignObject SVGs from blob: URLs as cross-origin
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width * RESOLUTION;
  canvas.height = height * RESOLUTION;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Where each PDF page starts, moving cuts up so no line of text is split. */
function pageStarts(height: number, lines: TextLine[]) {
  const starts = [0];
  for (;;) {
    const start = starts[starts.length - 1];
    const room = PAGE.height - (starts.length > 1 ? CONTINUED_MARGIN : 0) - CONTINUED_MARGIN;
    if (height - start <= PAGE.height - (starts.length > 1 ? CONTINUED_MARGIN : 0)) return starts;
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

async function loadFont(pdf: jsPDF) {
  const bytes = new Uint8Array(await (await fetch(fontUrl)).arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  pdf.addFileToVFS("DejaVuSans.ttf", btoa(binary));
  pdf.addFont("DejaVuSans.ttf", "DejaVu", "normal");
  pdf.setFont("DejaVu");
}

export async function downloadPdf(cv: CV, fileName: string) {
  const { page, dispose } = await renderOffscreen(cv);
  try {
    const height = page.offsetHeight;
    const lines = textLines(page);
    const linkBoxes = links(page);
    const image = await rasterize(page);
    const starts = pageStarts(height, lines);

    const pdf = new jsPDF({ unit: "pt", format: "a4" });
    pdf.setProperties({ title: fileName });
    await loadFont(pdf);

    starts.forEach((start, i) => {
      const end = starts[i + 1] ?? height;
      const offset = i ? CONTINUED_MARGIN : 0;
      const sheet = document.createElement("canvas");
      sheet.width = PAGE.width * RESOLUTION;
      sheet.height = PAGE.height * RESOLUTION;
      const ctx = sheet.getContext("2d")!;
      const px = (v: number) => v * RESOLUTION;
      // margins at a break repeat the pixel row at the cut, so side columns and backgrounds continue
      ctx.drawImage(image, 0, px(start), sheet.width, 1, 0, 0, sheet.width, px(offset));
      ctx.drawImage(image, 0, px(start), sheet.width, px(end - start), 0, px(offset), sheet.width, px(end - start));
      const used = offset + end - start;
      const filler = Math.max(0, Math.min(end, image.height / RESOLUTION) - 1);
      ctx.drawImage(image, 0, px(filler), sheet.width, 1, 0, px(used), sheet.width, sheet.height - px(used));

      if (i) pdf.addPage();
      pdf.addImage(sheet.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, A4.width, A4.height);

      const onPage = <T extends Box>(b: T) => b.top >= start - 1 && b.bottom <= end + 1;
      const y = (top: number) => (top - start + offset) * PT;
      for (const l of lines.filter(onPage)) {
        pdf.setFontSize(l.fontSize * PT);
        // stretch (not letter-space) to the on-screen width, so readers don't see "S K I L L S"
        pdf.text(l.text, l.left * PT, y(l.top), {
          baseline: "top",
          renderingMode: "invisible",
          horizontalScale: (l.width * PT) / pdf.getTextWidth(l.text),
        });
      }
      for (const l of linkBoxes.filter(onPage)) {
        pdf.link(l.left * PT, y(l.top), l.width * PT, (l.bottom - l.top) * PT, { url: l.url });
      }
    });

    pdf.save(`${fileName.replace(/[\\/:*?"<>|]/g, "").trim() || "CV"}.pdf`);
  } finally {
    dispose();
  }
}
