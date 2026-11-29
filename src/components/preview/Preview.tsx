import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { CV, SetCv } from "../../lib/types";
import { CVDocument, PAGE, RenameContext } from "./CVDocument";

export default function Preview({ cv, setCv }: { cv: CV; setCv: SetCv }) {
  const rename = useCallback((id: string, title: string) => {
    const t = title.trim();
    setCv((c) => {
      if (!id.startsWith("custom:")) return { ...c, sectionTitles: { ...c.sectionTitles, [id]: t } }; // empty = default heading
      if (!t) return c;
      return { ...c, customSections: c.customSections.map((x) => (`custom:${x.id}` === id ? { ...x, title: t } : x)) };
    });
  }, [setCv]);

  const wrap = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(0);

  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => {
      setScale(Math.min(1, (wrap.current!.clientWidth - 48) / PAGE.width));
      setHeight(page.current!.offsetHeight);
    });
    ro.observe(wrap.current!);
    ro.observe(page.current!);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="flex flex-1 items-start justify-center overflow-auto p-6 print:block print:overflow-visible print:p-0" ref={wrap}>
      <div className="relative shrink-0 print:h-auto! print:w-auto!" style={{ height: height * scale, width: PAGE.width * scale }}>
        <div
          className="absolute top-0 left-0 w-[794px] origin-top-left shadow-[0_10px_40px_#0000002a] print:static print:w-auto print:transform-none! print:shadow-none"
          ref={page}
          style={{ transform: `scale(${scale})` }}
        >
          <RenameContext.Provider value={rename}>
            <CVDocument cv={cv} />
          </RenameContext.Provider>
        </div>
      </div>
    </div>
  );
}
