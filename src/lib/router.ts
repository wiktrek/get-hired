import { useEffect, useState } from "react";

const currentPath = () => window.location.pathname;

// links from the old hash router: #/cv/<id>
if (window.location.hash.startsWith("#/cv/")) history.replaceState(null, "", `/create/${window.location.hash.slice(5)}`);

export function usePath() {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const onChange = () => setPath(currentPath());
    window.addEventListener("popstate", onChange);
    return () => window.removeEventListener("popstate", onChange);
  }, []);
  return path;
}

export function navigate(path: string, { replace = false } = {}) {
  if (currentPath() === path) return;
  history[replace ? "replaceState" : "pushState"](null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/** matchPath("/create/:id", "/create/42") → { id: "42" }; "*" matches anything. */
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
