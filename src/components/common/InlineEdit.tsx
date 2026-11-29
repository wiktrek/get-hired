import { useRef } from "react";

/** Text input that commits on Enter / blur and cancels on Escape. */
export default function InlineEdit({ value, onCommit, onClose, className }: {
  value: string;
  onCommit: (value: string) => void;
  onClose: () => void;
  className?: string;
}) {
  const cancelled = useRef(false);
  return (
    <input
      className={className}
      autoFocus
      defaultValue={value}
      onFocus={(e) => e.target.select()}
      onBlur={(e) => {
        if (!cancelled.current) onCommit(e.target.value);
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          cancelled.current = true;
        }
        if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
      }}
    />
  );
}
