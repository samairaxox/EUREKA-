import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Podcast from './Podcast';
import { api } from './api/client';

let mockUserId = 42;
jest.mock('./auth/AuthContext', () => ({ useAuth: () => ({ user: { id: mockUserId } }) }));
jest.mock('./api/client', () => ({ api: { post: jest.fn(), get: jest.fn() },
  errorMessage: (err, fallback) => err?.response?.data?.detail || fallback }));
jest.mock('./streak', () => ({ markTodayAsStudied: jest.fn() }));
const episode = id => ({ title: 'Episode ' + id, audio_id: id, duration_seconds: 24, saved_at: '2026-12-18T12:00:00Z',
  dialogue: [{ speaker: 'HOST_A', text: 'First line', chapter: 'Start', start_seconds: 0, end_seconds: 12 },
    { speaker: 'HOST_B', text: 'Second line', chapter: 'Start', start_seconds: 12, end_seconds: 24 }] });
beforeEach(() => {
  localStorage.clear(); jest.clearAllMocks(); mockUserId = 42;
  URL.createObjectURL = jest.fn(() => 'blob:audio'); URL.revokeObjectURL = jest.fn();
});

test('generates, plays, seeks, highlights and saves a real-response-shaped episode', async () => {
  api.post.mockResolvedValue({ data: episode('a') }); api.get.mockResolvedValue({ data: new Blob(['audio']) });
  const { container, unmount } = render(<Podcast/>);
  fireEvent.change(screen.getByLabelText('Your study material'), { target: { value: 'Cell biology notes. '.repeat(5) } });
  fireEvent.click(screen.getByRole('button', { name: /Generate Podcast/ }));
  await screen.findByRole('heading', { name: 'Episode a' });
  const audio = container.querySelector('audio');
  Object.defineProperty(audio, 'duration', { configurable: true, value: 24 });
  audio.play = jest.fn().mockResolvedValue(undefined); audio.pause = jest.fn();
  fireEvent.loadedMetadata(audio);
  fireEvent.click(screen.getByRole('button', { name: /Play/ }));
  expect(audio.play).toHaveBeenCalled();
  fireEvent.play(audio);
  expect(screen.getByRole('button', { name: /Pause/ })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Playback position'), { target: { value: '15' } });
  expect(audio.currentTime).toBe(15);
  fireEvent.timeUpdate(audio);
  expect(screen.getByText('Second line').closest('article')).toHaveAttribute('aria-current', 'true');
  fireEvent.ended(audio);
  expect(screen.getByRole('button', { name: /Play/ })).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('eureka:podcast-library:v1:42'))[0].audio_id).toBe('a');
  unmount(); expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:audio');
});

test('switching episodes ignores stale downloads and keeps accounts separate', async () => {
  localStorage.setItem('eureka:podcast-library:v1:42', JSON.stringify([episode('a'), episode('b')]));
  localStorage.setItem('eureka:podcast-library:v1:99', JSON.stringify([episode('private')]));
  let resolveFirst;
  api.get.mockReturnValueOnce(new Promise(resolve => { resolveFirst = resolve; })).mockResolvedValueOnce({ data: new Blob(['b']) });
  const { rerender } = render(<Podcast/>);
  expect(screen.queryByText('Episode private')).not.toBeInTheDocument();
  fireEvent.click(screen.getAllByRole('button', { name: 'Open' })[0]);
  fireEvent.click(screen.getAllByRole('button', { name: 'Open' })[1]);
  await screen.findByRole('heading', { name: 'Episode b' });
  await act(async () => resolveFirst({ data: new Blob(['a']) }));
  expect(screen.getByRole('heading', { name: 'Episode b' })).toBeInTheDocument();
  expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
  mockUserId = 99; rerender(<Podcast/>);
  expect(screen.queryByText('Episode a')).not.toBeInTheDocument();
  expect(screen.getByText('Episode private')).toBeInTheDocument();
});

test('expired audio leaves a usable transcript and speech fallback', async () => {
  localStorage.setItem('eureka:podcast-library:v1:42', JSON.stringify([episode('a')]));
  api.get.mockRejectedValue({ response: { status: 404 } });
  const speak = jest.fn(), cancel = jest.fn(), pause = jest.fn(), resume = jest.fn();
  window.speechSynthesis = { speak, cancel, pause, resume };
  window.SpeechSynthesisUtterance = function (text) { this.text = text; };
  const { unmount } = render(<Podcast/>);
  fireEvent.click(screen.getByRole('button', { name: 'Open' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('expired');
  fireEvent.click(screen.getByRole('button', { name: /Play/ }));
  const first = speak.mock.calls[0][0]; act(() => first.onstart());
  fireEvent.click(screen.getByRole('button', { name: /Pause/ }));
  expect(pause).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: /Play/ }));
  expect(resume).toHaveBeenCalled();
  act(() => first.onend());
  expect(speak.mock.calls[1][0].text).toBe('Second line');
  unmount(); expect(cancel).toHaveBeenCalled();
  delete window.speechSynthesis; delete window.SpeechSynthesisUtterance;
});

test('removing the playing episode keeps it out of the library on subsequent playback updates', async () => {
  localStorage.setItem('eureka:podcast-library:v1:42', JSON.stringify([episode('a')]));
  api.get.mockResolvedValue({ data: new Blob(['audio']) });
  const { container } = render(<Podcast/>);
  fireEvent.click(screen.getByRole('button', { name: 'Open' }));
  await screen.findByRole('heading', { name: 'Episode a' });
  await waitFor(() => expect(container.querySelector('audio')).toBeInTheDocument());
  const audio = container.querySelector('audio');
  fireEvent.click(screen.getByRole('button', { name: 'Remove Episode a' }));
  audio.currentTime = 3;
  fireEvent.timeUpdate(audio);
  expect(JSON.parse(localStorage.getItem('eureka:podcast-library:v1:42'))).toEqual([]);
  expect(screen.getByText('No saved episodes yet.')).toBeInTheDocument();
});
