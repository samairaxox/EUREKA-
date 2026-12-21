import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Quiz from './Quiz';
import { api } from './api/client';
import { profileApi } from './api/auth';

jest.mock('./api/client', () => ({
  api: { post: jest.fn() }, LONG_AI_TIMEOUT_MS: 300000,
  errorMessage: (err, fallback) => err?.response?.data?.detail || fallback,
}));
jest.mock('./api/auth', () => ({ profileApi: { recordQuizResult: jest.fn(() => Promise.resolve()) } }));
const questions = [
  { question: 'What is a cell?', options: ['Unit', 'Atom'], answer: 'Unit', explanation: 'Cells are basic units of life.' },
  { question: 'What stores DNA?', options: ['Nucleus', 'Wall'], answer: 'Nucleus' },
];
beforeEach(() => { jest.clearAllMocks(); profileApi.recordQuizResult.mockResolvedValue({}); });

test('quiz validates, preserves input on failure, retries and scores once', async () => {
  let reject;
  api.post.mockReturnValueOnce(new Promise((_, r) => { reject = r; })).mockResolvedValueOnce({ data: { questions } });
  render(<Quiz/>);
  fireEvent.change(screen.getByLabelText('Topic or notes'), { target: { value: 'Biology' } });
  fireEvent.change(screen.getByLabelText('Number of questions'), { target: { value: '21' } });
  fireEvent.click(screen.getByText('Generate quiz →'));
  expect(screen.getByRole('alert')).toHaveTextContent('between 1 and 20');
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Number of questions'), { target: { value: '2' } });
  fireEvent.click(screen.getByText('Generate quiz →'));
  expect(screen.getByRole('status')).toHaveTextContent('Writing your questions');
  await act(async () => reject(new Error('offline')));
  expect(screen.getByLabelText('Topic or notes')).toHaveValue('Biology');
  fireEvent.click(screen.getByText('Generate quiz →'));
  expect(await screen.findByText('What is a cell?')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Atom/ }));
  fireEvent.click(screen.getByText('Reveal answer'));
  expect(screen.getByRole('status')).toHaveTextContent('Incorrect');
  expect(screen.getByText('Cells are basic units of life.')).toBeInTheDocument();
  fireEvent.click(screen.getByText(/Next question/));
  fireEvent.click(screen.getByRole('button', { name: /Nucleus/ }));
  fireEvent.click(screen.getByText('Reveal answer'));
  fireEvent.click(screen.getByText('View results'));
  expect(screen.getByText('Question review')).toBeInTheDocument();
  await waitFor(() => expect(profileApi.recordQuizResult).toHaveBeenCalledTimes(1));
  expect(profileApi.recordQuizResult).toHaveBeenCalledWith({ topic: 'Biology', score: 1, total: 2 });
  fireEvent.click(screen.getByText('Retry this quiz'));
  expect(screen.getByText('What is a cell?')).toBeInTheDocument();
});

test('PDF import fills the topic and rejects text over the backend limit', async () => {
  api.post.mockResolvedValueOnce({ data: { text: 'Cell biology notes' } })
    .mockResolvedValueOnce({ data: { text: 'x'.repeat(10001) } });
  render(<Quiz/>);
  const input = document.querySelector('input[type=file]');
  const file = new File(['notes'], 'notes.pdf', { type: 'application/pdf' });
  fireEvent.change(input, { target: { files: [file] } });
  await waitFor(() => expect(screen.getByLabelText('Topic or notes')).toHaveValue('Cell biology notes'));
  fireEvent.change(input, { target: { files: [file] } });
  expect(await screen.findByRole('alert')).toHaveTextContent('10,000-character');
  expect(screen.getByLabelText('Topic or notes')).toHaveValue('Cell biology notes');
});
