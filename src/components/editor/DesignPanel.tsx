import type { ReactNode } from "react";
import { defaultSections, designFor, PRESETS, resolveSections, templateName, type Design, type SectionConfig } from "../../lib/design";
import { CV_LANGUAGES, STRINGS, type HeadingKey } from "../../lib/i18n";
import { moveAt } from "../../lib/list";
import { FONTS, type CV, type SetCv, type Settings } from "../../lib/types";
import { useAdvanced } from "../../lib/ui";
import { ColorField, Hint, Select, Slider, options } from "../common/fields";
import { grid, iconBtn, label, linkInline, segment, segmented } from "../common/styles";
import TemplatePicker from "../preview/TemplatePicker";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[12.5px] font-semibold">{title}</div>
      <div className={grid}>{children}</div>
    </div>
  );
}

const sectionName = (cv: CV, key: string) =>
  key.startsWith("custom:")
    ? cv.customSections.find((s) => `custom:${s.id}` === key)?.title || "Untitled"
    : cv.sectionTitles[key]?.trim() || STRINGS[cv.settings.cvLang][key as HeadingKey];

const fontOptions = FONTS.map((f) => [f, f] as const);

export default function DesignPanel({ cv, setCv }: { cv: CV; setCv: SetCv }) {
  const s = cv.settings;
  const d = designFor(cv);
  const customized = Object.keys(s.designOverrides[s.template] ?? {}).length > 0;
  const twoColumns = d.layout !== "single";
  const advanced = useAdvanced();
  const sections = resolveSections(cv);

  const setSetting = <K extends keyof Settings>(k: K, v: Settings[K]) =>
    setCv((c) => ({ ...c, settings: { ...c.settings, [k]: v } }));

  /** Store a change for the current template; values equal to the preset are dropped. */
  const set = <K extends keyof Design>(k: K) => (v: Design[K]) =>
    setCv((c) => {
      const t = c.settings.template;
      const next: Partial<Design> = { ...c.settings.designOverrides[t], [k]: v };
      if (PRESETS[t][k] === v) delete next[k];
      return { ...c, settings: { ...c.settings, designOverrides: { ...c.settings.designOverrides, [t]: next } } };
    });

  const updateSections = (fn: (list: SectionConfig[]) => SectionConfig[]) =>
    setCv((c) => ({ ...c, settings: { ...c.settings, sections: fn(resolveSections(c)) } }));
  const patchSection = (key: string, p: Partial<SectionConfig>) =>
    updateSections((list) => list.map((x) => (x.key === key ? { ...x, ...p } : x)));

  return (
    <>
      <div className={grid}>
        <div className="flex min-w-0 flex-col gap-1">
          <span className={label}>Template</span>
          <TemplatePicker cv={cv} onChange={(t) => setSetting("template", t)} />
        </div>
        <Select label="CV language" value={s.cvLang} options={options(CV_LANGUAGES)} onChange={(v) => setSetting("cvLang", v)} />
        {advanced && <Select label="Font" value={s.font} options={fontOptions} onChange={(v) => setSetting("font", v)} />}
        <ColorField label="Accent colour" value={s.accent} onChange={(v) => setSetting("accent", v)} />
      </div>

      {!advanced && customized && <Hint>This template has your own changes. Switch to Advanced to edit them.</Hint>}
      {advanced && (
        <details className="group/customize rounded-md border border-line">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-[13px] font-medium after:ml-auto after:text-muted after:content-['+'] group-open/customize:after:content-['−'] [&::-webkit-details-marker]:hidden">
            Customize template
            {customized && <span className="rounded-sm border border-line px-1.5 text-[11px] font-normal text-muted">customized</span>}
          </summary>
          <div className="flex flex-col gap-3.5 px-3 pb-3.5">
            <Hint>
              Changes apply to the {templateName(s.template)} template of this CV only.{" "}
              {customized && (
                <button className={linkInline} onClick={() => setSetting("designOverrides", { ...s.designOverrides, [s.template]: {} })}>
                  Reset to template
                </button>
              )}
            </Hint>

            <Group title="Layout">
              <Select label="Columns" value={d.layout} onChange={set("layout")}
                options={options({ single: "One column", sidebar: "Side panel", split: "Header + two columns" })} />
              {twoColumns && (
                <>
                  <Select label="Side column" value={d.sidePosition} onChange={set("sidePosition")} options={options({ left: "Left", right: "Right" })} />
                  <Slider label="Side width" value={d.sideWidth} min={180} max={320} step={10} unit="px" onChange={set("sideWidth")} />
                  <Select label="Side background" value={d.sideBackground} onChange={set("sideBackground")}
                    options={options({ accent: "Accent colour", tint: "Light grey", none: "None" })} />
                </>
              )}
            </Group>

            <Group title="Header">
              <Select label="Style" value={d.headerStyle} onChange={set("headerStyle")}
                options={options({ plain: "Plain", line: "Line below", band: "Dark band", accentBand: "Accent band", rules: "Contacts between rules" })} />
              <Select label="Alignment" value={d.headerAlign} onChange={set("headerAlign")} options={options({ left: "Left", center: "Centred" })} />
              <Slider label="Name size" value={d.nameSize} min={22} max={48} unit="px" onChange={set("nameSize")} />
              <Select label="Name style" value={d.nameStyle} onChange={set("nameStyle")} options={options({ normal: "Normal", spaced: "Spaced capitals" })} />
              <Select label="Photo shape" value={d.photoShape} onChange={set("photoShape")}
                options={options({ circle: "Circle", rounded: "Rounded", square: "Square" })} />
            </Group>

            <Group title="Section headings">
              <Select label="Style" value={d.headingStyle} onChange={set("headingStyle")}
                options={options({ plain: "Plain", underline: "Underlined", bar: "Accent bar", lines: "Centred between lines", label: "Label column" })} />
              <Select label="Colour" value={d.headingColor} onChange={set("headingColor")} options={options({ accent: "Accent", text: "Black" })} />
              <Select label="Letters" value={d.headingCase} onChange={set("headingCase")} options={options({ upper: "CAPITALS", normal: "Normal" })} />
              <Select label="Font" value={d.headingFont} onChange={set("headingFont")} options={[["same", "Same as text"], ...fontOptions]} />
            </Group>

            <Group title="Text & spacing">
              <Slider label="Text size" value={d.fontSize} min={11} max={15} step={0.5} unit="px" onChange={set("fontSize")} />
              <Slider label="Line spacing" value={d.lineHeight} min={1.2} max={1.8} step={0.05} onChange={set("lineHeight")} />
              <Slider label="Page margins" value={d.margin} min={24} max={72} step={2} unit="px" onChange={set("margin")} />
              <Slider label="Space between sections" value={d.sectionGap} min={8} max={36} step={2} unit="px" onChange={set("sectionGap")} />
              <Select label="Entries" value={d.entryStyle} onChange={set("entryStyle")} options={options({ standard: "Standard", timeline: "Timeline" })} />
            </Group>
          </div>
        </details>
      )}

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between text-[12.5px] font-semibold">
          Sections
          {advanced && (
            <span>
              <button className={`${linkInline} font-normal`} onClick={() => setSetting("sections", defaultSections())}>Experience first</button>
              {" · "}
              <button className={`${linkInline} font-normal`} onClick={() => setSetting("sections", defaultSections(true))}>Education first</button>
            </span>
          )}
        </div>
        <ul className="rounded-md border border-line">
          {sections.map((sec, i) => (
            <li key={sec.key} className="flex items-center gap-2 border-t border-line py-1.5 pr-1.5 pl-2.5 first:border-t-0">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                <input type="checkbox" checked={!sec.hidden} onChange={(e) => patchSection(sec.key, { hidden: !e.target.checked })} />
                <span className={`truncate ${sec.hidden ? "text-muted line-through" : ""}`}>{sectionName(cv, sec.key)}</span>
              </label>
              {advanced && twoColumns && (
                <div className={segmented} role="group" aria-label="Column">
                  {(["main", "side"] as const).map((col) => (
                    <button key={col} className={segment(sec.column === col)} onClick={() => patchSection(sec.key, { column: col })}>
                      {col === "main" ? "Main" : "Side"}
                    </button>
                  ))}
                </div>
              )}
              {advanced && (
                <div className="flex gap-0.5">
                  <button className={iconBtn} aria-label="Move up" disabled={i === 0} onClick={() => updateSections((l) => moveAt(l, i, -1))}>↑</button>
                  <button className={iconBtn} aria-label="Move down" disabled={i === sections.length - 1} onClick={() => updateSections((l) => moveAt(l, i, 1))}>↓</button>
                </div>
              )}
            </li>
          ))}
        </ul>
        <Hint>
          Untick to hide a section.{advanced && " Use the arrows to reorder and Main / Side to pick a column."} Double-click a heading on the CV to
          rename it.{" "}
          {Object.values(cv.sectionTitles).some(Boolean) && (
            <button className={linkInline} onClick={() => setCv((c) => ({ ...c, sectionTitles: {} }))}>Reset headings</button>
          )}
        </Hint>
      </div>
    </>
  );
}
