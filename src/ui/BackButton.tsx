/** The chevron Back button at the left of a page header. */
export function BackButton({ onClick }: { onClick(): void }) {
  return (
    <button type="button" className="back" aria-label="Back" onClick={onClick}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
    </button>
  );
}
