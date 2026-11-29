import type { ReactNode } from "react";
import { useUi } from "../../lib/ui";
import { input, label as labelCls } from "./styles";

function Labelled({ label, wide, children }: { label: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${wide ? "col-span-full" : ""}`}>
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );
}

export function Field({ label, value, onChange, type = "text", placeholder, wide }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; wide?: boolean;
}) {
  return (
    <Labelled label={label} wide={wide}>
      <input className={input} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </Labelled>
  );
}

export function Area({ label, value, onChange, placeholder, rows = 4 }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number;
}) {
  return (
    <Labelled label={label} wide>
      <textarea className={`${input} resize-y leading-snug`} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </Labelled>
  );
}

export function Select<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void;
}) {
  return (
    <Labelled label={label}>
      <select className={input} value={value} onChange={(e) => onChange(options.find(([v]) => String(v) === e.target.value)![0])}>
        {!options.some(([v]) => v === value) && <option value={value}>{String(value) || "Choose…"}</option>}
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </Labelled>
  );
}

export function Slider({ label, value, min, max, step = 1, unit = "", onChange }: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void;
}) {
  return (
    <Labelled label={`${label}: ${value}${unit}`}>
      <input className="h-[34px]" type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
    </Labelled>
  );
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Labelled label={label}>
      <input className={`${input} h-[34px] cursor-pointer p-0.5`} type="color" value={value} onChange={(e) => onChange(e.target.value)} />
    </Labelled>
  );
}

export function Check({ label, checked, onChange, className = "" }: {
  label: ReactNode; checked: boolean; onChange: (v: boolean) => void; className?: string;
}) {
  return (
    <label className={`flex cursor-pointer items-center gap-2 text-[13px] ${className}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

/** Help text, hidden when "Show tips" is off. */
export function Hint({ children }: { children: ReactNode }) {
  return useUi().ui.tips ? <p className="-mt-1 text-xs text-muted [&_code]:rounded-sm [&_code]:bg-hover [&_code]:px-1 [&_code]:text-[11.5px]">{children}</p> : null;
}

export const options = <T extends string>(map: Record<T, string>) => Object.entries(map) as [T, string][];
