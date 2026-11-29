import { useState } from "react";
import { templateInfo, templateName } from "../../lib/design";
import { TEMPLATES, type CV, type Template } from "../../lib/types";
import Modal from "../common/Modal";
import { input } from "../common/styles";
import { CVDocument, PAGE } from "./CVDocument";

const THUMB_SCALE = 200 / PAGE.width;

export default function TemplatePicker({ cv, onChange }: { cv: CV; onChange: (t: Template) => void }) {
  const [open, setOpen] = useState(false);
  const current = cv.settings.template;
  return (
    <>
      <button className={`${input} flex items-center justify-between hover:bg-hover`} onClick={() => setOpen(true)}>
        {templateName(current)}
        <span className="text-xs text-muted">Change</span>
      </button>
      {open && (
        <Modal
          wide
          title="Choose a template"
          note="Previews use your current CV. One-column templates are the safest choice for online applications: applicant tracking systems (ATS) read them most reliably."
          onClose={() => setOpen(false)}
        >
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-4 gap-y-5">
            {TEMPLATES.map((t) => (
              <button key={t} className="group/card flex flex-col items-center gap-1 text-[13px]" onClick={() => { onChange(t); setOpen(false); }}>
                <div
                  className={`pointer-events-none mb-1 overflow-hidden rounded-sm border bg-white text-left ${
                    t === current ? "border-line outline-2 outline-offset-2 outline-fg" : "border-line group-hover/card:border-muted"
                  }`}
                  style={{ width: PAGE.width * THUMB_SCALE, height: PAGE.height * THUMB_SCALE }}
                >
                  <div style={{ width: PAGE.width, transform: `scale(${THUMB_SCALE})`, transformOrigin: "top left" }}>
                    <CVDocument cv={cv} template={t} />
                  </div>
                </div>
                <span className={t === current ? "font-semibold" : ""}>
                  {templateName(t)}
                  {t === current && " · current"}
                  {Object.keys(cv.settings.designOverrides[t] ?? {}).length > 0 && " · customized"}
                </span>
                <span className="text-[11.5px] text-muted">{templateInfo(t)}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
