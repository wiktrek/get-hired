import { useRef, useState } from "react";
import { navigate } from "../../lib/router";
import { MOD } from "../../lib/shortcuts";
import type { SaveStatus } from "../../lib/useLibrary";
import InlineEdit from "../common/InlineEdit";
import { btn, btnPrimary } from "../common/styles";
import ViewMenu from "./ViewMenu";

const STATUS_TEXT: Record<SaveStatus, string> = { saved: "Saved", saving: "Saving…", error: "Not saved – storage full" };

export default function TopBar(props: {
  name: string;
  status: SaveStatus;
  onRename: (name: string) => void;
  tab: "edit" | "preview";
  onTab: (tab: "edit" | "preview") => void;
  onNew: () => void;
  onOpen: () => void;
  onImport: (file: File) => void;
  onExport: () => void;
  onPdf: () => void;
  pdfBusy: boolean;
}) {
  const [editingName, setEditingName] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <header className="flex flex-wrap items-center gap-4 border-b border-line px-4 py-2.5 print:hidden">
      <div className="flex items-baseline gap-2.5">
        <a href="/" className="font-bold tracking-tight" onClick={(e) => { e.preventDefault(); navigate("/"); }}>Get Hired<span className="text-muted">.</span></a>
        {editingName ? (
          <InlineEdit
            className="w-56 rounded border border-muted bg-input px-1 text-[13px] outline-none"
            value={props.name}
            onCommit={props.onRename}
            onClose={() => setEditingName(false)}
          />
        ) : (
          <button className="-my-0.5 cursor-text rounded px-1 py-0.5 text-[13px] hover:bg-hover" title="Click to rename" onClick={() => setEditingName(true)}>
            {props.name}
          </button>
        )}
        <span className={`text-[13px] ${props.status === "error" ? "text-danger" : "text-muted"}`} title={`Saves automatically · ${MOD}S to save now`}>
          {STATUS_TEXT[props.status]}
        </span>
      </div>

      <ViewMenu />

      <div className="flex gap-1 md:hidden">
        {(["edit", "preview"] as const).map((t) => (
          <button key={t} className={`px-2 py-1 ${props.tab === t ? "underline underline-offset-4" : "text-muted"}`} onClick={() => props.onTab(t)}>
            {t === "edit" ? "Edit" : "Preview"}
          </button>
        ))}
      </div>

      <div className="flex w-full flex-wrap gap-1.5 md:ml-auto md:w-auto">
        <button className={btn} onClick={props.onNew}>New</button>
        <button className={btn} onClick={props.onOpen} title={`${MOD}O`}>Open</button>
        <button className={btn} onClick={() => fileRef.current?.click()}>Import</button>
        <button className={btn} onClick={props.onExport} title={`${MOD}E`}>Export</button>
        <button className={btnPrimary} onClick={props.onPdf} disabled={props.pdfBusy}>{props.pdfBusy ? "Preparing PDF…" : "Download PDF"}</button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={(e) => {
            if (e.target.files?.[0]) props.onImport(e.target.files[0]);
            e.target.value = "";
          }}
        />
      </div>
    </header>
  );
}
