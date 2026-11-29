import { useCallback, useEffect, useRef, useState } from "react";
import { navigate } from "./router";
import { loadCurrentId, loadDraft, loadLibrary, newSaved, saveCurrentId, saveLibrary, type SavedCV } from "./storage";
import { emptyCV, type CV } from "./types";

const AUTOSAVE_DELAY = 500;
export type SaveStatus = "saved" | "saving" | "error";

function init(wantedId?: string) {
  let library = loadLibrary();
  let entry = library.find((s) => s.id === wantedId) ?? library.find((s) => s.id === loadCurrentId()) ?? library[0];
  if (!entry) {
    const draft = loadDraft();
    entry = newSaved(draft.personal.name ? `${draft.personal.name} – CV` : "Untitled CV", draft);
    library = [entry];
    saveLibrary(library);
  }
  return { library, currentId: entry.id, cv: entry.cv };
}

/** Saved CVs and the one being edited (autosaved). The open CV follows the URL. */
export function useLibrary(routeId?: string) {
  const [initial] = useState(() => init(routeId));
  const [library, setLibrary] = useState(initial.library);
  const [currentId, setCurrentId] = useState(initial.currentId);
  const [cv, setCv] = useState<CV>(initial.cv);
  const [status, setStatus] = useState<SaveStatus>("saved");

  // refs so timers and event handlers see the latest values
  const libRef = useRef(library);
  const cvRef = useRef(cv);
  const idRef = useRef(currentId);
  libRef.current = library;
  cvRef.current = cv;
  idRef.current = currentId;

  const current = library.find((s) => s.id === currentId);

  const persist = useCallback((lib: SavedCV[]) => {
    libRef.current = lib;
    setLibrary(lib);
    setStatus(saveLibrary(lib) ? "saved" : "error");
  }, []);

  const saveNow = useCallback(() => {
    const entry = libRef.current.find((s) => s.id === idRef.current);
    if (!entry) return;
    if (entry.cv === cvRef.current) return setStatus((s) => (s === "error" ? s : "saved"));
    persist(libRef.current.map((s) => (s === entry ? { ...s, cv: cvRef.current, updatedAt: Date.now() } : s)));
  }, [persist]);

  useEffect(() => {
    if (current?.cv === cv) return;
    setStatus("saving");
    const t = setTimeout(saveNow, AUTOSAVE_DELAY);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cv]);

  // save pending edits when the tab closes or the editor is left
  useEffect(() => {
    window.addEventListener("beforeunload", saveNow);
    return () => {
      window.removeEventListener("beforeunload", saveNow);
      saveNow();
    };
  }, [saveNow]);

  useEffect(() => { saveCurrentId(currentId); }, [currentId]);

  // load the CV named in the URL, or fix the URL if it names none
  useEffect(() => {
    if (routeId === idRef.current) return;
    const entry = libRef.current.find((s) => s.id === routeId);
    if (!entry) return navigate(`/create/${idRef.current}`, { replace: true });
    saveNow();
    setCurrentId(entry.id);
    setCv(entry.cv);
  }, [routeId, saveNow]);

  const open = (id: string, replace = false) => navigate(`/create/${id}`, { replace });

  const update = (fn: (lib: SavedCV[]) => SavedCV[]) => {
    saveNow();
    persist(fn(libRef.current));
  };

  const create = (name: string, data: CV) => {
    const entry = newSaved(name, data);
    update((lib) => [entry, ...lib]);
    open(entry.id);
  };

  const rename = (id: string, name: string) => {
    if (name.trim()) update((lib) => lib.map((s) => (s.id === id ? { ...s, name: name.trim() } : s)));
  };

  const duplicate = (id: string) =>
    update((lib) => {
      const src = lib.find((s) => s.id === id);
      return src ? [newSaved(`${src.name} (copy)`, src.cv), ...lib] : lib;
    });

  const remove = (id: string) => {
    let next = newSaved("Untitled CV", emptyCV());
    update((lib) => {
      const rest = lib.filter((s) => s.id !== id);
      if (!rest.length) return [next];
      next = rest[0];
      return rest;
    });
    if (id === idRef.current) open(next.id, true);
  };

  /** The CV being edited, including unsaved keystrokes. */
  const latest = () => ({ cv: cvRef.current, name: libRef.current.find((s) => s.id === idRef.current)?.name ?? "CV" });

  return { library, current, currentId, cv, setCv, status, saveNow, open, create, rename, duplicate, remove, latest };
}
