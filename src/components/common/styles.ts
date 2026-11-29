/** Shared Tailwind class strings for the app UI (the CV itself is styled in cv.css). */
const button = "rounded border border-line hover:bg-hover disabled:opacity-50 disabled:hover:bg-transparent";
export const btn = `${button} px-3 py-1.5 text-[13px]`;
export const btnSmall = `${button} px-2.5 py-[5px] text-[13px]`;
export const btnPrimary = "rounded border border-fg bg-fg px-3 py-1.5 text-[13px] text-bg hover:opacity-85";
export const link = "px-1.5 py-0.5 text-[13px] text-muted hover:text-fg";
export const dangerLink = "px-1.5 py-0.5 text-[13px] text-muted hover:text-danger";
export const linkInline = "text-xs text-muted underline hover:text-fg";
export const addLink = "self-start text-[13px] text-muted hover:text-fg hover:underline";
export const input = "w-full rounded border border-line bg-input px-2.5 py-[7px] text-fg outline-none focus:border-muted";
export const label = "text-xs text-muted";
const icon = "rounded px-1.5 py-0.5 text-[13px] text-muted hover:bg-hover disabled:opacity-30 disabled:hover:bg-transparent";
export const iconBtn = `${icon} hover:text-fg`;
export const iconBtnDanger = `${icon} hover:text-danger`;
export const segmented = "flex overflow-hidden rounded border border-line";
export const segment = (on: boolean, size = "px-2 py-0.5 text-xs") => `${size} ${on ? "bg-hover text-fg" : "text-muted"}`;
export const grid = "grid grid-cols-1 gap-x-3 gap-y-2.5 md:grid-cols-2";
