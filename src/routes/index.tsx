import type { ReactNode } from "react";
import { matchPath, usePath } from "../lib/router";
import EditorPage from "./EditorPage";
import HomePage from "./HomePage";

// First match wins. /create opens the last-used CV (EditorPage adds its id to the URL).
const routes: [path: string, render: (params: Record<string, string>) => ReactNode][] = [
  ["/create/:id", ({ id }) => <EditorPage cvId={id} />],
  ["/create", () => <EditorPage />],
  ["*", () => <HomePage />],
];

export function Router() {
  const path = usePath();
  for (const [pattern, render] of routes) {
    const params = matchPath(pattern, path);
    if (params) return render(params);
  }
  return null;
}
