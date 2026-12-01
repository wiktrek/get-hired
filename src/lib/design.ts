import type { HeadingKey } from "./i18n";
import type { CV, Font, Template } from "./types";

/** Every visual option of a CV. A template is a preset of these. */
export interface Design {
  layout: "single" | "sidebar" | "split";
  sidePosition: "left" | "right";
  sideWidth: number;
  sideBackground: "accent" | "tint" | "none";
  headerAlign: "left" | "center";
  headerStyle: "plain" | "line" | "band" | "accentBand" | "rules";
  nameSize: number;
  nameStyle: "normal" | "spaced";
  photoShape: "circle" | "rounded" | "square" | "portrait";
  /** percent of the template's default photo size */
  photoSize: number;
  photoBorder: "none" | "thin" | "accent" | "ring";
  photoColor: "color" | "grayscale";
  photoShadow: boolean;
  headingStyle: "plain" | "underline" | "bar" | "lines" | "label";
  headingColor: "accent" | "text";
  headingCase: "upper" | "normal";
  headingFont: Font | "same";
  entryStyle: "standard" | "timeline";
  fontSize: number;
  lineHeight: number;
  margin: number;
  sectionGap: number;
}

const BASE: Design = {
  layout: "single", sidePosition: "right", sideWidth: 230, sideBackground: "none",
  headerAlign: "left", headerStyle: "plain", nameSize: 34, nameStyle: "normal",
  photoShape: "circle", photoSize: 100, photoBorder: "none", photoColor: "color", photoShadow: false,
  headingStyle: "plain", headingColor: "accent", headingCase: "upper", headingFont: "same",
  entryStyle: "standard", fontSize: 13.5, lineHeight: 1.5, margin: 52, sectionGap: 20,
};

const preset = (d: Partial<Design>): Design => ({ ...BASE, ...d });

export const PRESETS: Record<Template, Design> = {
  modern: preset({
    layout: "sidebar", sidePosition: "left", sideWidth: 260, sideBackground: "accent",
    nameSize: 26, headingStyle: "underline", margin: 34,
  }),
  classic: preset({ headerAlign: "center", headerStyle: "line", headingStyle: "underline", headingColor: "text" }),
  minimal: preset({ nameSize: 38, headingStyle: "label", margin: 56, sectionGap: 18 }),
  elegant: preset({
    headerAlign: "center", headerStyle: "rules", nameStyle: "spaced",
    headingStyle: "lines", headingColor: "text", headingFont: "Lora", margin: 60,
  }),
  bold: preset({
    layout: "split", sideWidth: 220, headerStyle: "band", nameSize: 40,
    headingStyle: "bar", headingColor: "text", margin: 48, sectionGap: 22,
  }),
  compact: preset({
    layout: "split", sideBackground: "tint", headerStyle: "line", nameSize: 28, photoShape: "rounded",
    fontSize: 12.5, lineHeight: 1.45, margin: 36, sectionGap: 14,
  }),
  timeline: preset({ headerStyle: "line", entryStyle: "timeline" }),
};

const TWO_COLUMN_NOTES: Partial<Record<Template, string>> = {
  modern: "coloured sidebar",
  bold: "strong header",
  compact: "fits more on a page",
};

// One column is what applicant tracking systems (ATS) read most reliably.
export const templateInfo = (t: Template) =>
  PRESETS[t].layout === "single" ? "One column · ATS-friendly" : `Two columns · ${TWO_COLUMN_NOTES[t]}`;

export const templateName = (t: Template) => t[0].toUpperCase() + t.slice(1);

export const designFor = (cv: CV, template: Template = cv.settings.template): Design => ({
  ...PRESETS[template],
  ...cv.settings.designOverrides[template],
});

/** The CV with one design option changed for its current template; values equal to the preset are dropped. */
export function withDesign<K extends keyof Design>(c: CV, k: K, v: Design[K]): CV {
  const t = c.settings.template;
  const next: Partial<Design> = { ...c.settings.designOverrides[t], [k]: v };
  if (PRESETS[t][k] === v) delete next[k];
  return { ...c, settings: { ...c.settings, designOverrides: { ...c.settings.designOverrides, [t]: next } } };
}

export interface SectionConfig {
  /** a HeadingKey, or "custom:<id>" */
  key: string;
  column: "main" | "side";
  hidden: boolean;
}

/** Default order: summary and skills first, extras last (recruiter / ATS friendly). */
export const BUILTIN_SECTIONS: Exclude<HeadingKey, "contact">[] = [
  "summary", "skills", "experience", "projects", "education", "achievements", "languages", "interests",
];

const newSection = (key: string): SectionConfig => ({
  key,
  column: ["skills", "languages", "interests"].includes(key) ? "side" : "main",
  hidden: false,
});

export function defaultSections(educationFirst = false): SectionConfig[] {
  const order: string[] = [...BUILTIN_SECTIONS];
  if (educationFirst) {
    order.splice(order.indexOf("education"), 1);
    order.splice(order.indexOf("experience"), 0, "education");
  }
  return order.map(newSection);
}

/** The stored order, minus deleted sections, plus new ones (after the last main-column section). */
export function resolveSections(cv: CV): SectionConfig[] {
  const keys = [...BUILTIN_SECTIONS, ...cv.customSections.map((s) => `custom:${s.id}`)];
  const list = cv.settings.sections.filter((s) => keys.includes(s.key));
  for (const key of keys) {
    if (list.some((s) => s.key === key)) continue;
    list.splice(list.map((s) => s.column).lastIndexOf("main") + 1, 0, newSection(key));
  }
  return list;
}
