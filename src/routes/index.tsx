import type { ReactNode } from "react";
import { matchPath, usePath } from "../lib/router";
import EditorPage from "./EditorPage";

// First match wins. Unknown paths open the last-used CV (EditorPage fixes the URL).
const routes: [path: string, render: (params: Record<string, string>) => ReactNode][] = [
  ["/cv/:id", ({ id }) => <EditorPage cvId={id} />],
  ["*", () => <EditorPage />],
];

export function Router() {
  const path = usePath();
  for (const [pattern, render] of routes) {
    const params = matchPath(pattern, path);
    if (params) return render(params);
  }
  return null;
}
