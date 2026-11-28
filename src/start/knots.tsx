import type { ReactElement, ReactNode } from 'react';

// The two knots NSW DPI's Go Fishing guides teach: the uni knot (hooks and
// swivels) and the double uni knot (joining two lines). Diagrams use the map's
// drawing style: 2 px strokes in currentColor, no fill.

export interface Knot { key: string; name: string; usedFor: string; steps: { text: string; Diagram: () => ReactElement }[] }

function Svg({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 200 80" width="100%" role="img" aria-label={label}
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

/** A hook eye on the left, with the hook shank running off to the left edge. */
const Eye = () => (<><line x1="2" y1="40" x2="16" y2="40" /><circle cx="24" cy="40" r="8" /></>);
/** Coils wrapped around the doubled line between x and x + 10·(n−1). */
const Wraps = ({ x, n }: { x: number; n: number }) => (
  <>{Array.from({ length: n }, (_, i) => <ellipse key={i} cx={x + i * 10} cy="40" rx="4" ry="10" />)}</>
);
/** An arrow from (x1, y) to (x2, y). */
const Arrow = ({ x1, x2, y }: { x1: number; x2: number; y: number }) => {
  const d = x2 < x1 ? 7 : -7;
  return <path d={`M${x1} ${y} H${x2} m${d} -5 l${-d} 5 l${d} 5`} />;
};

export const KNOTS: Knot[] = [
  {
    key: 'uni',
    name: 'Uni knot',
    usedFor: 'Tying on hooks, swivels and squid skewers. It works with mono, braid and fluorocarbon.',
    steps: [
      {
        text: 'Pass about 15 cm of line through the hook eye. Lay the tag end back along the main line.',
        Diagram: () => (
          <Svg label="Line passed through the hook eye and laid back along itself">
            <Eye /><path d="M196 46 H32" /><path d="M32 46 C20 46 20 34 32 34 H150" />
          </Svg>
        ),
      },
      {
        text: 'Bend the tag end back towards the hook to make a loop over both lines.',
        Diagram: () => (
          <Svg label="Tag end bent back into a loop over both lines">
            <Eye /><path d="M196 46 H32" /><path d="M32 34 H120 C150 34 150 10 120 10 C96 10 92 30 100 52" />
          </Svg>
        ),
      },
      {
        text: 'Wrap the tag end around both lines and through the loop 5–6 times. Use more wraps with light line.',
        Diagram: () => (
          <Svg label="Tag end wrapped five times around both lines inside the loop">
            <Eye /><path d="M196 46 H32" /><path d="M32 34 H70" /><Wraps x={74} n={5} /><path d="M118 34 H150" />
          </Svg>
        ),
      },
      {
        text: 'Wet the knot. Pull the tag end to close the wraps, then pull the main line to slide the knot down to the eye.',
        Diagram: () => (
          <Svg label="Knot pulled tight and slid down against the hook eye">
            <Eye /><rect x="34" y="31" width="20" height="18" rx="5" /><path d="M54 44 H196" /><path d="M54 36 H66" />
            <Arrow x1={150} x2={70} y={64} />
          </Svg>
        ),
      },
      {
        text: 'Trim the tag end, leaving 2–3 mm.',
        Diagram: () => (
          <Svg label="Finished knot with the tag end trimmed short">
            <Eye /><rect x="34" y="31" width="20" height="18" rx="5" /><path d="M54 44 H196" /><path d="M54 36 H58" />
            <path d="M62 22 L72 32 M72 22 L62 32" />
          </Svg>
        ),
      },
    ],
  },
  {
    key: 'double-uni',
    name: 'Double uni knot',
    usedFor: 'Joining the leader straight to the main line, without a swivel.',
    steps: [
      {
        text: 'Overlap the two line ends by about 20 cm, pointing in opposite directions.',
        Diagram: () => (
          <Svg label="Two lines overlapping, pointing opposite ways">
            <path d="M4 34 H140" /><path d="M196 46 H60" />
          </Svg>
        ),
      },
      {
        text: 'With one tag end, tie a uni knot around the other line using 5–6 wraps. Snug it, but don’t pull it tight yet.',
        Diagram: () => (
          <Svg label="First uni knot wrapped around the other line">
            <path d="M4 34 H104" /><path d="M196 46 H60" /><Wraps x={108} n={4} />
          </Svg>
        ),
      },
      {
        text: 'Tie a second uni knot the same way with the other tag end.',
        Diagram: () => (
          <Svg label="Second uni knot tied with the other tag end">
            <path d="M4 34 H104" /><path d="M196 46 H56" /><Wraps x={108} n={4} /><Wraps x={60} n={4} />
          </Svg>
        ),
      },
      {
        text: 'Wet both knots. Pull the two main lines apart so the knots slide together, then trim both tags.',
        Diagram: () => (
          <Svg label="Both knots slid together in the middle and tags trimmed">
            <path d="M4 40 H80" /><rect x="80" y="31" width="20" height="18" rx="5" /><rect x="100" y="31" width="20" height="18" rx="5" /><path d="M120 40 H196" />
            <Arrow x1={70} x2={20} y={64} /><Arrow x1={130} x2={180} y={64} />
          </Svg>
        ),
      },
    ],
  },
];
