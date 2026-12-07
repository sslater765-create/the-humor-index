// The "it worked" state for copy and share buttons: a check mark pops in
// where the label was, so the button itself is the confirmation.
export default function CopiedCheck({ label = 'Copied' }: { label?: string }) {
  return (
    <span key="copied" className="animate-pop-in inline-flex items-center gap-1.5 text-brand-gold">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
      </svg>
      {label}
    </span>
  );
}
