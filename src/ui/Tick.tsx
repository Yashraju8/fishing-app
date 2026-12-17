/** A circle that closes, then a tick that draws itself. */
export function Tick({ label = 'Saved' }: { label?: string }) {
  return (
    <svg className="tick" role="img" aria-label={label} width="48" height="48" viewBox="0 0 48 48">
      <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="3" pathLength={1} />
      <path d="M14 25 l7 7 l13 -15" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
    </svg>
  );
}
