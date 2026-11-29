import { useState } from "react";
import { templateInfo, templateName } from "../../lib/design";
import { TEMPLATES, type CV, type Template } from "../../lib/types";
import Modal from "../common/Modal";
import { CVDocument, PAGE } from "./Preview";

const THUMB_SCALE = 200 / PAGE.width;

export default function TemplatePicker({ cv, onChange }: { cv: CV; onChange: (t: Template) => void }) {
  const [open, setOpen] = useState(false);
  const current = cv.settings.template;
  return (
    <>
      <button className="template-button" onClick={() => setOpen(true)}>
        {templateName(current)}
        <span className="muted">Change</span>
      </button>
      {open && (
        <Modal
          wide
          title="Choose a template"
          note="Previews use your current CV. One-column templates are the safest choice for online applications: applicant tracking systems (ATS) read them most reliably."
          onClose={() => setOpen(false)}
        >
          <div className="template-grid">
            {TEMPLATES.map((t) => (
              <button key={t} className={`template-card ${t === current ? "active" : ""}`} onClick={() => { onChange(t); setOpen(false); }}>
                <div className="thumb-frame" style={{ width: PAGE.width * THUMB_SCALE, height: PAGE.height * THUMB_SCALE }}>
                  <div style={{ width: PAGE.width, transform: `scale(${THUMB_SCALE})`, transformOrigin: "top left" }}>
                    <CVDocument cv={cv} template={t} />
                  </div>
                </div>
                <span className="template-name">
                  {templateName(t)}
                  {t === current && " · current"}
                  {Object.keys(cv.settings.designOverrides[t] ?? {}).length > 0 && " · customized"}
                </span>
                <span className="template-note">{templateInfo(t)}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
