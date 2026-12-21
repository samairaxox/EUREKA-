import { act, fireEvent, render, screen } from '@testing-library/react';
import LoadingState from './LoadingState';

beforeEach(() => jest.useFakeTimers());
afterEach(() => { jest.runOnlyPendingTimers(); jest.useRealTimers(); });

test('shows honest slow-wait guidance and retries only on request', () => {
  const retry = jest.fn();
  const { rerender, unmount } = render(<LoadingState kind="resource" title="Writing your quiz…" onRetry={retry}/>);
  expect(screen.getByRole('status')).toHaveTextContent('Writing your quiz');
  expect(screen.queryByText(/taking longer/)).not.toBeInTheDocument();
  act(() => jest.advanceTimersByTime(8000));
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledTimes(1);
  rerender(<LoadingState kind="resource" title="Reading your PDF…"/>);
  expect(screen.queryByText(/taking longer/)).not.toBeInTheDocument();
  act(() => jest.advanceTimersByTime(8000));
  expect(screen.getByText(/keep this page open/)).toBeInTheDocument();
  unmount();
  expect(jest.getTimerCount()).toBe(0);
});
