import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router-dom";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`rounded-xl border border-line bg-surface p-6 ${className}`} {...props} />;
}

export function CardHeader({ title, subtitle, action }: {
  title: string; subtitle?: string; action?: { label: string; to: string } | ReactNode;
}) {
  const link = action && typeof action === "object" && "to" in (action as object) ? (action as { label: string; to: string }) : null;
  return (
    <div>
      <p className="text-base font-semibold leading-[1.6]">
        {title}
        {link && <Link to={link.to} className="ml-5 text-[11px] font-semibold text-brand hover:underline">{link.label}</Link>}
      </p>
      {subtitle && <p className="text-[11px] leading-[1.6] text-muted">{subtitle}</p>}
    </div>
  );
}
