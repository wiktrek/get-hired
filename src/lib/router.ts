import { useEffect, useState } from "react";

// Hash URLs (#/cv/abc) work on any static host and from a local file.
const currentPath = () => window.location.hash.slice(1) || "/";

export function usePath() {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const onChange = () => setPath(currentPath());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return path;
}

export function navigate(path: string, { replace = false } = {}) {
  if (currentPath() === path) return;
  if (!replace) {
    window.location.hash = path;
    return;
  }
  history.replaceState(null, "", `#${path}`);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

/** matchPath("/cv/:id", "/cv/42") → { id: "42" }; "*" matches anything. */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  if (pattern === "*") return {};
  const a = pattern.split("/").filter(Boolean);
  const b = path.split("/").filter(Boolean);
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(":")) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}
