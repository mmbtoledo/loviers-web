import { useId, type ComponentProps } from "react";

interface Common { label: string; hint?: string; error?: string; required?: boolean }

const control =
  "w-full border-b border-line bg-transparent py-0.5 text-sm leading-[1.8] text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-brand disabled:opacity-60 aria-[invalid=true]:border-danger";

function Frame({ id, label, hint, error, required, className, children }:
  Common & { id: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={`block text-[11px] font-medium leading-[1.8] ${error ? "text-danger" : "text-muted"}`}>
        {label}{required && " *"}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="text-[10px] leading-[1.8] text-danger">{error}</p>
      ) : hint ? (
        <p id={`${id}-msg`} className="text-[10px] leading-[1.8] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextField({ label, hint, error, required, className, id, ...input }: Common & ComponentProps<"input">) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Frame id={fid} {...{ label, hint, error, required, className }}>
      <input id={fid} aria-invalid={!!error} aria-describedby={error || hint ? `${fid}-msg` : undefined} className={control} {...input} />
    </Frame>
  );
}

export function SelectField({ label, hint, error, required, className, id, children, ...select }: Common & ComponentProps<"select">) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Frame id={fid} {...{ label, hint, error, required, className }}>
      <select id={fid} aria-invalid={!!error} className={control} {...select}>{children}</select>
    </Frame>
  );
}

export function TextAreaField({ label, hint, error, required, className, id, ...area }: Common & ComponentProps<"textarea">) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Frame id={fid} {...{ label, hint, error, required, className }}>
      <textarea id={fid} rows={2} aria-invalid={!!error} className={`${control} resize-none`} {...area} />
    </Frame>
  );
}
