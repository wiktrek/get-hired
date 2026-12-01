import { useState, type ReactNode } from "react";
import { moveAt, patchById, removeById } from "../../lib/list";
import {
  CEFR, cefrToScore, uid,
  type Achievement, type CustomItem, type CV, type Education, type Project, type Experience, type ListOptions, type ListStyle, type SetCv, type Settings,
} from "../../lib/types";
import { useAdvanced, useUi } from "../../lib/ui";
import { Area, Check, Field, Hint, Select, Slider, options } from "../common/fields";
import { addLink, btn, dangerLink, grid, iconBtn, iconBtnDanger, input, link } from "../common/styles";
import { designFor, withDesign, type Design } from "../../lib/design";
import DesignPanel from "./DesignPanel";

type Spec<T> = [key: keyof T & string, label: string, opts?: { type?: string; wide?: boolean; rows?: number; placeholder?: string }];

function Fields<T>({ item, specs, patch }: { item: T; specs: Spec<T>[]; patch: (p: Partial<T>) => void }) {
  return (
    <div className={grid}>
      {specs.map(([key, label, o = {}]) => {
        const props = { label, value: String(item[key] ?? ""), placeholder: o.placeholder, onChange: (v: string) => patch({ [key]: v } as Partial<T>) };
        return o.rows ? <Area key={key} {...props} rows={o.rows} /> : <Field key={key} {...props} type={o.type} wide={o.wide} />;
      })}
    </div>
  );
}

/** A reorderable list of items, each edited with `specs` or a custom `render`. */
function ItemsEditor<T extends { id: string }>({ items, update, blank, addLabel, specs, render }: {
  items: T[];
  update: (fn: (list: T[]) => T[]) => void;
  blank: () => Omit<T, "id">;
  addLabel: string;
  specs?: Spec<T>[];
  render?: (item: T, patch: (p: Partial<T>) => void) => ReactNode;
}) {
  return (
    <>
      {items.map((item, i) => {
        const patch = (p: Partial<T>) => update((list) => patchById(list, item.id, p));
        return (
          <div className="border-t border-line pt-3 first:border-t-0 first:pt-0" key={item.id}>
            <div className="mb-1.5 flex justify-end gap-0.5">
              <button className={iconBtn} aria-label="Move up" disabled={i === 0} onClick={() => update((l) => moveAt(l, i, -1))}>↑</button>
              <button className={iconBtn} aria-label="Move down" disabled={i === items.length - 1} onClick={() => update((l) => moveAt(l, i, 1))}>↓</button>
              <button className={iconBtnDanger} aria-label="Remove" onClick={() => update((l) => removeById(l, item.id))}>✕</button>
            </div>
            {specs ? <Fields item={item} specs={specs} patch={patch} /> : render?.(item, patch)}
          </div>
        );
      })}
      <button className={addLink} onClick={() => update((l) => [...l, { id: uid(), ...blank() } as T])}>{addLabel}</button>
    </>
  );
}

function Section({ title, id = title, defaultOpen = true, children }: {
  title: string; id?: string; defaultOpen?: boolean; children: ReactNode;
}) {
  const { ui, setUi } = useUi();
  if (ui.hiddenPanels.includes(id)) return null;
  const open = ui.open[id] ?? defaultOpen;
  return (
    <details className="group/panel border-b border-line" open={open}>
      <summary
        className="flex cursor-pointer list-none items-center py-3.5 font-semibold after:ml-auto after:font-normal after:text-muted after:content-['+'] group-open/panel:after:content-['−'] [&::-webkit-details-marker]:hidden"
        onClick={(e) => { e.preventDefault(); setUi((u) => ({ ...u, open: { ...u.open, [id]: !open } })); }}
      >
        {title}
      </summary>
      <div className="flex flex-col gap-3.5 pb-4.5">{children}</div>
    </details>
  );
}

const DATES: Spec<Pick<Experience, "start" | "end" | "location">>[] = [
  ["start", "Start", { type: "month" }],
  ["end", "End (empty = present)", { type: "month" }],
  ["location", "Location", { wide: true }],
];
const EXPERIENCE: Spec<Experience>[] = [
  ["role", "Role"], ["company", "Company"], ...DATES,
  ["description", "Description (start lines with - for bullets)", { rows: 4 }],
];
const EDUCATION: Spec<Education>[] = [["degree", "Degree"], ["school", "School"], ...DATES, ["description", "Description", { rows: 2 }]];
const ACHIEVEMENT: Spec<Achievement>[] = [
  ["title", "Achievement", { placeholder: "e.g. 1st place, national olympiad" }],
  ["date", "Date", { placeholder: "e.g. 2024" }],
  ["description", "Details (optional)", { rows: 2 }],
];
const PROJECT: Spec<Project>[] = [["name", "Name"], ["link", "Link"], ["description", "Description", { rows: 2 }]];
const CUSTOM: Spec<CustomItem>[] = [
  ["title", "Title"], ["subtitle", "Subtitle"],
  ["date", "Date", { wide: true, placeholder: "e.g. 2024 or 2022 – 2023" }],
  ["description", "Description (optional)", { rows: 2 }],
];
const blankDated = { location: "", start: "", end: "", description: "" };
const blankCustom = (): Omit<CustomItem, "id"> => ({ title: "", subtitle: "", date: "", description: "" });

const LIST_STYLES: [ListStyle, string][] = [
  ["inline", "Inline (comma separated)"], ["list", "Bullet list"], ["columns", "Bullet list, two columns"], ["tags", "Tags"],
];
const LEVEL_STYLES: [ListStyle, string][] = [["bars", "Level bars"], ["dots", "Level dots"]];

function SkillOptions({ cv, setSetting }: { cv: CV; setSetting: SettingSetter }) {
  const { skillsStyle: style, skillsOptions: o } = cv.settings;
  const advanced = useAdvanced();
  const set = <K extends keyof ListOptions>(k: K) => (v: ListOptions[K]) => setSetting("skillsOptions", { ...o, [k]: v });
  const hasGroups = /^[^,:\n]{1,32}:/m.test(cv.skills);
  const hasLevels = /\(\d/.test(cv.skills);
  return (
    <>
      <Hint>
        Group skills with <code>Label: a, b</code> on their own line. Add a level with <code>React (4)</code> or{" "}
        <code>React (8/10)</code>; levels show with “Level bars” or “Level dots”.
      </Hint>
      <div className={grid}>
        <Select label="Show skills as" value={style} options={[...LIST_STYLES, ...LEVEL_STYLES]} onChange={(v) => setSetting("skillsStyle", v)} />
        {advanced && (
          <>
            {style === "inline" && (
              <Select label="Separator" value={o.separator} onChange={set("separator")}
                options={options({ comma: "Comma ( , )", dot: "Dot ( · )", pipe: "Bar ( | )", slash: "Slash ( / )" })} />
            )}
            {style === "tags" && (
              <Select label="Tag look" value={o.tagStyle} onChange={set("tagStyle")}
                options={options({ outline: "Outline", filled: "Light grey", accent: "Accent tint" })} />
            )}
            {style === "columns" && <Select label="Columns" value={o.columns} onChange={set("columns")} options={[[2, "2"], [3, "3"]]} />}
            {(style === "bars" || style === "dots" || hasLevels) && (
              <Select label="Level scale" value={o.levelMax} onChange={set("levelMax")} options={[[5, "1 – 5"], [10, "1 – 10"]]} />
            )}
            {style === "inline" && hasGroups && (
              <Select label="Group names" value={o.groupLabels} onChange={set("groupLabels")}
                options={options({ inline: "Same line", above: "Above the skills" })} />
            )}
            <Select label="Order" value={o.sort} onChange={set("sort")}
              options={options({ none: "As written", alpha: "A – Z", level: "Highest level first" })} />
          </>
        )}
      </div>
    </>
  );
}

function LinkIconOptions({ cv, setSetting }: { cv: CV; setSetting: SettingSetter }) {
  const o = cv.settings.linkIcons;
  const advanced = useAdvanced();
  const set = (p: Partial<typeof o>) => setSetting("linkIcons", { ...o, ...p });
  return (
    <>
      <Check label="Show logos next to links (email, phone, LinkedIn, GitHub…)" checked={o.show} onChange={(show) => set({ show })} />
      {o.show && advanced && (
        <div className={grid}>
          <Select label="Logo colour" value={o.color} onChange={(color) => set({ color })}
            options={options({ accent: "Accent colour", text: "Same as text", brand: "Brand colours (LinkedIn blue…)" })} />
          <Check className="self-end pb-2" label="Also on project links" checked={o.projects} onChange={(projects) => set({ projects })} />
        </div>
      )}
    </>
  );
}

/** Downscaled, square JPEG so it fits in localStorage. */
function readPhoto(file: File, done: (dataUrl: string) => void) {
  const img = new Image();
  img.onload = () => {
    const size = 320;
    const s = Math.min(img.width, img.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    canvas.getContext("2d")!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
    done(canvas.toDataURL("image/jpeg", 0.85));
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
}

/** Shape and style of the photo, stored with the current template's design. */
function PhotoStyle({ cv, setCv }: { cv: CV; setCv: SetCv }) {
  const d = designFor(cv);
  const set = <K extends keyof Design>(k: K) => (v: Design[K]) => setCv((c) => withDesign(c, k, v));
  return (
    <div className={grid}>
      <Select label="Photo shape" value={d.photoShape} onChange={set("photoShape")}
        options={options({ circle: "Circle", rounded: "Rounded square", square: "Square", portrait: "Portrait" })} />
      <Slider label="Photo size" value={d.photoSize} min={60} max={150} step={5} unit="%" onChange={set("photoSize")} />
      <Select label="Border" value={d.photoBorder} onChange={set("photoBorder")}
        options={options({ none: "None", thin: "Thin line", accent: "Accent colour", ring: "Accent ring with gap" })} />
      <Select label="Colour" value={d.photoColor} onChange={set("photoColor")} options={options({ color: "Colour", grayscale: "Black & white" })} />
      <Check className="col-span-full" label="Soft shadow" checked={d.photoShadow} onChange={set("photoShadow")} />
    </div>
  );
}

function AddCategory({ onAdd }: { onAdd: (title: string) => void }) {
  const [name, setName] = useState<string | null>(null);
  const close = () => setName(null);
  const add = () => {
    if (!name?.trim()) return;
    onAdd(name.trim());
    close();
  };
  if (name === null) return <div className="py-4"><button className={`${addLink} text-sm`} onClick={() => setName("")}>+ Add category</button></div>;
  return (
    <div className="flex gap-1.5 py-4">
      <input
        className={`${input} min-w-0 flex-1`}
        autoFocus
        value={name}
        placeholder="Name, e.g. Awards or Volunteering"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => (e.key === "Enter" ? add() : e.key === "Escape" && close())}
      />
      <button className={btn} onClick={add} disabled={!name.trim()}>Add</button>
      <button className={btn} onClick={close}>Cancel</button>
    </div>
  );
}

type SettingSetter = <K extends keyof Settings>(k: K, v: Settings[K]) => void;
type ListKey = "experience" | "education" | "achievements" | "projects" | "languages" | "customSections";

export default function Editor({ cv, setCv }: { cv: CV; setCv: SetCv }) {
  const advanced = useAdvanced();
  const s = cv.settings;
  const set = <K extends keyof CV>(k: K) => (v: CV[K]) => setCv((c) => ({ ...c, [k]: v }));
  const setPersonal = (k: keyof CV["personal"]) => (v: string) => setCv((c) => ({ ...c, personal: { ...c.personal, [k]: v } }));
  const setSetting: SettingSetter = (k, v) => setCv((c) => ({ ...c, settings: { ...c.settings, [k]: v } }));
  const updateList = <K extends ListKey>(k: K) => (fn: (list: CV[K]) => CV[K]) => setCv((c) => ({ ...c, [k]: fn(c[k]) }));
  const p = cv.personal;
  const updateCategories = updateList("customSections");

  return (
    <div className="px-5 pt-1 pb-15">
      <Section title="Design">
        <DesignPanel cv={cv} setCv={setCv} />
      </Section>

      <Section title="Personal details">
        <div className="flex items-center gap-2">
          {p.photo && <img className="mr-1 size-12 rounded-full object-cover" src={p.photo} alt="" />}
          <label className={`${btn} cursor-pointer`}>
            {p.photo ? "Change photo" : "Add photo"}
            <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && readPhoto(e.target.files[0], setPersonal("photo"))} />
          </label>
          {p.photo && <button className={btn} onClick={() => setPersonal("photo")("")}>Remove</button>}
        </div>
        {p.photo && <PhotoStyle cv={cv} setCv={setCv} />}
        <LinkIconOptions cv={cv} setSetting={setSetting} />
        <Hint>A photo is optional. Leave it out when applying in the UK, US, Ireland or Canada.</Hint>
        <div className={grid}>
          <Field label="Full name" value={p.name} onChange={setPersonal("name")} />
          <Field label="Job title" value={p.title} onChange={setPersonal("title")} />
          <Field label="Email" type="email" value={p.email} onChange={setPersonal("email")} />
          <Field label="Phone" value={p.phone} onChange={setPersonal("phone")} />
          <Field label="Location" value={p.location} onChange={setPersonal("location")} />
          {(advanced || p.website) && <Field label="Website" value={p.website} onChange={setPersonal("website")} />}
          <Field label="LinkedIn" value={p.linkedin} onChange={setPersonal("linkedin")} />
          {(advanced || p.github) && <Field label="GitHub" value={p.github} onChange={setPersonal("github")} />}
        </div>
      </Section>

      <Section title="Profile">
        <Area label="Summary" rows={5} value={cv.summary} onChange={set("summary")} placeholder="A short paragraph about you…" />
      </Section>

      <Section title="Experience">
        <ItemsEditor items={cv.experience} update={updateList("experience")} specs={EXPERIENCE}
          blank={() => ({ role: "", company: "", ...blankDated })} addLabel="+ Add experience" />
      </Section>

      <Section title="Education">
        <ItemsEditor items={cv.education} update={updateList("education")} specs={EDUCATION}
          blank={() => ({ degree: "", school: "", ...blankDated })} addLabel="+ Add education" />
      </Section>

      <Section title="Achievements">
        <ItemsEditor items={cv.achievements} update={updateList("achievements")} specs={ACHIEVEMENT}
          blank={() => ({ title: "", date: "", description: "" })} addLabel="+ Add achievement" />
      </Section>

      <Section title="Projects" defaultOpen={false}>
        <ItemsEditor items={cv.projects} update={updateList("projects")} specs={PROJECT}
          blank={() => ({ name: "", link: "", description: "" })} addLabel="+ Add project" />
      </Section>

      <Section title="Languages">
        <div className={grid}>
          {advanced && (
            <Select label="Level scale" value={s.langScale} onChange={(v) => setSetting("langScale", v)}
              options={options({ cefr: "CEFR (A1 – C2)", score: "Score (1 – 10)" })} />
          )}
          <Select label="Show as" value={s.langStyle} onChange={(v) => setSetting("langStyle", v)}
            options={options({ bar: "Bar", circle: "Circle", text: "Level (e.g. C1)" })} />
        </div>
        <ItemsEditor
          items={cv.languages}
          update={updateList("languages")}
          blank={() => ({ name: "", level: "B1", score: 5 })}
          addLabel="+ Add language"
          render={(l, patch) => (
            <div className={grid}>
              <Field label="Language" value={l.name} onChange={(name) => patch({ name })} />
              {s.langScale === "cefr" ? (
                <Select label="Level" value={l.level} options={CEFR.map((c) => [c, c] as const)}
                  onChange={(level) => patch({ level, score: cefrToScore(level) })} />
              ) : (
                <Slider label="Level" unit=" / 10" value={l.score} min={1} max={10} onChange={(score) => patch({ score })} />
              )}
            </div>
          )}
        />
      </Section>

      <Section title="Skills">
        <Area label="Skills: comma separated or one per line" value={cv.skills} onChange={set("skills")}
          placeholder={"Languages: TypeScript (5), Python (4)\nTools: Git, Docker"} />
        <SkillOptions cv={cv} setSetting={setSetting} />
      </Section>

      <Section title="Interests">
        <Area label="Interests: one per line or comma separated" rows={3} value={cv.interests} onChange={set("interests")}
          placeholder={"Chess\nCycling"} />
        <Select label="Show interests as" value={s.interestsStyle} options={LIST_STYLES} onChange={(v) => setSetting("interestsStyle", v)} />
      </Section>

      {cv.customSections.map((sec, i) => {
        const patch = (p: Partial<typeof sec>) => updateCategories((l) => patchById(l, sec.id, p));
        return (
          <Section key={sec.id} id={`custom:${sec.id}`} title={sec.title || "Untitled category"}>
            <Field label="Category name" value={sec.title} onChange={(title) => patch({ title })} />
            <ItemsEditor items={sec.items} specs={CUSTOM} blank={blankCustom} addLabel="+ Add entry"
              update={(fn) => updateCategories((l) => l.map((x) => (x.id === sec.id ? { ...x, items: fn(x.items) } : x)))} />
            <div className="flex justify-end gap-1 border-t border-line pt-2">
              {i > 0 && <button className={link} onClick={() => updateCategories((l) => moveAt(l, i, -1))}>Move up</button>}
              {i < cv.customSections.length - 1 && <button className={link} onClick={() => updateCategories((l) => moveAt(l, i, 1))}>Move down</button>}
              <button className={dangerLink} onClick={() => confirm(`Delete the "${sec.title || "Untitled"}" category?`) && updateCategories((l) => removeById(l, sec.id))}>
                Delete category
              </button>
            </div>
          </Section>
        );
      })}

      <AddCategory onAdd={(title) => updateCategories((l) => [...l, { id: uid(), title, items: [{ id: uid(), ...blankCustom() }] }])} />
    </div>
  );
}
