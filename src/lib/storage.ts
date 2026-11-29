import { normalizeCV, sampleCV, uid, type CV } from "./types";

export interface SavedCV {
  id: string;
  name: string;
  updatedAt: number;
  cv: CV;
}

export function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/** Returns false when storage is full (usually because of a large photo). */
export function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const DRAFT_KEY = "cv-creator:v1"; // single-CV format from the first version
const LIBRARY_KEY = "cv-creator:library";
const CURRENT_KEY = "cv-creator:current";

export const loadDraft = () => {
  const draft = read<Partial<CV> | null>(DRAFT_KEY, null);
  return draft ? normalizeCV(draft) : sampleCV();
};

export const loadLibrary = () => read<SavedCV[]>(LIBRARY_KEY, []).map((s) => ({ ...s, cv: normalizeCV(s.cv) }));
export const saveLibrary = (lib: SavedCV[]) => write(LIBRARY_KEY, lib);

export const loadCurrentId = () => read<string | null>(CURRENT_KEY, null);
export const saveCurrentId = (id: string) => write(CURRENT_KEY, id);

export const newSaved = (name: string, cv: CV): SavedCV => ({ id: uid(), name, updatedAt: Date.now(), cv });
