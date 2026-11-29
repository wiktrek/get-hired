import type { ReactNode } from "react";
import { useEscape } from "../../lib/shortcuts";
import { btn } from "./styles";

export default function Modal({ title, note, wide, onClose, children }: {
  title: string;
  note?: ReactNode;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  useEscape(onClose);
  return (
    <div className="fixed inset-0 z-10 grid place-items-center bg-black/40 p-4" onClick={onClose}>
      <div
        className={`overflow-auto rounded-md border border-line bg-bg p-5 ${wide ? "max-h-[88vh] w-[min(980px,100%)]" : "max-h-[80vh] w-[min(560px,100%)]"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">{title}</h3>
          <button className={btn} onClick={onClose}>Close</button>
        </div>
        {note && <p className="mt-1 mb-3.5 text-[13px] text-muted">{note}</p>}
        {children}
      </div>
    </div>
  );
}
