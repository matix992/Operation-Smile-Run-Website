/**
 * 24px line icons, 2px stroke, currentColor (design-system/components/ops-run.jsx).
 * The first block is the design-system set. Icons it lacks come from Lucide
 * (ISC licence), path data only, so the style stays one family.
 */
const PATHS = {
  // design-system set
  search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "M21 21l-4.3-4.3"],
  chevron: ["M6 9l6 6 6-6"],
  arrow: ["M7 17L17 7", "M8 7h9v9"],
  flag: ["M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z", "M4 22v-7"],
  start: ["M5 12h14", "M13 6l6 6-6 6"],
  download: ["M12 3v12", "M7 10l5 5 5-5", "M5 21h14"],
  share: ["M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7", "M16 6l-4-4-4 4", "M12 2v13"],
  close: ["M18 6L6 18", "M6 6l12 12"],
  menu: ["M4 7h16", "M4 12h16", "M4 17h16"],
  // Lucide: arrow-left, map-pin, clock, link, message-circle (WhatsApp), chevron-left/right
  back: ["M19 12H5", "M12 19l-7-7 7-7"],
  pin: ["M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0", "M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
  clock: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 6v6l4 2"],
  link: ["M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71", "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"],
  message: ["M7.9 20A9 9 0 1 0 4 16.1L2 22z"],
  prev: ["M15 18l-6-6 6-6"],
  next: ["M9 18l6-6-6-6"],
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={className ? `ops-icon ${className}` : "ops-icon"}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
