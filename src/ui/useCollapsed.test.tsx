import { act, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { fireIO, fireIOHidden, installIO, removeIO } from '../test/io';
import { useCollapsed } from './useCollapsed';

function Title() {
  const ref = useRef<HTMLHeadingElement>(null);
  const collapsed = useCollapsed(ref);
  return <><h2 ref={ref}>Guides</h2><p>{collapsed ? 'small' : 'big'}</p></>;
}
afterEach(removeIO);

it('turns true once the title scrolls out, and back', () => {
  installIO();
  render(<Title />);
  expect(screen.getByText('big')).toBeInTheDocument();
  act(() => fireIO(false));
  expect(screen.getByText('small')).toBeInTheDocument();
  act(() => fireIO(true));
  expect(screen.getByText('big')).toBeInTheDocument();
});
it('stays big where IntersectionObserver is missing', () => {
  removeIO();
  render(<Title />);
  expect(screen.getByText('big')).toBeInTheDocument();
});

// The Guides page swaps its title out for Getting started, then back (bug: the bar stayed stuck on top).
function Swap({ show }: { show: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const collapsed = useCollapsed(ref);
  return <>{show ? <h2 key="guides" ref={ref}>Guides</h2> : <h2 key="start">Getting started</h2>}<p>{collapsed ? 'small' : 'big'}</p></>;
}
it('watches the new title after the page swaps it out and back', () => {
  installIO();
  const { rerender } = render(<Swap show />);
  rerender(<Swap show={false} />);
  act(() => fireIO(true));
  rerender(<Swap show />);
  act(() => fireIO(true));
  expect(screen.getByText('big')).toBeInTheDocument();
  act(() => fireIO(false));
  expect(screen.getByText('small')).toBeInTheDocument();
});
it('leaves the title as it was while its page is hidden', () => {
  installIO();
  render(<Title />);
  act(() => fireIOHidden());
  expect(screen.getByText('big')).toBeInTheDocument();
  act(() => fireIO(false));
  act(() => fireIOHidden());
  expect(screen.getByText('small')).toBeInTheDocument();
});
