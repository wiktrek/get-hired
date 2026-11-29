import { useState } from "react";
import Editor from "../components/editor/Editor";
import LibraryDialog from "../components/layout/LibraryDialog";
import TopBar from "../components/layout/TopBar";
import Preview from "../components/preview/Preview";
import { downloadJson, nameFromFile, readJsonFile } from "../lib/files";
import { useShortcuts } from "../lib/shortcuts";
import { emptyCV, normalizeCV, sampleCV, type CV } from "../lib/types";
import { useUi } from "../lib/ui";
import { useLibrary } from "../lib/useLibrary";

/** #/cv/:id */
export default function EditorPage({ cvId }: { cvId?: string }) {
  const lib = useLibrary(cvId);
  const { ui } = useUi();
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [showLibrary, setShowLibrary] = useState(false);

  const exportJson = () => {
    const { cv, name } = lib.latest();
    downloadJson(name, cv);
  };

  const importJson = async (file: File) => {
    try {
      lib.create(nameFromFile(file), normalizeCV((await readJsonFile(file)) as Partial<CV>));
    } catch {
      alert("That file isn't a valid CV export.");
    }
  };

  const printPdf = () => {
    lib.saveNow();
    const { name } = lib.latest().cv.personal;
    const prev = document.title;
    document.title = name ? `${name} - CV` : "CV";
    window.print();
    document.title = prev;
  };

  const create = (name: string, data: CV) => {
    lib.create(name, data);
    setShowLibrary(false);
  };

  useShortcuts({ s: lib.saveNow, o: () => setShowLibrary((v) => !v), p: printPdf, e: exportJson });

  return (
    <div className={`app mode-${ui.mode} ${ui.tips ? "" : "no-tips"}`}>
      <TopBar
        name={lib.current?.name ?? ""}
        status={lib.status}
        onRename={(name) => lib.rename(lib.currentId, name)}
        tab={tab}
        onTab={setTab}
        onNew={() => create("Untitled CV", emptyCV())}
        onOpen={() => setShowLibrary(true)}
        onImport={importJson}
        onExport={exportJson}
        onPdf={printPdf}
      />
      {lib.status === "error" && (
        <div className="banner">Browser storage is full. Remove the photo or delete old CVs, and use Export to keep a backup.</div>
      )}
      <main className={`workspace show-${tab} ${ui.preview ? "" : "no-preview"}`}>
        <section className="editor-pane">
          <Editor cv={lib.cv} setCv={lib.setCv} />
        </section>
        <section className="preview-pane">
          <Preview cv={lib.cv} setCv={lib.setCv} />
        </section>
      </main>

      {showLibrary && (
        <LibraryDialog
          library={lib.library}
          currentId={lib.currentId}
          onClose={() => setShowLibrary(false)}
          onOpen={(id) => { lib.open(id); setShowLibrary(false); }}
          onNew={() => create("Untitled CV", emptyCV())}
          onNewExample={() => create("Example CV", sampleCV())}
          onRename={lib.rename}
          onDuplicate={lib.duplicate}
          onDelete={lib.remove}
        />
      )}
    </div>
  );
}
