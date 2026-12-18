import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Summarizer from './Summarizer';
import RagStudy from './RagStudy';
import StudyProse from './components/StudyProse';
import { api } from './api/client';

jest.mock('./api/client', () => ({
  api: { post: jest.fn() },
  LONG_AI_TIMEOUT_MS: 300000,
  errorMessage: (error, fallback) => error?.response?.data?.detail || fallback,
}));

const pdf = (name = 'Database systems.pdf') => new File(['study material'], name, { type: 'application/pdf' });
const chooseFile = (file) => fireEvent.change(document.querySelector('input[type=file]'), { target: { files: [file] } });
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
};
beforeEach(() => { jest.clearAllMocks(); });

test('summary preserves notes on failure, prevents duplicates, retries and copies', async () => {
  const pending = deferred();
  api.post.mockReturnValueOnce(pending.promise).mockResolvedValueOnce({ data: { summary: 'A **transaction** is atomic.', key_points: ['All or nothing.'] } });
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  render(<Summarizer/>);
  const notes = screen.getByLabelText('Study notes');
  expect(screen.getByRole('button', { name: /Generate summary/ })).toBeDisabled();
  expect(screen.getByText('Your summary will appear here')).toBeInTheDocument();
  fireEvent.change(notes, { target: { value: 'Transactions are atomic.' } });
  const button = screen.getByRole('button', { name: /Generate summary/ });
  fireEvent.click(button);
  expect(screen.getByRole('status')).toHaveTextContent('Finding the key ideas');
  fireEvent.click(button);
  expect(api.post).toHaveBeenCalledTimes(1);
  await act(async () => pending.reject(new Error('offline')));
  expect(screen.getByRole('alert')).toBeInTheDocument();
  expect(notes).toHaveValue('Transactions are atomic.');
  fireEvent.click(screen.getByRole('button', { name: /Generate summary/ }));
  expect(await screen.findByText('transaction')).toHaveProperty('tagName', 'STRONG');
  fireEvent.click(screen.getByRole('button', { name: 'Copy summary' }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(expect.stringContaining('All or nothing.')));
  expect(api.post).toHaveBeenLastCalledWith('/summarize', { text: 'Transactions are atomic.' }, expect.any(Object));
});

test('summary imports PDF text and rejects invalid files', async () => {
  api.post.mockResolvedValueOnce({ data: { text: 'Relational algebra' } });
  render(<Summarizer/>);
  chooseFile(new File(['x'], 'notes.txt', { type: 'text/plain' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Choose a PDF');
  expect(api.post).not.toHaveBeenCalled();
  chooseFile(pdf());
  await waitFor(() => expect(screen.getByLabelText('Study notes')).toHaveValue('Relational algebra'));
  expect(api.post.mock.calls[0][0]).toBe('/extract-pdf');
});

test('safe prose handles long content, lists, tables and code without executing HTML', () => {
  const text = '# Transactions\n\n**Atomicity** and *consistency*.\n\n1. Commit\n2. Roll back\n\n| State | Meaning |\n| --- | --- |\n| A | Active |\n\n```\n<script>alert(1)</script>\n```\n\n' + 'LongText'.repeat(500);
  const { container } = render(<StudyProse text={text}/>);
  expect(screen.getByRole('heading', { name: 'Transactions' })).toBeInTheDocument();
  expect(screen.getByRole('table')).toBeInTheDocument();
  expect(container.querySelector('ol')).toBeInTheDocument();
  expect(container.querySelector('script')).toBeNull();
  expect(container.querySelector('pre')).toHaveTextContent('<script>alert(1)</script>');
});

async function uploadDocument() {
  chooseFile(pdf('A very long database systems lecture title.pdf'));
  fireEvent.click(screen.getByRole('button', { name: 'Upload & index PDF' }));
  await screen.findByText('● Document ready');
}

test('PDF upload validates, shows progress, recovers and replaces the document', async () => {
  const pending = deferred();
  api.post.mockReturnValueOnce(pending.promise).mockResolvedValueOnce({ data: { session_id: 'doc-1', pages: 3 } });
  render(<RagStudy/>);
  expect(screen.getByRole('heading', { name: 'Beyond the textbook.' })).toBeInTheDocument();
  chooseFile(new File(['bad'], 'bad.txt', { type: 'text/plain' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Choose a PDF');
  chooseFile(pdf());
  fireEvent.click(screen.getByRole('button', { name: 'Upload & index PDF' }));
  expect(screen.getByRole('status')).toHaveTextContent('Reading and indexing');
  await act(async () => pending.reject(new Error('offline')));
  expect(screen.getByRole('alert')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Upload & index PDF' }));
  await screen.findByText('● Document ready');
  fireEvent.click(screen.getByRole('button', { name: 'Remove document' }));
  expect(screen.queryByText('● Document ready')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Choose PDF' })).toBeInTheDocument();
});

test.each([
  ['Quiz', '/rag/quiz', { quiz: '1. What is a key?\nA. Identifier\nB. Table\nAnswer: A\nExplanation: It identifies a row.\nSource: Page 2' }, 'Reveal answer'],
  ['Summary', '/rag/summarize', { summary: 'Summary\nA relational model.\n\nKey points\n• Tables contain rows.' }, 'A relational model.'],
  ['Flashcards', '/rag/flashcards', { flashcards: '1. Front: Primary key\nBack: A unique identifier\nSource: Page 2' }, 'Flip card'],
  ['Study plan', '/rag/plan', { schedule: [{ day: 'Day 1', date: '2027-01-01', task: 'Review keys', duration: '30 min', pages: [2] }] }, 'Review keys'],
])('generates and renders PDF %s with its supported parameters', async (label, path, data, visible) => {
  api.post.mockResolvedValueOnce({ data: { session_id: 'doc-1', pages: 3 } }).mockResolvedValueOnce({ data });
  render(<RagStudy/>);
  await uploadDocument();
  fireEvent.click(screen.getByRole('button', { name: new RegExp('^' + label) }));
  if (label === 'Study plan') fireEvent.change(screen.getByLabelText('Exam date'), { target: { value: '2027-01-01' } });
  fireEvent.click(screen.getByRole('button', { name: 'Generate ' + label }));
  await screen.findByRole('heading', { name: label + ' results' });
  expect(api.post.mock.calls[1][0]).toBe(path);
  expect(api.post.mock.calls[1][1]).toEqual(expect.objectContaining({ session_id: 'doc-1' }));
  expect(screen.getByText(visible)).toBeInTheDocument();
  if (label === 'Quiz') {
    fireEvent.click(screen.getByRole('button', { name: visible }));
    expect(screen.getByText('Answer: A')).toBeInTheDocument();
    expect(screen.getByText('Explanation: It identifies a row.')).toBeInTheDocument();
    expect(screen.getByText('Source: Page 2')).toBeInTheDocument();
  }
  if (label === 'Flashcards') {
    fireEvent.click(screen.getByRole('button', { name: visible }));
    expect(screen.getByText('A unique identifier')).toBeInTheDocument();
  }
});

test('PDF generation failure keeps the indexed document and allows retry', async () => {
  api.post.mockResolvedValueOnce({ data: { session_id: 'doc-1' } })
    .mockRejectedValueOnce({ response: { data: { detail: 'Please retry later.' } } })
    .mockResolvedValueOnce({ data: { summary: 'A summary.' } });
  render(<RagStudy/>);
  await uploadDocument();
  fireEvent.click(screen.getByRole('button', { name: /^Summary/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Generate Summary' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Please retry later.');
  expect(screen.getByText('● Document ready')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Generate Summary' }));
  expect(await screen.findByText('A summary.')).toBeInTheDocument();
});

test('replacing a PDF clears the old session and its generated results', async () => {
  api.post.mockResolvedValueOnce({ data: { session_id: 'old' } })
    .mockResolvedValueOnce({ data: { quiz: '1. Which key?\nA. Primary\nAnswer: A' } })
    .mockResolvedValueOnce({ data: { session_id: 'new' } })
    .mockResolvedValueOnce({ data: { quiz: '1. What is a row?\nA. Record\nAnswer: A' } });
  render(<RagStudy/>);
  await uploadDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Generate Quiz' }));
  await screen.findByRole('heading', { name: 'Quiz results' });
  chooseFile(pdf('New lecture.pdf'));
  expect(screen.queryByRole('heading', { name: 'Quiz results' })).not.toBeInTheDocument();
  expect(screen.queryByText('● Document ready')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Upload & index PDF' }));
  await screen.findByText('● Document ready');
  fireEvent.click(screen.getByRole('button', { name: 'Generate Quiz' }));
  await screen.findByText('What is a row?');
  expect(api.post.mock.calls[3][1]).toEqual(expect.objectContaining({ session_id: 'new' }));
});

test('generated summary receives focus and editing notes clears stale output', async () => {
  api.post.mockResolvedValueOnce({ data: { summary: 'A transaction is atomic.', key_points: ['It is all or nothing.'] } });
  render(<Summarizer/>);
  const notes = screen.getByLabelText('Study notes');
  fireEvent.change(notes, { target: { value: 'Transactions' } });
  fireEvent.click(screen.getByRole('button', { name: /Generate summary/ }));
  await screen.findByRole('heading', { name: 'Your summary' });
  expect(document.activeElement).toHaveClass('sw-result-heading');
  fireEvent.change(notes, { target: { value: 'New notes' } });
  expect(screen.queryByRole('heading', { name: 'Your summary' })).not.toBeInTheDocument();
});
