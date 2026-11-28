import { fireEvent, render, screen } from '@testing-library/react';
import { cond } from '../spot/testing';
import { ChartFrame } from './ChartFrame';
import { HourStrip } from './HourStrip';
import { weatherIcon } from './icons';
import { ScrollSync, useSyncedScroll } from './ScrollSync';
import { makeTimeline } from './timeline';

const T0 = 1_795_726_800;

it('short timelines draw without NaN', () => {
  const c = cond({ hours: cond().hours.slice(0, 5) });
  const { container } = render(
    <ChartFrame tl={makeTimeline(c, 42, T0)} sky={c.sky} height={100} lo={0} hi={0} yTicks={[0]} label="Test" summary="s">
      {y => <path d={`M0,${y(0)} L10,${y(1)}`} />}
    </ChartFrame>,
  );
  expect(container.innerHTML).not.toContain('NaN');
});
it('y labels show formatted ticks', () => {
  const c = cond();
  render(<ChartFrame tl={makeTimeline(c, 42, T0)} sky={c.sky} height={100} lo={12} hi={26} yTicks={[16, 20, 24]} yFmt={v => `${v}°`} label="Temperature" summary="s">{() => null}</ChartFrame>);
  for (const t of ['16°', '20°', '24°']) expect(screen.getByText(t)).toBeInTheDocument();
});
it('a chart is an image with a label and a text summary', () => {
  const c = cond();
  render(<ChartFrame tl={makeTimeline(c, 42, T0)} sky={c.sky} height={100} lo={0} hi={1} label="Tide" summary="High 9 am">{() => null}</ChartFrame>);
  const img = screen.getByRole('img', { name: 'Tide' });
  expect(img).toHaveAccessibleDescription('High 9 am');
});
it('tapping a column selects that hour', () => {
  const c = cond();
  const onSelect = vi.fn();
  const { container } = render(<ChartFrame tl={makeTimeline(c, 42, T0)} sky={c.sky} height={100} lo={0} hi={1} label="x" summary="s" onSelect={onSelect}>{() => null}</ChartFrame>);
  fireEvent.click(container.querySelector('svg')!, { clientX: 4 * 42 + 5 });
  expect(onSelect).toHaveBeenCalledWith(4);
});
it('the selected hour is highlighted', () => {
  const c = cond();
  const { container } = render(<ChartFrame tl={makeTimeline(c, 42, T0)} sky={c.sky} height={100} lo={0} hi={1} label="x" summary="s" selected={2}>{() => null}</ChartFrame>);
  expect(container.querySelector('[data-selected]')?.getAttribute('x')).toBe('84');
});
it('hour strip names the days and hours', () => {
  const c = cond({ hours: Array.from({ length: 20 }, (_, i) => ({ ...cond().hours[0], time: T0 + i * 3600 })) });
  render(<HourStrip tl={makeTimeline(c, 42, T0)} selected={0} />);
  expect(screen.getByText('Today')).toBeInTheDocument();
  expect(screen.getByText('Tomorrow')).toBeInTheDocument();
  expect(screen.getByText('8 am')).toBeInTheDocument();
  expect(screen.getByText('3 am')).toBeInTheDocument();
});
it('weather codes map to icons', () => {
  expect(weatherIcon(0)).toBe('clear');
  expect(weatherIcon(2)).toBe('partly');
  expect(weatherIcon(3)).toBe('cloud');
  expect(weatherIcon(45)).toBe('fog');
  expect(weatherIcon(53)).toBe('drizzle');
  expect(weatherIcon(63)).toBe('rain');
  expect(weatherIcon(81)).toBe('showers');
  expect(weatherIcon(95)).toBe('storm');
});
it('scrolling one chart scrolls the others', () => {
  function Two() {
    const a = useSyncedScroll(), b = useSyncedScroll();
    return <><div data-testid="a" ref={a} /><div data-testid="b" ref={b} /></>;
  }
  render(<ScrollSync><Two /></ScrollSync>);
  const a = screen.getByTestId('a'), b = screen.getByTestId('b');
  a.scrollLeft = 120;
  fireEvent.scroll(a);
  expect(b.scrollLeft).toBe(120);
});
