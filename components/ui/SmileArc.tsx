/**
 * The "smile" arc from the Operation Smile CCS logo: a crescent that tapers at
 * both ends. It is the site's single graphic motif (headings, hero, bib,
 * certificate), always in the logo gold.
 */
export function SmileArc({ className = "arc", width, stretch = false }: { className?: string; width?: number; stretch?: boolean }) {
  return (
    <svg viewBox="0 0 120 22" className={className} width={width} aria-hidden="true" focusable="false" preserveAspectRatio={stretch ? "none" : undefined}>
      <path d="M1 2.5C24 17 50 21.5 66 20.5 87 19.2 106 11 119 1.5 104 9.5 86 14 66 14.6 47 15.2 25 11.6 1 2.5Z" fill="currentColor" />
    </svg>
  );
}

export function SectionTitle({
  as: Tag = "h2",
  children,
  id,
  center = false,
  className = "section-title",
}: {
  as?: "h1" | "h2";
  children: React.ReactNode;
  id?: string;
  center?: boolean;
  className?: string;
}) {
  return (
    <div style={center ? { textAlign: "center" } : undefined}>
      <Tag id={id} className={className}>
        {children}
      </Tag>
      <SmileArc className={`arc${center ? " arc--center" : ""}`} />
    </div>
  );
}
