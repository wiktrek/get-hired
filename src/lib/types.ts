import type { Dispatch, SetStateAction } from "react";
import { defaultSections, type Design, type SectionConfig } from "./design";
import type { CvLang } from "./i18n";

export const TEMPLATES = ["modern", "classic", "minimal", "elegant", "bold", "compact", "timeline"] as const;
export type Template = (typeof TEMPLATES)[number];
export const FONTS = ["Inter", "Merriweather", "Space Grotesk", "Lora"] as const;
export type Font = (typeof FONTS)[number];

interface Dated {
  id: string;
  location: string;
  start: string;
  end: string;
  description: string;
}
export interface Experience extends Dated { role: string; company: string }
export interface Education extends Dated { degree: string; school: string }
export interface Achievement { id: string; title: string; date: string; description: string }
export interface Project { id: string; name: string; link: string; description: string }
export interface CustomItem { id: string; title: string; subtitle: string; date: string; description: string }
export interface CustomSection { id: string; title: string; items: CustomItem[] }
export interface Language {
  id: string;
  name: string;
  /** A1–C2 or "Native" */
  level: string;
  /** 1–10 */
  score: number;
}

export const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2", "Native"] as const;
const CEFR_SCORE: Record<string, number> = { A1: 2, A2: 3, B1: 5, B2: 6, C1: 8, C2: 9, NATIVE: 10 };
export const cefrToScore = (level: string) => CEFR_SCORE[level.trim().toUpperCase()] ?? 5;

export type LangScale = "cefr" | "score";
export type LangStyle = "bar" | "circle" | "text";
export type ListStyle = "inline" | "list" | "columns" | "tags" | "bars" | "dots";

export interface ListOptions {
  separator: "comma" | "dot" | "pipe" | "slash";
  tagStyle: "outline" | "filled" | "accent";
  columns: 2 | 3;
  groupLabels: "inline" | "above";
  /** scale for levels written as "React (4)" */
  levelMax: 5 | 10;
  sort: "none" | "alpha" | "level";
}

export interface LinkIcons {
  show: boolean;
  color: "accent" | "text" | "brand";
  projects: boolean;
}

export interface Settings {
  template: Template;
  accent: string;
  font: Font;
  cvLang: CvLang;
  langScale: LangScale;
  langStyle: LangStyle;
  skillsStyle: ListStyle;
  interestsStyle: ListStyle;
  skillsOptions: ListOptions;
  linkIcons: LinkIcons;
  /** per-template changes on top of the template's preset */
  designOverrides: Partial<Record<Template, Partial<Design>>>;
  sections: SectionConfig[];
}

export interface CV {
  personal: {
    name: string;
    title: string;
    email: string;
    phone: string;
    location: string;
    website: string;
    linkedin: string;
    github: string;
    photo: string;
  };
  summary: string;
  experience: Experience[];
  education: Education[];
  achievements: Achievement[];
  projects: Project[];
  skills: string;
  languages: Language[];
  interests: string;
  customSections: CustomSection[];
  settings: Settings;
  /** headings renamed by the user, by section key */
  sectionTitles: Record<string, string>;
}

export type SetCv = Dispatch<SetStateAction<CV>>;

export const uid = () => Math.random().toString(36).slice(2, 10);

export const emptyCV = (): CV => ({
  personal: { name: "", title: "", email: "", phone: "", location: "", website: "", linkedin: "", github: "", photo: "" },
  summary: "",
  experience: [],
  education: [],
  achievements: [],
  projects: [],
  skills: "",
  languages: [],
  interests: "",
  customSections: [],
  sectionTitles: {},
  settings: {
    template: "modern",
    accent: "#334155",
    font: "Inter",
    cvLang: "en",
    langScale: "cefr",
    langStyle: "bar",
    skillsStyle: "inline",
    interestsStyle: "list",
    skillsOptions: { separator: "comma", tagStyle: "outline", columns: 2, groupLabels: "inline", levelMax: 5, sort: "none" },
    linkIcons: { show: false, color: "accent", projects: true },
    designOverrides: {},
    sections: defaultSections(),
  },
});

export const sampleCV = (): CV => ({
  ...emptyCV(),
  personal: {
    name: "Alex Kowalski",
    title: "Full-Stack Developer",
    email: "alex@example.com",
    phone: "+48 600 000 000",
    location: "Warsaw, Poland",
    website: "alex.dev",
    linkedin: "linkedin.com/in/alex",
    github: "github.com/alex",
    photo: "",
  },
  summary:
    "Full-stack developer with 4 years of experience building fast, accessible web apps with TypeScript, React and Go. I enjoy turning messy problems into simple tools people actually like using.",
  experience: [
    {
      id: uid(), role: "Software Engineer", company: "Acme Corp", location: "Warsaw", start: "2023-03", end: "",
      description:
        "- Led migration of the customer dashboard to React + Vite, cutting load time by 60%\n- Built a Go service processing 2M events/day\n- Mentored 3 junior developers",
    },
    {
      id: uid(), role: "Junior Developer", company: "Startup XYZ", location: "Remote", start: "2021-06", end: "2023-02",
      description: "- Shipped 20+ features for a B2B SaaS product\n- Introduced end-to-end tests with Playwright",
    },
  ],
  education: [
    {
      id: uid(), degree: "BSc Computer Science", school: "Warsaw University of Technology", location: "Warsaw",
      start: "2018-10", end: "2022-06", description: "Thesis: Real-time collaborative editing with CRDTs",
    },
  ],
  achievements: [
    { id: uid(), title: "1st place, HackWarsaw 2023", date: "2023", description: "Built a real-time transit delay predictor in 24 hours." },
    { id: uid(), title: "Employee of the Quarter", date: "Q2 2024", description: "" },
  ],
  projects: [
    { id: uid(), name: "password.rs", link: "github.com/alex/password.rs", description: "CLI password generator written in Rust." },
  ],
  skills: "Languages: TypeScript (5), Go (4), Rust (3), SQL (4)\nFrameworks: React (5), Node.js (4), Vite (4)\nTools: PostgreSQL (4), Docker (3), AWS (3), Git (5)",
  languages: [
    { id: uid(), name: "Polish", level: "Native", score: 10 },
    { id: uid(), name: "English", level: "C1", score: 8 },
    { id: uid(), name: "German", level: "A2", score: 3 },
  ],
  interests: "Chess\nCycling\nOpen source",
  customSections: [
    {
      id: uid(),
      title: "Certificates",
      items: [{ id: uid(), title: "AWS Certified Developer", subtitle: "Amazon Web Services", date: "2024", description: "" }],
    },
  ],
});

/** Fill in fields missing from older saves and imported files. */
export function normalizeCV(data: Partial<CV>): CV {
  const base = emptyCV();
  const s = data.settings as (Partial<Settings> & { sectionOrder?: string }) | undefined;
  return {
    ...base,
    ...data,
    personal: { ...base.personal, ...data.personal },
    languages: (data.languages ?? []).map((l) => ({ ...l, score: l.score ?? cefrToScore(l.level ?? "") })),
    settings: {
      ...base.settings,
      ...s,
      skillsOptions: { ...base.settings.skillsOptions, ...s?.skillsOptions },
      linkIcons: { ...base.settings.linkIcons, ...s?.linkIcons },
      // older versions: an "experience / education first" switch, and a "dots" language style
      sections: s?.sections ?? defaultSections(s?.sectionOrder === "education"),
      langStyle: s?.langStyle && ["bar", "circle", "text"].includes(s.langStyle) ? s.langStyle : "bar",
    },
  };
}
