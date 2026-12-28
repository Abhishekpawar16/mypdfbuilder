/** Wireframe globe used in the landing hero. Decorative only. */
export function GlobeArt({ className }: { className?: string }) {
  return <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="50" cy="50" r="46" />
    <ellipse cx="50" cy="50" rx="30" ry="46" />
    <ellipse cx="50" cy="50" rx="13" ry="46" />
    <path d="M4 50h92M10 28h80M10 72h80M50 4v92" />
  </svg>;
}
