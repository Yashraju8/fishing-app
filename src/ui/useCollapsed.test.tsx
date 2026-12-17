import { act, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { fireIO, installIO, removeIO } from '../test/io';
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
