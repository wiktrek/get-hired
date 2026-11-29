import { useCallback, useState } from "react";
import { loadUi, saveUi, UiContext, type UiPrefs } from "./lib/ui";
import { Router } from "./routes";

export default function App() {
  const [ui, setUiState] = useState(loadUi);
  const setUi = useCallback((fn: (u: UiPrefs) => UiPrefs) => setUiState((u) => {
    const next = fn(u);
    saveUi(next);
    return next;
  }), []);
  return (
    <UiContext.Provider value={{ ui, setUi }}>
      <Router />
    </UiContext.Provider>
  );
}
