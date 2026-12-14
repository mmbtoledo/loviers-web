export function Logo({ tone = "brand" }: { tone?: "brand" | "light" }) {
  const word = tone === "light" ? "text-surface" : "text-brand";
  const sub = tone === "light" ? "text-surface" : "text-muted";
  return (
    <div className="leading-[1.1]">
      <p className={`font-serif text-[26px] font-semibold ${word}`}>Lovier’s</p>
      <p className={`text-[9px] font-medium tracking-wide ${sub}`}>MEATSHOP</p>
    </div>
  );
}
