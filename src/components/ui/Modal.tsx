import { useEffect, useId, useRef, type ReactNode } from "react";

/** Centered dialog like the Figma "Confirmation dialog". Esc closes; Tab stays inside. */
export function Modal({ title, subtitle, onClose, actions, width = 540, children }: {
  title: string; subtitle?: string; onClose: () => void; actions?: ReactNode; width?: number; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const titleId = useId();

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const focusables = () =>
      Array.from(ref.current?.querySelectorAll<HTMLElement>("input, select, textarea, button, [href]") ?? []).filter((el) => !el.hasAttribute("disabled"));
    (focusables()[0] ?? ref.current)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { closeRef.current(); return; }
      if (e.key !== "Tab") return;
      const els = focusables();
      if (!els.length) return;
      const first = els[0], last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); previous?.focus(); };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#27221f66] p-4">
      <div
        ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        style={{ width }} className="flex max-w-full flex-col gap-6 rounded-2xl bg-surface p-7 shadow-[0_16px_64px_#302c2926] outline-none"
      >
        <div>
          <h2 id={titleId} className="text-[22px] font-semibold leading-[1.7]">{title}</h2>
          {subtitle && <p className="text-[13px] leading-[1.7] text-muted">{subtitle}</p>}
        </div>
        {children}
        {actions && <div className="flex justify-end gap-3">{actions}</div>}
      </div>
    </div>
  );
}
