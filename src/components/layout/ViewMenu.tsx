import { useEffect, useRef, useState } from "react";
import { useEscape } from "../../lib/shortcuts";
import { PANELS, useUi, type UiPrefs } from "../../lib/ui";

const MODES: [UiPrefs["mode"], string, string][] = [
  ["simple", "Simple", "Only the essentials"],
  ["advanced", "Advanced", "Every layout, style and section option"],
];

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
    <div className="view-controls">
      <div className="segmented mode-switch" role="group" aria-label="Editor mode">
        {MODES.map(([mode, label, title]) => (
          <button key={mode} className={ui.mode === mode ? "on" : ""} title={title} onClick={() => set({ mode })}>{label}</button>
        ))}
      </div>

      <div className="menu-wrap" ref={ref}>
        <button className="menu-button" aria-expanded={open} onClick={() => setOpen(!open)}>View ▾</button>
        {open && (
          <div className="menu" role="menu">
            <label className="menu-check">
              <input type="checkbox" checked={ui.tips} onChange={(e) => set({ tips: e.target.checked })} /> Show tips
            </label>
            <label className="menu-check">
              <input type="checkbox" checked={ui.preview} onChange={(e) => set({ preview: e.target.checked })} /> Show CV preview
            </label>
            <div className="menu-label">Editor panels</div>
            {PANELS.map((p) => (
              <label className="menu-check" key={p}>
                <input type="checkbox" checked={!ui.hiddenPanels.includes(p)} onChange={() => togglePanel(p)} /> {p}
              </label>
            ))}
            <div className="menu-row">
              <button className="link" onClick={() => setAllOpen(true)}>Expand all</button>
              <button className="link" onClick={() => setAllOpen(false)}>Collapse all</button>
              {ui.hiddenPanels.length > 0 && <button className="link" onClick={() => set({ hiddenPanels: [] })}>Show all</button>}
            </div>
            <p className="menu-note">Hiding a panel only hides it here. Use Design → Sections to hide something from the CV.</p>
          </div>
        )}
      </div>
    </div>
  );
}
