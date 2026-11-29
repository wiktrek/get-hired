import { MOD } from "../../lib/shortcuts";
import type { SavedCV } from "../../lib/storage";
import Modal from "../common/Modal";

const SHORTCUTS = [[`${MOD}S`, "save now"], [`${MOD}O`, "open"], [`${MOD}E`, "export"], [`${MOD}P`, "PDF"], ["Esc", "close"]];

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
      <div className="lib-actions">
        <button className="btn" onClick={props.onNew}>New CV</button>
        <button className="btn" onClick={props.onNewExample}>New from example</button>
      </div>
      <ul className="lib-list">
        {props.library.map((s) => (
          <li key={s.id} className={s.id === props.currentId ? "current" : ""}>
            <button className="lib-open" onClick={() => props.onOpen(s.id)}>
              <strong>{s.name}</strong>
              <span>{new Date(s.updatedAt).toLocaleString()}</span>
            </button>
            <button className="link" onClick={() => { const n = prompt("Rename:", s.name); if (n) props.onRename(s.id, n); }}>Rename</button>
            <button className="link" onClick={() => props.onDuplicate(s.id)}>Duplicate</button>
            <button className="link danger" onClick={() => confirm(`Delete "${s.name}"? This can't be undone.`) && props.onDelete(s.id)}>Delete</button>
          </li>
        ))}
      </ul>
      <div className="shortcuts">
        {SHORTCUTS.map(([key, label]) => <span key={key}><kbd>{key}</kbd> {label}</span>)}
      </div>
    </Modal>
  );
}
