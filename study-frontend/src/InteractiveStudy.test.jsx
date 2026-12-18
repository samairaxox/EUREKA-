import { act, fireEvent, render, screen, within } from '@testing-library/react';
import Flashcards from './Flashcards';
import PracticeTest from './PracticeTest';
import { api } from './api/client';
import { profileApi } from './api/auth';

jest.mock('./api/client', () => ({
  api: { post: jest.fn() }, LONG_AI_TIMEOUT_MS: 300000,
  errorMessage: (err, fallback) => err?.response?.data?.detail || fallback,
}));
jest.mock('./api/auth', () => ({ profileApi: { recordQuizResult: jest.fn() } }));
const questions = [
  { question: 'First question', options: ['Yes', 'No'], answer: 'Yes', explanation: 'First explanation.' },
  { question: 'Second question', options: ['Red', 'Blue'], answer: 'Blue', explanation: 'Second explanation.' },
];
beforeEach(() => { jest.clearAllMocks(); profileApi.recordQuizResult.mockResolvedValue({}); });
afterEach(() => jest.useRealTimers());

test('manual cards validate, reveal repeatedly, navigate and retain the draft', () => {
  render(<Flashcards/>);
  fireEvent.click(screen.getByText('Create Your Own'));
  fireEvent.click(screen.getByText(/Start study/));
  expect(screen.getByRole('alert')).toHaveTextContent('every card');
  fireEvent.change(screen.getByLabelText('Front · Term'), { target: { value: 'Cell' } });
  fireEvent.change(screen.getByLabelText('Back · Definition'), { target: { value: 'Basic unit' } });
  fireEvent.click(screen.getByText(/Add another card/));
  fireEvent.change(screen.getAllByLabelText('Front · Term')[1], { target: { value: 'DNA' } });
  const long = 'A long answer\n'.repeat(150);
  fireEvent.change(screen.getAllByLabelText('Back · Definition')[1], { target: { value: long } });
  fireEvent.click(screen.getByText(/Start study/));
  const card = screen.getByRole('button', { name: /Reveal definition. Term: Cell/ });
  for (let i = 0; i < 6; i++) fireEvent.click(card);
  expect(card).toHaveTextContent('Cell');
  fireEvent.click(screen.getByText(/Next →/));
  fireEvent.click(screen.getByRole('button', { name: /Reveal definition. Term: DNA/ }));
  expect(screen.getByText(long.trim(), { normalizer: value => value })).toBeInTheDocument();
  fireEvent.click(screen.getByText(/Previous/));
  expect(screen.getByRole('button', { name: /Reveal definition. Term: Cell/ })).toBeInTheDocument();
  fireEvent.click(screen.getByText(/Exit study/));
  expect(screen.getAllByLabelText('Front · Term')[0]).toHaveValue('Cell');
});

test('AI deck retries without losing input and starts study', async () => {
  api.post.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ data: { cards: [{ front: 'Cell', back: 'Unit' }] } });
  render(<Flashcards/>);
  fireEvent.change(screen.getByLabelText('Topic'), { target: { value: 'Biology' } });
  fireEvent.click(screen.getByText(/Generate flashcards/));
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.getByLabelText('Topic')).toHaveValue('Biology');
  fireEvent.click(screen.getByText(/Generate flashcards/));
  await screen.findByRole('button', { name: /Reveal definition. Term: Cell/ });
  expect(api.post).toHaveBeenLastCalledWith('/flashcards', { topic: 'Biology', num_cards: 10 }, expect.any(Object));
});

function setupTest() {
  render(<PracticeTest/>);
  fireEvent.change(screen.getByLabelText('Topic'), { target: { value: 'Biology' } });
  fireEvent.change(screen.getByLabelText('Time limit (minutes)'), { target: { value: '1' } });
  fireEvent.click(screen.getByText(/Start practice test/));
}

test('practice navigation preserves answers, hides solutions and submits once', async () => {
  api.post.mockResolvedValue({ data: { questions } });
  setupTest();
  await screen.findByText('First question');
  expect(screen.queryByText('First explanation.')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Yes/ }));
  fireEvent.click(screen.getByText(/Next →/));
  fireEvent.click(screen.getByRole('button', { name: /Red/ }));
  const nav = screen.getAllByRole('navigation', { name: 'Question navigator', hidden: true })[1];
  fireEvent.click(within(nav).getByRole('button', { name: /Question 1, answered/, hidden: true }));
  expect(screen.getByRole('button', { name: /Yes/ })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByText('Submit test'));
  expect(await screen.findByText('Practice test complete')).toBeInTheDocument();
  expect(screen.getByText('First explanation.')).toBeInTheDocument();
  expect(screen.getByText('Second explanation.')).toBeInTheDocument();
  expect(profileApi.recordQuizResult).toHaveBeenCalledTimes(1);
  expect(profileApi.recordQuizResult).toHaveBeenCalledWith({ topic: 'Biology', score: 1, total: 2 });
});

test('deadline catches up after a background delay and records only once', async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-01-01T12:00:00Z'));
  api.post.mockResolvedValue({ data: { questions } });
  setupTest();
  await screen.findByText('First question');
  act(() => { jest.setSystemTime(new Date('2026-01-01T12:02:00Z')); document.dispatchEvent(new Event('visibilitychange')); });
  expect(screen.getByText(/Time is up/)).toBeInTheDocument();
  act(() => { jest.advanceTimersByTime(1000); window.dispatchEvent(new Event('focus')); });
  expect(profileApi.recordQuizResult).toHaveBeenCalledTimes(1);
  expect(profileApi.recordQuizResult).toHaveBeenCalledWith({ topic: 'Biology', score: 0, total: 2 });
});

test('practice rejects unsupported question counts before requesting', () => {
  render(<PracticeTest/>);
  fireEvent.change(screen.getByLabelText('Topic'), { target: { value: 'Biology' } });
  fireEvent.change(screen.getByLabelText('Number of questions'), { target: { value: '21' } });
  fireEvent.click(screen.getByText(/Start practice test/));
  expect(screen.getByRole('alert')).toHaveTextContent('1–20');
  expect(api.post).not.toHaveBeenCalled();
});
