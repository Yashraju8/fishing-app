import { useLayoutEffect, useRef, useState } from 'react';

export interface SlidingTabsProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange(v: T): void;
  /** Tabs switch a panel; a radiogroup picks a view. */
  role?: 'tablist' | 'radiogroup';
}

/** A segmented switch whose highlight slides to the chosen option. */
export function SlidingTabs<T extends string>({ label, options, value, onChange, role = 'tablist' }: SlidingTabsProps<T>) {
  const wrap = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ left: 0, width: 0 });
  useLayoutEffect(() => {
    const place = () => {
      const on = wrap.current?.querySelector<HTMLButtonElement>('[data-on="true"]');
      if (on) setBox({ left: on.offsetLeft, width: on.offsetWidth });
    };
    place();
    // Also when the switch itself changes size, e.g. its tab page was hidden (0 wide) when it was drawn.
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    if (ro && wrap.current) ro.observe(wrap.current);
    window.addEventListener('resize', place);
    return () => { ro?.disconnect(); window.removeEventListener('resize', place); };
  }, [value, options]);
  const item = role === 'tablist' ? 'tab' : 'radio';
  return (
    <div className="sliding-tabs" role={role} aria-label={label} ref={wrap}>
      <span className="slide-indicator" aria-hidden="true" style={{ left: box.left, width: box.width }} />
      {options.map(o => (
        <button
          key={o.value} type="button" role={item} data-on={o.value === value}
          {...(item === 'tab' ? { 'aria-selected': o.value === value } : { 'aria-checked': o.value === value })}
          className={o.value === value ? 'on' : undefined}
          onClick={() => onChange(o.value)}
        >{o.label}</button>
      ))}
    </div>
  );
}
