import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { designFor, resolveSections } from "../../lib/design";
import { formatMonth, STRINGS, type HeadingKey } from "../../lib/i18n";
import { CEFR, emptyCV, type CV, type Language, type ListOptions, type ListStyle, type SetCv, type Template } from "../../lib/types";
import InlineEdit from "../common/InlineEdit";
import { Icon, iconForUrl, type IconName } from "./icons";

/** A4 at 96 dpi */
export const PAGE = { width: 794, height: 1123 };

const hasText = (...v: string[]) => v.some((x) => x.trim());
const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);
const heading = (cv: CV, key: HeadingKey) => cv.sectionTitles[key]?.trim() || STRINGS[cv.settings.cvLang][key];

function dateMeta(cv: CV, e: { start: string; end: string; location: string }) {
  const lang = cv.settings.cvLang;
  const range = e.start || e.end ? `${formatMonth(e.start, lang)} – ${e.end ? formatMonth(e.end, lang) : STRINGS[lang].present}` : "";
  return [range, e.location].filter(Boolean).join(" · ");
}

/** Only set in the main preview: makes headings renamable by double-click. */
const RenameContext = createContext<((id: string, title: string) => void) | null>(null);

function Heading({ id, title }: { id: string; title: string }) {
  const rename = useContext(RenameContext);
  const [editing, setEditing] = useState(false);
  if (!rename) return <h2>{title}</h2>;
  if (editing) {
    return (
      <h2>
        <InlineEdit className="cv-heading-input" value={title} onCommit={(v) => rename(id, v)} onClose={() => setEditing(false)} />
      </h2>
    );
  }
  return <h2 className="cv-heading-editable" title="Double-click to rename" onDoubleClick={() => setEditing(true)}>{title}</h2>;
}

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="cv-block">
      <Heading id={id} title={title} />
      <div className="cv-block-body">{children}</div>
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
      ? <ul key={i}>{g.map((l, j) => <li key={j}>{l.replace(BULLET, "")}</li>)}</ul>
      : <p key={i}>{g[0]}</p>,
  );
}

const Bar = ({ fraction }: { fraction: number }) => <div className="cv-bar"><div style={{ width: `${fraction * 100}%` }} /></div>;

const splitItems = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
const GROUP = /^([^,:]{1,32}):\s*(.+)$/;
const LEVEL = /^(.*?)\s*\((\d+(?:[.,]\d+)?)\s*(?:\/\s*(\d+))?\)\s*$/; // "React (4)" or "React (8/10)"
const SEPARATORS: Record<ListOptions["separator"], string> = { comma: ", ", dot: " · ", pipe: " | ", slash: " / " };
const PLAIN_LIST = emptyCV().settings.skillsOptions;

function Items({ raw, style, o }: { raw: string[]; style: ListStyle; o: ListOptions }) {
  const items = raw.map((r) => {
    const m = r.match(LEVEL);
    if (!m) return { name: r, fraction: null };
    return { name: m[1], fraction: Math.min(1, parseFloat(m[2].replace(",", ".")) / (m[3] ? +m[3] : o.levelMax)) };
  });
  if (o.sort === "alpha") items.sort((a, b) => a.name.localeCompare(b.name));
  if (o.sort === "level") items.sort((a, b) => (b.fraction ?? -1) - (a.fraction ?? -1));

  switch (style) {
    case "tags":
      return <div className={`cv-tags tags-${o.tagStyle}`}>{items.map((x, i) => <span key={i}>{x.name}</span>)}</div>;
    case "list":
    case "columns":
      return (
        <ul className={`cv-list ${style === "columns" ? `cols cols-${o.columns}` : ""}`}>
          {items.map((x, i) => <li key={i}>{x.name}</li>)}
        </ul>
      );
    case "bars":
    case "dots":
      return (
        <ul className={`cv-levels levels-${style}`}>
          {items.map((x, i) => (
            <li key={i}>
              <span>{x.name}</span>
              {x.fraction !== null && (style === "bars" ? <Bar fraction={x.fraction} /> : (
                <span className="cv-dots">
                  {Array.from({ length: o.levelMax }, (_, j) => <i key={j} className={j < Math.round(x.fraction! * o.levelMax) ? "on" : ""} />)}
                </span>
              ))}
            </li>
          ))}
        </ul>
      );
    default:
      return <p>{items.map((x) => x.name).join(SEPARATORS[o.separator])}</p>;
  }
}

/** Skills / interests. With `groups`, lines like "Frontend: React, Vue" become labelled groups. */
function ItemList({ text, style, o = PLAIN_LIST, groups }: { text: string; style: ListStyle; o?: ListOptions; groups?: boolean }) {
  const ls = lines(text);
  if (!groups || !ls.some((l) => GROUP.test(l))) return <Items raw={splitItems(text)} style={style} o={o} />;
  const inline = o.groupLabels === "inline" && style === "inline";
  return (
    <div className="cv-groups">
      {ls.map((l, i) => {
        const m = l.match(GROUP);
        return m ? (
          <div className={`cv-group ${inline ? "inline" : ""}`} key={i}>
            <strong>{m[1]}{inline && ": "}</strong>
            <Items raw={splitItems(m[2])} style={style} o={o} />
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
  const { color } = cv.settings.linkIcons;
  const content = <>{icon && <Icon name={icon} brand={color === "brand"} />}{children}</>;
  return href ? <a href={href} target="_blank" rel="noreferrer">{content}</a> : content;
}

function Contacts({ cv }: { cv: CV }) {
  const p = cv.personal;
  const { show, color } = cv.settings.linkIcons;
  const items: [text: string, icon: IconName, href?: string][] = [
    [p.email, "email", `mailto:${p.email}`],
    [p.phone, "phone", `tel:${p.phone.replace(/[^\d+]/g, "")}`],
    [p.location, "location"],
    [display(p.website), iconForUrl(p.website, "website"), toUrl(p.website)],
    [display(p.linkedin), "linkedin", profileUrl(p.linkedin, "https://www.linkedin.com/in/")],
    [display(p.github), "github", profileUrl(p.github, "https://github.com/")],
  ];
  return (
    <ul className={`cv-contacts ${show ? `with-icons icons-${color}` : ""}`}>
      {items.filter(([text]) => text.trim()).map(([text, icon, href]) => (
        <li key={icon + text}><Link cv={cv} href={href} icon={show ? icon : undefined}>{text}</Link></li>
      ))}
    </ul>
  );
}

function Entry({ title, sub, meta, body }: { title: string; sub?: string; meta?: ReactNode; body: string }) {
  return (
    <div className="cv-entry">
      <div className="cv-entry-head">
        <div>{title && <strong>{title}</strong>}{sub && <span className="at">{title && " · "}{sub}</span>}</div>
        {meta && <div className="cv-meta">{meta}</div>}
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
      <li className="cv-lang lang-circle">
        <svg className="cv-lang-ring" viewBox="0 0 36 36" aria-hidden="true">
          <circle className="track" cx="18" cy="18" r="15" />
          <circle className="fill" cx="18" cy="18" r="15" strokeDasharray={`${fraction * c} ${c}`} transform="rotate(-90 18 18)" />
          <text x="18" y="18" dominantBaseline="central" textAnchor="middle">{cefr ? (isNative ? native[0] : lang.level) : lang.score}</text>
        </svg>
        <span>{lang.name}</span>
      </li>
    );
  }
  return (
    <li className="cv-lang">
      <div className="cv-lang-head">
        <span>{lang.name}</span>
        {langStyle === "text" && <em>{label}</em>}
      </div>
      {langStyle === "bar" && <Bar fraction={fraction} />}
    </li>
  );
}

/** A section's content, or null when it has nothing to show. */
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
        <Entry key={p.id} title={p.name} body={p.description} meta={p.link && (
          <span className={icons ? `with-icon icons-${s.linkIcons.color}` : ""}>
            <Link cv={cv} href={toUrl(p.link)} icon={icons ? iconForUrl(p.link) : undefined}>{display(p.link)}</Link>
          </span>
        )} />
      ));
    }
    case "languages": {
      const shown = entries(cv.languages, (l) => hasText(l.name), (l) => <LanguageRow key={l.id} lang={l} cv={cv} />);
      return shown && <ul className="cv-langs">{shown}</ul>;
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
    return <Block key={key} id={key} title={title}>{content}</Block>;
  });
}

const Photo = ({ cv }: { cv: CV }) => (cv.personal.photo ? <img className="cv-photo" src={cv.personal.photo} alt="" /> : null);

function Identity({ cv }: { cv: CV }) {
  return (
    <>
      <h1>{cv.personal.name || "Your Name"}</h1>
      {cv.personal.title && <div className="cv-title">{cv.personal.title}</div>}
    </>
  );
}

function Header({ cv }: { cv: CV }) {
  return (
    <header className="cv-header">
      <Photo cv={cv} />
      <div className="cv-header-text">
        <Identity cv={cv} />
        <Contacts cv={cv} />
      </div>
    </header>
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
    "--accent-ink": light > 0.25 ? `color-mix(in srgb, ${accent} 45%, #000)` : accent,
    "--fs": `${d.fontSize}px`,
    "--lh": d.lineHeight,
    "--pad": `${d.margin}px`,
    "--gap": `${d.sectionGap}px`,
    "--side-w": `${d.sideWidth}px`,
    "--name-size": `${d.nameSize}px`,
    "--heading-font": `"${d.headingFont === "same" ? font : d.headingFont}", system-ui, sans-serif`,
    fontFamily: `"${font}", system-ui, sans-serif`,
  } as CSSProperties;

  const classes = {
    layout: d.layout, side: d.sidePosition, sidebg: d.sideBackground, align: d.headerAlign, header: d.headerStyle,
    name: d.nameStyle, photo: d.photoShape, h: d.headingStyle, hcolor: d.headingColor, hcase: d.headingCase, entries: d.entryStyle,
  };
  const className = ["cv-page", ...Object.entries(classes).map(([k, v]) => `${k}-${v}`)].join(" ");

  const visible = resolveSections(cv).filter((s) => !s.hidden);
  const keys = (column?: "main" | "side") => visible.filter((s) => !column || s.column === column).map((s) => s.key);
  const main = <div className="cv-main"><Sections keys={keys(d.layout === "single" ? undefined : "main")} cv={cv} /></div>;

  return (
    <div className={className} style={style}>
      {d.layout === "sidebar" ? (
        <>
          <aside className="cv-side">
            <div className="cv-side-head">
              <Photo cv={cv} />
              <Identity cv={cv} />
            </div>
            <Block id="contact" title={heading(cv, "contact")}><Contacts cv={cv} /></Block>
            <Sections keys={keys("side")} cv={cv} />
          </aside>
          {main}
        </>
      ) : (
        <>
          <Header cv={cv} />
          {d.layout === "split" ? (
            <div className="cv-columns">
              {main}
              <aside className="cv-side"><Sections keys={keys("side")} cv={cv} /></aside>
            </div>
          ) : main}
        </>
      )}
    </div>
  );
}

export default function Preview({ cv, setCv }: { cv: CV; setCv: SetCv }) {
  const rename = useCallback((id: string, title: string) => {
    const t = title.trim();
    setCv((c) => {
      if (!id.startsWith("custom:")) return { ...c, sectionTitles: { ...c.sectionTitles, [id]: t } }; // empty = default heading
      if (!t) return c;
      return { ...c, customSections: c.customSections.map((x) => (`custom:${x.id}` === id ? { ...x, title: t } : x)) };
    });
  }, [setCv]);

  const wrap = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(0);

  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => {
      setScale(Math.min(1, (wrap.current!.clientWidth - 48) / PAGE.width));
      setHeight(page.current!.offsetHeight);
    });
    ro.observe(wrap.current!);
    ro.observe(page.current!);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="preview-wrap" ref={wrap}>
      <div className="preview-sizer" style={{ height: height * scale, width: PAGE.width * scale }}>
        <div className="preview-scale" ref={page} style={{ transform: `scale(${scale})` }}>
          <RenameContext.Provider value={rename}>
            <CVDocument cv={cv} />
          </RenameContext.Provider>
        </div>
      </div>
    </div>
  );
}
