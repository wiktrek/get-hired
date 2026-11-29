import { useEffect, useRef, useState, type ReactNode } from "react";
import { useEscape } from "../../lib/shortcuts";
import { PANELS, useUi, type UiPrefs } from "../../lib/ui";
import { btnSmall, link, segment, segmented } from "../common/styles";

const MODES: [UiPrefs["mode"], string, string][] = [
  ["simple", "Simple", "Only the essentials"],
  ["advanced", "Advanced", "Every layout, style and section option"],
];

function MenuCheck({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-[13px] hover:bg-hover">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  );
}

export default function ViewMenu() {
  const { ui, setUi } = useUi();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const set = (p: Partial<UiPrefs>) => setUi((u) => ({ ...u, ...p }));

  useEscape(() => setOpen(false), open);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const togglePanel = (p: string) =>
    set({ hiddenPanels: ui.hiddenPanels.includes(p) ? ui.hiddenPanels.filter((x) => x !== p) : [...ui.hiddenPanels, p] });
  const setAllOpen = (value: boolean) => set({ open: Object.fromEntries(PANELS.map((p) => [p, value])) });

  return (
    <div className="flex items-center gap-2">
      <div className={segmented} role="group" aria-label="Editor mode">
        {MODES.map(([mode, label, title]) => (
          <button key={mode} className={segment(ui.mode === mode, "px-2.5 py-[5px] text-[13px]")} title={title} onClick={() => set({ mode })}>
            {label}
          </button>
        ))}
      </div>

      <div className="relative" ref={ref}>
        <button className={`${btnSmall} ${open ? "bg-hover" : ""}`} aria-expanded={open} onClick={() => setOpen(!open)}>View ▾</button>
        {open && (
          <div className="absolute top-[calc(100%+6px)] left-0 z-20 flex w-[250px] flex-col gap-0.5 rounded-md border border-line bg-bg p-2 shadow-lg" role="menu">
            <MenuCheck checked={ui.tips} onChange={(tips) => set({ tips })}>Show tips</MenuCheck>
            <MenuCheck checked={ui.preview} onChange={(preview) => set({ preview })}>Show CV preview</MenuCheck>
            <div className="mt-1.5 border-t border-line px-1.5 pt-2 pb-0.5 text-[11.5px] text-muted">Editor panels</div>
            {PANELS.map((p) => (
              <MenuCheck key={p} checked={!ui.hiddenPanels.includes(p)} onChange={() => togglePanel(p)}>{p}</MenuCheck>
            ))}
            <div className="mt-1.5 flex gap-1 border-t border-line pt-1.5">
              <button className={link} onClick={() => setAllOpen(true)}>Expand all</button>
              <button className={link} onClick={() => setAllOpen(false)}>Collapse all</button>
              {ui.hiddenPanels.length > 0 && <button className={link} onClick={() => set({ hiddenPanels: [] })}>Show all</button>}
            </div>
            <p className="mx-1.5 mt-1 mb-0.5 text-[11.5px] text-muted">Hiding a panel only hides it here. Use Design → Sections to hide something from the CV.</p>
          </div>
        )}
      </div>
    </div>
  );
}
