export function LogoMark({ className = 'h-10 w-10' }: { className?: string }) {
  return <img src="/brand/mark.svg" alt="" width="40" height="40" className={className} />;
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return <a href="/" aria-label="MyPDFBuilder" dir="ltr" className="inline-flex shrink-0 items-center gap-3 rounded-lg">
    <LogoMark className={compact ? 'h-8 w-8' : 'h-10 w-10'} />
    <span className={`font-bold tracking-[-0.02em] text-ink dark:text-white ${compact ? 'text-base' : 'text-xl'}`}>MyPDF<span className="text-indigo-600 dark:text-indigo-400">Builder</span></span>
  </a>;
}
