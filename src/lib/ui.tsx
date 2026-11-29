import { createContext, useContext } from "react";
import { read, write } from "./storage";

/** Editor preferences, per browser (not per CV). */
export interface UiPrefs {
  mode: "simple" | "advanced";
  tips: boolean;
  preview: boolean;
  hiddenPanels: string[];
  /** missing = the panel's default */
  open: Record<string, boolean>;
}

export const PANELS = [
  "Design", "Personal details", "Profile", "Experience", "Education", "Achievements",
  "Projects", "Languages", "Skills", "Interests",
] as const;

const KEY = "get-hired:ui";
const DEFAULTS: UiPrefs = { mode: "simple", tips: true, preview: true, hiddenPanels: [], open: {} };

export const loadUi = (): UiPrefs => ({ ...DEFAULTS, ...read<Partial<UiPrefs>>(KEY, {}) });
export const saveUi = (ui: UiPrefs) => write(KEY, ui);

export const UiContext = createContext<{ ui: UiPrefs; setUi: (fn: (u: UiPrefs) => UiPrefs) => void }>({
  ui: DEFAULTS,
  setUi: () => {},
});
export const useUi = () => useContext(UiContext);
export const useAdvanced = () => useUi().ui.mode === "advanced";
