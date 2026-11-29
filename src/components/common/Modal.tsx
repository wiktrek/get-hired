import type { ReactNode } from "react";
import { useEscape } from "../../lib/shortcuts";

export default function Modal({ title, note, wide, onClose, children }: {
  title: string;
  note?: ReactNode;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  useEscape(onClose);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal ${wide ? "wide" : ""}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn" onClick={onClose}>Close</button>
        </div>
        {note && <p className="modal-note">{note}</p>}
        {children}
      </div>
    </div>
  );
}
