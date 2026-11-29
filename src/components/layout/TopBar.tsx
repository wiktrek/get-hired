import { useRef, useState } from "react";
import { MOD } from "../../lib/shortcuts";
import type { SaveStatus } from "../../lib/useLibrary";
import InlineEdit from "../common/InlineEdit";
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
}) {
  const [editingName, setEditingName] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <header className="topbar">
      <div className="brand">
        <span className="logo-text">Get Hired<span className="logo-dot">.</span></span>
        {editingName ? (
          <InlineEdit className="name-input" value={props.name} onCommit={props.onRename} onClose={() => setEditingName(false)} />
        ) : (
          <button className="name-button" title="Click to rename" onClick={() => setEditingName(true)}>{props.name}</button>
        )}
        <span className={`save-status ${props.status}`} title={`Saves automatically · ${MOD}S to save now`}>{STATUS_TEXT[props.status]}</span>
      </div>

      <ViewMenu />

      <div className="tabs">
        {(["edit", "preview"] as const).map((t) => (
          <button key={t} className={props.tab === t ? "active" : ""} onClick={() => props.onTab(t)}>
            {t === "edit" ? "Edit" : "Preview"}
          </button>
        ))}
      </div>

      <div className="actions">
        <button onClick={props.onNew}>New</button>
        <button onClick={props.onOpen} title={`${MOD}O`}>Open</button>
        <button onClick={() => fileRef.current?.click()}>Import</button>
        <button onClick={props.onExport} title={`${MOD}E`}>Export</button>
        <button className="primary" onClick={props.onPdf} title={`${MOD}P`}>Download PDF</button>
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
