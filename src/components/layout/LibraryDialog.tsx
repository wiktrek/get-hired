import { MOD } from "../../lib/shortcuts";
import type { SavedCV } from "../../lib/storage";
import Modal from "../common/Modal";
import { btn, dangerLink, link } from "../common/styles";

const SHORTCUTS = [[`${MOD}S`, "save now"], [`${MOD}O`, "open"], [`${MOD}E`, "export"], [`${MOD}P`, "print"], ["Esc", "close"]];

export default function LibraryDialog(props: {
  library: SavedCV[];
  currentId: string;
  onClose: () => void;
  onOpen: (id: string) => void;
  onNew: () => void;
  onNewExample: () => void;
  onRename: (id: string, name: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <Modal title="Your CVs" note="Stored in this browser only. Changes save automatically." onClose={props.onClose}>
      <div className="mb-3.5 flex gap-1.5">
        <button className={btn} onClick={props.onNew}>New CV</button>
        <button className={btn} onClick={props.onNewExample}>New from example</button>
      </div>
      <ul>
        {props.library.map((s) => (
          <li key={s.id} className="flex items-center gap-1 border-t border-line py-2">
            <button className="group/cv flex min-w-0 flex-1 flex-col text-left" onClick={() => props.onOpen(s.id)}>
              <strong className="group-hover/cv:underline">
                {s.name}
                {s.id === props.currentId && <span className="font-normal text-muted"> (open)</span>}
              </strong>
              <span className="text-xs text-muted">{new Date(s.updatedAt).toLocaleString()}</span>
            </button>
            <button className={link} onClick={() => { const n = prompt("Rename:", s.name); if (n) props.onRename(s.id, n); }}>Rename</button>
            <button className={link} onClick={() => props.onDuplicate(s.id)}>Duplicate</button>
            <button className={dangerLink} onClick={() => confirm(`Delete "${s.name}"? This can't be undone.`) && props.onDelete(s.id)}>Delete</button>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-x-3.5 gap-y-1.5 border-t border-line pt-3 text-xs text-muted">
        {SHORTCUTS.map(([key, label]) => <span key={key}><kbd className="text-fg">{key}</kbd> {label}</span>)}
      </div>
    </Modal>
  );
}
