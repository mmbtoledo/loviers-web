const tones = {
  neutral: "bg-sunken text-muted",
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  danger: "bg-danger-bg text-danger",
} as const;

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof tones; children: React.ReactNode }) {
  return <span className={`inline-block rounded-full px-[9px] py-1 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>;
}
