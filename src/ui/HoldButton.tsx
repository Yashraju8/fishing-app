import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

/** A button that acts only after being held for `ms`; letting go early drains it back. */
export function HoldButton({ ms = 1000, onConfirm, children, className }: { ms?: number; onConfirm(): void; children: ReactNode; className?: string }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hint = useId();
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  const start = () => {
    if (timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => { timer.current = null; setHolding(false); onConfirm(); }, ms);
  };
  useEffect(() => stop, []);
  const isKey = (k: string) => k === 'Enter' || k === ' ';
  return (
    <>
      <button
        type="button" className={`hold ${holding ? 'holding ' : ''}${className ?? ''}`.trim()} aria-describedby={hint}
        style={{ ['--hold-ms' as string]: `${ms}ms` }}
        onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
        onKeyDown={e => { if (isKey(e.key) && !e.repeat) { e.preventDefault(); start(); } }}
        onKeyUp={e => { if (isKey(e.key)) stop(); }}
        onClick={e => e.preventDefault()}
      >
        <span className="hold-fill" aria-hidden="true" />
        <span className="hold-label">{children}</span>
      </button>
      <span id={hint} className="visually-hidden">Hold to confirm</span>
    </>
  );
}
