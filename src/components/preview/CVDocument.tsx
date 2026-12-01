import { createContext, useContext, useState, type CSSProperties, type ReactNode } from "react";
import { designFor, resolveSections, type Design } from "../../lib/design";
import { formatMonth, STRINGS, type HeadingKey } from "../../lib/i18n";
import { CEFR, emptyCV, type CV, type Language, type ListOptions, type ListStyle, type Template } from "../../lib/types";
import InlineEdit from "../common/InlineEdit";
import { Icon, iconForUrl, type IconName } from "./icons";

/** A4 at 96 dpi */
export const PAGE = { width: 794, height: 1123 };

const cx = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(" ");

// Colours are CSS variables, so a coloured side column or header band can recolour everything inside it.
const mix = (color: string, pct: number, other = "transparent") => `color-mix(in srgb, ${color} ${pct}%, ${other})`;
const ON_ACCENT = {
  color: "var(--on-accent)",
  "--ink": "var(--on-accent)",
  "--text": "var(--on-accent)",
  "--soft": "var(--on-accent)",
  "--faint": mix("var(--on-accent)", 75),
  "--title": mix("var(--on-accent)", 82),
  "--heading": "var(--on-accent)",
  "--track": mix("var(--on-accent)", 25),
  "--rule": mix("var(--on-accent)", 25),
  "--fill": "var(--on-accent)",
  "--icon": "currentColor",
  "--tag-border": mix("var(--on-accent)", 25),
  "--tag-filled": mix("var(--on-accent)", 25),
  "--tag-accent": mix("var(--on-accent)", 25),
} as CSSProperties;
const DARK_BAND = { "--ink": "#fff", "--soft": "#d1d5db", "--title": mix("var(--accent)", 45, "#fff"), "--icon": "currentColor" } as CSSProperties;
const TINT = { "--tag-filled": "#fff" } as CSSProperties;

/** The design, plus where we are on the page. */
interface Place { d: Design; col: "main" | "side" | "header"; colored: boolean }
const PlaceContext = createContext<Place>(null!);
const usePlace = () => useContext(PlaceContext);

function Region({ col, colored = false, children }: { col: Place["col"]; colored?: boolean; children: ReactNode }) {
  const { d } = usePlace();
  return <PlaceContext.Provider value={{ d, col, colored }}>{children}</PlaceContext.Provider>;
}

/** Only set in the main preview: makes headings renamable by double-click. */
export const RenameContext = createContext<((id: string, title: string) => void) | null>(null);

const hasText = (...v: string[]) => v.some((x) => x.trim());
const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);
const heading = (cv: CV, key: HeadingKey) => cv.sectionTitles[key]?.trim() || STRINGS[cv.settings.cvLang][key];

function dateMeta(cv: CV, e: { start: string; end: string; location: string }) {
  const lang = cv.settings.cvLang;
  const range = e.start || e.end ? `${formatMonth(e.start, lang)} – ${e.end ? formatMonth(e.end, lang) : STRINGS[lang].present}` : "";
  return [range, e.location].filter(Boolean).join(" · ");
}

const HEADING_STYLE: Record<Design["headingStyle"], string> = {
  plain: "",
  underline: "border-b-[1.5px] border-(--rule) pb-1",
  bar: "flex items-center gap-2 before:h-1 before:w-3.5 before:shrink-0 before:bg-(--fill) before:content-['']",
  lines:
    "flex items-center gap-3 text-center before:h-px before:flex-1 before:bg-(--fill) before:opacity-50 before:content-[''] after:h-px after:flex-1 after:bg-(--fill) after:opacity-50 after:content-['']",
  label: "pt-0.5",
};

function Heading({ id, title }: { id: string; title: string }) {
  const rename = useContext(RenameContext);
  const { d, col } = usePlace();
  const [editing, setEditing] = useState(false);
  const style = d.headingStyle === "label" && col !== "main" ? "plain" : d.headingStyle;
  const upper = d.headingCase === "upper";
  const className = cx(
    "mb-2 font-(family-name:--heading-font) font-bold break-after-avoid text-(--heading)",
    style === "label" ? "text-[11px]" : upper ? "text-[12px]" : "text-[1.15em]",
    style === "lines" ? "tracking-[.2em]" : upper ? "tracking-[.12em]" : "tracking-normal",
    upper && "uppercase",
    HEADING_STYLE[style],
  );
  if (!rename) return <h2 className={className}>{title}</h2>;
  if (editing) {
    return (
      <h2 className={className}>
        <InlineEdit
          className={cx(
            "m-0 w-full min-w-0 border-0 bg-transparent p-0 outline-1 outline-offset-[3px] outline-current outline-dashed",
            "[color:inherit] [font:inherit] [letter-spacing:inherit] [text-align:inherit] [text-transform:inherit]",
            style === "lines" && "flex-[0_1_60%]",
          )}
          value={title}
          onCommit={(v) => rename(id, v)}
          onClose={() => setEditing(false)}
        />
      </h2>
    );
  }
  return (
    <h2
      className={cx(className, "cursor-text rounded-xs hover:outline-1 hover:outline-offset-[3px] hover:outline-[color-mix(in_srgb,currentColor_45%,transparent)] hover:outline-dashed print:hover:outline-none")}
      title="Double-click to rename"
      onDoubleClick={() => setEditing(true)}
    >
      {title}
    </h2>
  );
}

function Block({ id, title, entries, children }: { id: string; title: string; entries?: boolean; children: ReactNode }) {
  const { d, col } = usePlace();
  const main = col === "main";
  return (
    <section className={cx("mb-(--gap)", main && d.headingStyle === "label" && "grid grid-cols-[130px_1fr] gap-5 border-t border-[#e5e7eb] pt-3.5")}>
      <Heading id={id} title={title} />
      <div className={cx(main && entries && d.entryStyle === "timeline" && "ml-1.5 border-l-2 border-[color-mix(in_srgb,var(--accent)_30%,#fff)] pl-5")}>
        {children}
      </div>
    </section>
  );
}

const BULLET = /^[-*•]\s*/;

/** Paragraphs and "- bullet" lines, in the order written. */
function Rich({ text }: { text: string }) {
  const groups: string[][] = [];
  for (const l of lines(text)) {
    const last = groups[groups.length - 1];
    if (BULLET.test(l) && last && BULLET.test(last[0])) last.push(l);
    else groups.push([l]);
  }
  return groups.map((g, i) =>
    BULLET.test(g[0])
      ? <ul key={i} className="mt-1 list-disc pl-[18px]">{g.map((l, j) => <li key={j} className="mb-0.5">{l.replace(BULLET, "")}</li>)}</ul>
      : <p key={i} className="mb-1.5">{g[0]}</p>,
  );
}

const Bar = ({ fraction }: { fraction: number }) => (
  <div className="mt-[3px] h-[5px] overflow-hidden rounded-[3px] bg-(--track)">
    <div className="h-full rounded-[3px] bg-(--fill)" style={{ width: `${fraction * 100}%` }} />
  </div>
);

const splitItems = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
const GROUP = /^([^,:]{1,32}):\s*(.+)$/;
const LEVEL = /^(.*?)\s*\((\d+(?:[.,]\d+)?)\s*(?:\/\s*(\d+))?\)\s*$/; // "React (4)" or "React (8/10)"
const SEPARATORS: Record<ListOptions["separator"], string> = { comma: ", ", dot: " · ", pipe: " | ", slash: " / " };
const PLAIN_LIST = emptyCV().settings.skillsOptions;
const TAG_STYLE: Record<ListOptions["tagStyle"], string> = {
  outline: "border-(--tag-border)",
  filled: "border-(--tag-filled) bg-(--tag-filled)",
  accent: "border-transparent bg-(--tag-accent) text-(--ink)",
};

function Items({ raw, style, o, inline }: { raw: string[]; style: ListStyle; o: ListOptions; inline?: boolean }) {
  const items = raw.map((r) => {
    const m = r.match(LEVEL);
    if (!m) return { name: r, fraction: null };
    return { name: m[1], fraction: Math.min(1, parseFloat(m[2].replace(",", ".")) / (m[3] ? +m[3] : o.levelMax)) };
  });
  if (o.sort === "alpha") items.sort((a, b) => a.name.localeCompare(b.name));
  if (o.sort === "level") items.sort((a, b) => (b.fraction ?? -1) - (a.fraction ?? -1));

  switch (style) {
    case "tags":
      return (
        <div className="flex flex-wrap gap-[5px]">
          {items.map((x, i) => <span key={i} className={cx("rounded-[3px] border px-[7px] text-[.9em] leading-[1.6]", TAG_STYLE[o.tagStyle])}>{x.name}</span>)}
        </div>
      );
    case "list":
    case "columns":
      return (
        <ul className={cx("list-disc pl-[18px]", style === "columns" && (o.columns === 3 ? "columns-3 gap-x-5" : "columns-2 gap-x-5"))}>
          {items.map((x, i) => <li key={i} className="mb-0.5 break-inside-avoid">{x.name}</li>)}
        </ul>
      );
    case "bars":
    case "dots":
      return (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-5 gap-y-1.5">
          {items.map((x, i) => (
            <li key={i} className={cx(style === "dots" && "flex items-center justify-between gap-2")}>
              <span>{x.name}</span>
              {x.fraction !== null && (style === "bars" ? <Bar fraction={x.fraction} /> : (
                <span className="inline-flex shrink-0 gap-[3px]">
                  {Array.from({ length: o.levelMax }, (_, j) => (
                    <i key={j} className={cx("size-[7px] rounded-full", j < Math.round(x.fraction! * o.levelMax) ? "bg-(--fill)" : "bg-(--track)")} />
                  ))}
                </span>
              ))}
            </li>
          ))}
        </ul>
      );
    default:
      return <p className={inline ? "inline" : "mb-1.5"}>{items.map((x) => x.name).join(SEPARATORS[o.separator])}</p>;
  }
}

/** Skills / interests. With `groups`, lines like "Frontend: React, Vue" become labelled groups. */
function ItemList({ text, style, o = PLAIN_LIST, groups }: { text: string; style: ListStyle; o?: ListOptions; groups?: boolean }) {
  const ls = lines(text);
  if (!groups || !ls.some((l) => GROUP.test(l))) return <Items raw={splitItems(text)} style={style} o={o} />;
  const inline = o.groupLabels === "inline" && style === "inline";
  return (
    <div className="flex flex-col gap-1">
      {ls.map((l, i) => {
        const m = l.match(GROUP);
        return m ? (
          <div key={i} className={cx(!inline && "mb-1")}>
            <strong className={cx(!inline && "mb-[3px] block")}>{m[1]}{inline && ": "}</strong>
            <Items raw={splitItems(m[2])} style={style} o={o} inline={inline} />
          </div>
        ) : <Items key={i} raw={splitItems(l)} style={style} o={o} />;
      })}
    </div>
  );
}

const toUrl = (v: string) => (/^https?:\/\//i.test(v) ? v : `https://${v}`);
const display = (v: string) => v.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
/** A full URL, "linkedin.com/in/x", or just a username. */
const profileUrl = (v: string, base: string) => (/[./]/.test(v) ? toUrl(v) : base + v);

function Link({ cv, href, icon, children }: { cv: CV; href?: string; icon?: IconName; children: ReactNode }) {
  const { colored } = usePlace();
  const { color } = cv.settings.linkIcons;
  const content = (
    <>
      {icon && <Icon name={icon} brand={color === "brand" && !colored} className={cx((color === "accent" || colored) && "text-(--icon)")} />}
      {children}
    </>
  );
  const iconLayout = icon && "inline-flex items-center gap-1.5";
  return href ? <a className={cx("hover:underline", iconLayout)} href={href} target="_blank" rel="noreferrer">{content}</a> : <span className={cx(iconLayout)}>{content}</span>;
}

function Contacts({ cv }: { cv: CV }) {
  const { d, col } = usePlace();
  const p = cv.personal;
  const { show } = cv.settings.linkIcons;
  const items: [text: string, icon: IconName, href?: string][] = [
    [p.email, "email", `mailto:${p.email}`],
    [p.phone, "phone", `tel:${p.phone.replace(/[^\d+]/g, "")}`],
    [p.location, "location"],
    [display(p.website), iconForUrl(p.website, "website"), toUrl(p.website)],
    [display(p.linkedin), "linkedin", profileUrl(p.linkedin, "https://www.linkedin.com/in/")],
    [display(p.github), "github", profileUrl(p.github, "https://github.com/")],
  ];
  const header = col === "header";
  return (
    <ul
      className={cx(
        "flex flex-wrap text-[.9em] text-(--soft)",
        show ? "gap-x-4 gap-y-1" : "gap-x-3.5 gap-y-0.5",
        !header ? "flex-col" : d.headerStyle === "rules" ? "mt-3.5 border-y border-[#d1d5db] py-2" : "mt-2.5",
        header && d.headerAlign === "center" && "justify-center",
      )}
    >
      {items.filter(([text]) => text.trim()).map(([text, icon, href]) => (
        <li key={icon + text} className="break-all"><Link cv={cv} href={href} icon={show ? icon : undefined}>{text}</Link></li>
      ))}
    </ul>
  );
}

function Entry({ title, sub, meta, body }: { title: string; sub?: string; meta?: ReactNode; body: string }) {
  const { d, col } = usePlace();
  const timeline = col === "main" && d.entryStyle === "timeline";
  return (
    <div
      className={cx(
        "mb-3 break-inside-avoid",
        timeline && "relative before:absolute before:top-[5px] before:-left-[27px] before:size-2.5 before:rounded-full before:border-2 before:border-(--accent) before:bg-white before:content-['']",
      )}
    >
      <div className={cx("mb-0.5 flex", timeline ? "flex-col" : "flex-wrap items-baseline justify-between gap-3")}>
        <div>
          {title && <strong className="text-(--ink)">{title}</strong>}
          {sub && <span className="text-(--soft)">{title && " · "}{sub}</span>}
        </div>
        {meta && <div className={cx("text-[.9em] whitespace-nowrap", timeline ? "order-first font-semibold text-(--accent-ink)" : "text-(--soft)")}>{meta}</div>}
      </div>
      <Rich text={body} />
    </div>
  );
}

function LanguageRow({ lang, cv }: { lang: Language; cv: CV }) {
  const { langScale, langStyle, cvLang } = cv.settings;
  const native = STRINGS[cvLang].native;
  const isNative = lang.level.trim().toUpperCase() === "NATIVE";
  const cefr = langScale === "cefr";
  const fraction = cefr
    ? (CEFR.findIndex((c) => c.toUpperCase() === lang.level.trim().toUpperCase()) + 1) / CEFR.length
    : Math.max(1, Math.min(10, lang.score)) / 10;
  const label = cefr ? (isNative ? native : lang.level) : `${lang.score}/10`;

  if (langStyle === "circle") {
    const c = 2 * Math.PI * 15;
    return (
      <li className="mb-[7px] flex items-center gap-2.5">
        <svg className="size-9 shrink-0" viewBox="0 0 36 36" aria-hidden="true">
          <circle className="fill-none stroke-(--track) stroke-[3.5]" cx="18" cy="18" r="15" />
          <circle className="fill-none stroke-(--fill) stroke-[3.5]" strokeLinecap="round" cx="18" cy="18" r="15" strokeDasharray={`${fraction * c} ${c}`} transform="rotate(-90 18 18)" />
          <text className="fill-current text-[10px] font-semibold" x="18" y="18" dominantBaseline="central" textAnchor="middle">
            {cefr ? (isNative ? native[0] : lang.level) : lang.score}
          </text>
        </svg>
        <span>{lang.name}</span>
      </li>
    );
  }
  return (
    <li className="mb-[7px]">
      <div className="flex justify-between gap-2">
        <span>{lang.name}</span>
        {langStyle === "text" && <em className="text-(--faint) not-italic">{label}</em>}
      </div>
      {langStyle === "bar" && <Bar fraction={fraction} />}
    </li>
  );
}

/** A section's content (an array for entry lists), or nothing when it's empty. */
function sectionContent(cv: CV, key: string): ReactNode {
  const s = cv.settings;
  const entries = <T extends { id: string }>(items: T[], show: (x: T) => boolean, render: (x: T) => ReactNode) => {
    const shown = items.filter(show);
    return shown.length ? shown.map(render) : null;
  };
  switch (key) {
    case "summary":
      return hasText(cv.summary) && <Rich text={cv.summary} />;
    case "skills":
      return hasText(cv.skills) && <ItemList text={cv.skills} style={s.skillsStyle} o={s.skillsOptions} groups />;
    case "interests":
      return hasText(cv.interests) && <ItemList text={cv.interests} style={s.interestsStyle} />;
    case "experience":
      return entries(cv.experience, (e) => hasText(e.role, e.company, e.description),
        (e) => <Entry key={e.id} title={e.role} sub={e.company} meta={dateMeta(cv, e)} body={e.description} />);
    case "education":
      return entries(cv.education, (e) => hasText(e.degree, e.school, e.description),
        (e) => <Entry key={e.id} title={e.degree} sub={e.school} meta={dateMeta(cv, e)} body={e.description} />);
    case "achievements":
      return entries(cv.achievements, (a) => hasText(a.title), (a) => <Entry key={a.id} title={a.title} meta={a.date} body={a.description} />);
    case "projects": {
      const icons = s.linkIcons.show && s.linkIcons.projects;
      return entries(cv.projects, (p) => hasText(p.name, p.description), (p) => (
        <Entry key={p.id} title={p.name} body={p.description}
          meta={p.link && <Link cv={cv} href={toUrl(p.link)} icon={icons ? iconForUrl(p.link) : undefined}>{display(p.link)}</Link>} />
      ));
    }
    case "languages": {
      const shown = entries(cv.languages, (l) => hasText(l.name), (l) => <LanguageRow key={l.id} lang={l} cv={cv} />);
      return shown && <ul>{shown}</ul>;
    }
    default: {
      const sec = cv.customSections.find((x) => `custom:${x.id}` === key);
      return sec && entries(sec.items, (i) => hasText(i.title, i.subtitle, i.description),
        (i) => <Entry key={i.id} title={i.title} sub={i.subtitle} meta={i.date} body={i.description} />);
    }
  }
}

function Sections({ keys, cv }: { keys: string[]; cv: CV }) {
  return keys.map((key) => {
    const content = sectionContent(cv, key);
    if (!content) return null;
    const title = key.startsWith("custom:")
      ? cv.customSections.find((x) => `custom:${x.id}` === key)?.title || "Untitled"
      : heading(cv, key as HeadingKey);
    return <Block key={key} id={key} title={title} entries={Array.isArray(content)}>{content}</Block>;
  });
}

function Photo({ cv }: { cv: CV }) {
  const { d, col, colored } = usePlace();
  if (!cv.personal.photo) return null;
  const side = col === "side";
  const width = Math.round(((side ? 110 : 96) * d.photoSize) / 100);
  const ring = colored ? "var(--on-accent)" : "var(--accent)";
  return (
    <img
      className={cx(
        "shrink-0 object-cover",
        { circle: "rounded-full", rounded: "rounded-xl", square: "", portrait: "rounded-lg" }[d.photoShape],
        side && "mb-4",
        d.photoBorder === "none" && side && colored && "border-3 border-(--track)",
        d.photoBorder === "thin" && "border border-(--rule)",
        d.photoColor === "grayscale" && "grayscale",
        d.photoShadow && "shadow-[0_4px_14px_rgba(0,0,0,.18)]",
      )}
      style={{
        width,
        height: d.photoShape === "portrait" ? Math.round(width * 1.25) : width,
        ...(d.photoBorder === "accent" && { border: `3px solid ${ring}` }),
        ...(d.photoBorder === "ring" && { outline: `2px solid ${ring}`, outlineOffset: 3, margin: side ? "5px 5px 21px" : 5 }),
      }}
      src={cv.personal.photo}
      alt=""
    />
  );
}

function Identity({ cv }: { cv: CV }) {
  const { d, col } = usePlace();
  return (
    <>
      <h1
        className={cx(
          "m-0 font-(family-name:--heading-font) leading-[1.15] text-(--ink)",
          d.nameStyle === "spaced" ? "font-normal tracking-[.08em] uppercase" : "font-bold tracking-[-0.02em]",
          col === "side" ? "text-[calc(var(--name-size)*.9)]" : "text-(length:--name-size)",
        )}
      >
        {cv.personal.name || "Your Name"}
      </h1>
      {cv.personal.title && <div className="mt-1 text-[1.1em] font-semibold text-(--title)">{cv.personal.title}</div>}
    </>
  );
}

function Header({ cv }: { cv: CV }) {
  const { d } = usePlace();
  const band = d.headerStyle === "band" || d.headerStyle === "accentBand";
  const flush = d.layout === "split" && d.sideBackground !== "none"; // a coloured side column starts right below
  return (
    <Region col="header" colored={band}>
      <header
        className={cx(
          "flex items-center",
          d.headerAlign === "center" ? "flex-col gap-3 text-center" : "gap-[22px]",
          band ? "px-(--pad) py-10" : "mx-(--pad) mt-(--pad)",
          flush ? "mb-0" : band ? "mb-[calc(var(--gap)+8px)]" : "mb-[calc(var(--gap)+6px)]",
          d.headerStyle === "band" && "border-b-[6px] border-(--accent) bg-[#111827]",
          d.headerStyle === "accentBand" && "bg-(--accent)",
          d.headerStyle === "line" && "border-b-2 border-(--accent) pb-[18px]",
        )}
        style={d.headerStyle === "band" ? DARK_BAND : d.headerStyle === "accentBand" ? { ...ON_ACCENT, "--title": "var(--on-accent)" } as CSSProperties : undefined}
      >
        <Photo cv={cv} />
        <div className={cx(d.headerStyle === "rules" && "w-full")}>
          <Identity cv={cv} />
          <Contacts cv={cv} />
        </div>
      </header>
    </Region>
  );
}

function Side({ className, children }: { className: string; children: ReactNode }) {
  const { d } = usePlace();
  const bg = d.sideBackground;
  return (
    <Region col="side" colored={bg === "accent"}>
      <aside
        className={cx(className, bg === "tint" && "bg-[#f3f4f6]", bg === "accent" && "bg-(--accent)")}
        style={bg === "accent" ? ON_ACCENT : bg === "tint" ? TINT : undefined}
      >
        {children}
      </aside>
    </Region>
  );
}

function luminance(hex: string) {
  const m = hex.match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return 0;
  const [r, g, b] = m.slice(1).map((x) => {
    const c = parseInt(x, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function CVDocument({ cv, template }: { cv: CV; template?: Template }) {
  const { accent, font } = cv.settings;
  const d = designFor(cv, template);
  const light = luminance(accent);
  const style = {
    "--accent": accent,
    "--on-accent": light > 0.4 ? "#111827" : "#ffffff",
    // a light accent is darkened when used as text on white
    "--accent-ink": light > 0.25 ? mix(accent, 45, "#000") : accent,
    "--ink": "#111827",
    "--text": "#1f2937",
    "--soft": "#4b5563",
    "--faint": "#6b7280",
    "--title": "var(--accent-ink)",
    "--heading": d.headingColor === "accent" ? "var(--accent-ink)" : "#111827",
    "--track": "#e5e7eb",
    "--rule": mix("var(--accent)", 25, "#e5e7eb"),
    "--fill": "var(--accent)",
    "--icon": "var(--accent-ink)",
    "--tag-border": "#d1d5db",
    "--tag-filled": "#f3f4f6",
    "--tag-accent": mix("var(--accent)", 12, "#fff"),
    "--fs": `${d.fontSize}px`,
    "--lh": d.lineHeight,
    "--pad": `${d.margin}px`,
    "--gap": `${d.sectionGap}px`,
    "--side-w": `${d.sideWidth}px`,
    "--name-size": `${d.nameSize}px`,
    "--heading-font": `"${d.headingFont === "same" ? font : d.headingFont}", system-ui, sans-serif`,
    fontFamily: `"${font}", system-ui, sans-serif`,
  } as CSSProperties;

  const left = d.sidePosition === "left";
  const coloredSide = d.sideBackground !== "none";
  const visible = resolveSections(cv).filter((s) => !s.hidden);
  const keys = (column?: "main" | "side") => visible.filter((s) => !column || s.column === column).map((s) => s.key);

  const main = (padding: string | false) => (
    <Region col="main">
      <div className={cx(padding)}><Sections keys={keys(d.layout === "single" ? undefined : "main")} cv={cv} /></div>
    </Region>
  );

  return (
    <PlaceContext.Provider value={{ d, col: "main", colored: false }}>
      <div
        className={cx(
          "min-h-[1123px] w-[794px] bg-white text-(length:--fs) leading-(--lh) text-(--text) print:min-h-[297mm] print:w-[210mm] print:[print-color-adjust:exact]",
          d.layout === "sidebar" ? (left ? "grid grid-cols-[var(--side-w)_1fr]" : "grid grid-cols-[1fr_var(--side-w)]") : "flex flex-col",
        )}
        style={style}
      >
        {d.layout === "sidebar" ? (
          <>
            <Side
              className={cx(
                "px-6 py-(--pad)",
                !left && "order-last",
                !coloredSide && (left ? "border-r border-[#e5e7eb]" : "border-l border-[#e5e7eb]"),
              )}
            >
              <div className={cx("mb-6", d.headerAlign === "center" && "flex flex-col items-center text-center")}>
                <Photo cv={cv} />
                <Identity cv={cv} />
              </div>
              <Block id="contact" title={heading(cv, "contact")}><Contacts cv={cv} /></Block>
              <Sections keys={keys("side")} cv={cv} />
            </Side>
            {main("px-[calc(var(--pad)*.9)] py-(--pad)")}
          </>
        ) : (
          <>
            <Header cv={cv} />
            {d.layout === "split" ? (
              <div className={cx("grid flex-1", left ? "grid-cols-[var(--side-w)_1fr]" : "grid-cols-[1fr_var(--side-w)]", !coloredSide && "gap-7 px-(--pad) pb-(--pad)")}>
                {main(coloredSide && cx("pt-[calc(var(--gap)+6px)] pb-(--pad)", left ? "pr-(--pad) pl-7" : "pr-7 pl-(--pad)"))}
                <Side className={cx(left && "order-first", coloredSide && "px-6 pt-[calc(var(--gap)+6px)] pb-(--pad)")}>
                  <Sections keys={keys("side")} cv={cv} />
                </Side>
              </div>
            ) : main("px-(--pad) pb-(--pad)")}
          </>
        )}
      </div>
    </PlaceContext.Provider>
  );
}
