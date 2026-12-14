const tones = {
  neutral: "bg-sunken text-muted",
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  danger: "bg-danger-bg text-danger",
} as const;

/** The "Operational notice" box from the Figma. */
export function Notice({ tone = "neutral", title, children }: {
  tone?: keyof typeof tones; title: string; children?: React.ReactNode;
}) {
  return (
    <div role={tone === "danger" ? "alert" : "note"} className={`rounded-lg p-3.5 text-xs leading-[1.6] ${tones[tone]}`}>
      <p className="font-semibold">{title}</p>
      {children && <p>{children}</p>}
    </div>
  );
}
