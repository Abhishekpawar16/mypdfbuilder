export function LogoMark({ className = 'h-10 w-10' }: { className?: string }) {
  return <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <rect width="40" height="40" rx="10" fill="#0f172a" className="dark:fill-slate-800"/><rect x="8" y="8" width="18" height="20" rx="5" fill="#4f46e5"/><rect x="15" y="13" width="18" height="19" rx="5" fill="#7c3aed"/><circle cx="24" cy="22.5" r="3.5" fill="#22d3ee"/>
  </svg>;
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return <a href="/" aria-label="MyPDFBuilder" dir="ltr" className="inline-flex shrink-0 items-center gap-3 rounded-lg">
    <LogoMark className={compact ? 'h-8 w-8' : 'h-10 w-10'} />
    <span className={`font-bold tracking-[-0.02em] text-ink dark:text-white ${compact ? 'text-base' : 'text-xl'}`}>MyPDF<span className="text-indigo-600 dark:text-indigo-400">Builder</span></span>
  </a>;
}
