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

  const [pdfBusy, setPdfBusy] = useState(false);
  const downloadPdf = async () => {
    lib.saveNow();
    setPdfBusy(true);
    try {
      const { cv } = lib.latest();
      const { downloadPdf } = await import("../components/preview/exportPdf");
      await downloadPdf(cv, cv.personal.name ? `${cv.personal.name} - CV` : lib.latest().name);
    } catch (e) {
      console.error(e);
      alert("Couldn't create the PDF. You can still use your browser's Print → Save as PDF.");
    } finally {
      setPdfBusy(false);
    }
  };

  const create = (name: string, data: CV) => {
    lib.create(name, data);
    setShowLibrary(false);
  };

  useShortcuts({ s: lib.saveNow, o: () => setShowLibrary((v) => !v), e: exportJson });

  return (
    <div className="flex h-full flex-col print:h-auto">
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
        onPdf={downloadPdf}
        pdfBusy={pdfBusy}
      />
      {lib.status === "error" && (
        <div className="border-b border-line px-4 py-2 text-[13px] text-amber-700 print:hidden">Browser storage is full. Remove the photo or delete old CVs, and use Export to keep a backup.</div>
      )}
      <main
        className={`grid min-h-0 flex-1 grid-cols-1 print:block ${
          ui.preview ? "md:grid-cols-[minmax(360px,480px)_1fr]" : "md:grid-cols-[minmax(0,720px)] md:justify-center"
        }`}
      >
        <section className={`overflow-y-auto print:hidden md:border-r md:border-line ${ui.preview ? "" : "md:border-l"} ${tab === "preview" ? "max-md:hidden" : ""}`}>
          <Editor cv={lib.cv} setCv={lib.setCv} />
        </section>
        <section
          className={`flex overflow-hidden bg-canvas print:block! print:overflow-visible print:bg-white ${tab === "edit" ? "max-md:hidden" : ""} ${ui.preview ? "" : "md:hidden"}`}
        >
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
