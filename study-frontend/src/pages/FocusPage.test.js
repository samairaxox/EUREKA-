import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FocusPage from './FocusPage';
import { profileApi } from '../api/auth';
import { useProgress } from '../progress/ProgressContext';

jest.mock('../progress/ProgressContext', () => ({ useProgress: jest.fn() }));
jest.mock('../api/auth', () => ({ profileApi: { recordFocusSession: jest.fn() } }));

function renderFocus() {
  const refresh = jest.fn().mockResolvedValue({ streak: { current: 2 } });
  useProgress.mockReturnValue({ progress: null, refresh });
  profileApi.recordFocusSession.mockResolvedValue({});
  return render(<MemoryRouter><FocusPage/></MemoryRouter>);
}

beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); });
afterEach(() => { jest.useRealTimers(); });

test('setup offers exactly three rooms and durations', () => {
  renderFocus();
  expect(screen.getByRole('link', { name: /Back to dashboard/ })).toHaveAttribute('href', '/app');
  expect(screen.getAllByRole('radio')).toHaveLength(6);
  expect(screen.getByRole('radio', { name: /Curiosity Room/ })).toBeChecked();
  fireEvent.click(screen.getByRole('radio', { name: /Rainy Café/ }));
  fireEvent.click(screen.getByRole('radio', { name: /45 minutes/ }));
  fireEvent.click(screen.getByRole('button', { name: /Start session/ }));
  expect(screen.getByRole('timer')).toHaveTextContent('45:00');
  expect(screen.getByText(/Focus session · Rainy Café/)).toBeInTheDocument();
});

test('pause freezes time, resume continues and ending does not record', () => {
  renderFocus();
  fireEvent.click(screen.getByRole('button', { name: /Start session/ }));
  act(() => jest.advanceTimersByTime(5000));
  fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
  expect(screen.getByRole('timer')).toHaveTextContent('24:55');
  act(() => jest.advanceTimersByTime(30000));
  expect(screen.getByRole('timer')).toHaveTextContent('24:55');
  fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
  act(() => jest.advanceTimersByTime(2000));
  expect(screen.getByRole('timer')).toHaveTextContent('24:53');
  fireEvent.click(screen.getByRole('button', { name: 'End session' }));
  fireEvent.click(screen.getByRole('button', { name: 'Keep going' }));
  fireEvent.click(screen.getByRole('button', { name: 'End session' }));
  fireEvent.click(screen.getAllByRole('button', { name: 'End session' })[1]);
  expect(screen.getByRole('heading', { name: 'Session ended early.' })).toBeInTheDocument();
  expect(profileApi.recordFocusSession).not.toHaveBeenCalled();
});

test('natural completion records the selected duration once and offers restart', async () => {
  renderFocus();
  fireEvent.click(screen.getByRole('radio', { name: /60 minutes/ }));
  fireEvent.click(screen.getByRole('radio', { name: /Minimal Mode/ }));
  fireEvent.click(screen.getByRole('button', { name: /Start session/ }));
  await act(async () => { jest.setSystemTime(new Date(Date.now() + 60 * 60000)); jest.advanceTimersByTime(250); });
  expect(screen.getByRole('heading', { name: /Well done/ })).toBeInTheDocument();
  expect(profileApi.recordFocusSession).toHaveBeenCalledTimes(1);
  expect(profileApi.recordFocusSession).toHaveBeenCalledWith(expect.objectContaining({ duration_minutes: 60 }));
  fireEvent.click(screen.getByRole('button', { name: 'Start another session' }));
  expect(screen.getByRole('radio', { name: /Minimal Mode/ })).toBeChecked();
});

test('room artwork falls back to the original illustration on image failure', () => {
  const { container } = renderFocus();
  const image = container.querySelector('.cc-focus-preview-room img');
  expect(image).toBeInTheDocument();
  fireEvent.error(image);
  expect(container.querySelector('.cc-focus-preview-room svg')).toBeInTheDocument();
});

test('exit confirmation lives inside the immersive view and restores focus', () => {
  const { container } = renderFocus();
  fireEvent.click(screen.getByRole('button', { name: /Start session/ }));
  const endButton = screen.getByRole('button', { name: 'End session' });
  fireEvent.click(endButton);
  expect(container.querySelector('.cc-focus-live')).toContainElement(screen.getByRole('alertdialog'));
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(endButton).toHaveFocus();
  expect(profileApi.recordFocusSession).not.toHaveBeenCalled();
});
