import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Podcast from './Podcast';
import { api } from './api/client';
import { markTodayAsStudied } from './streak';

jest.mock('./api/client', () => ({
  api: { get: jest.fn(), post: jest.fn() },
  errorMessage: (_error, fallback) => fallback,
}));
jest.mock('./auth/AuthContext', () => ({ useAuth: () => ({ user: { id: 42 } }) }));
jest.mock('./streak', () => ({ markTodayAsStudied: jest.fn() }));

const episode = {
  title: 'Photosynthesis, clearly explained',
  description: 'A short conversation about plant energy.',
  format: 'Deep Dive',
  duration_seconds: 24,
  audio_id: 'episode-id',
  dialogue: [
    { speaker: 'HOST_A', text: 'Plants capture light.', chapter: 'The process', start_seconds: 0, end_seconds: 12 },
    { speaker: 'HOST_B', text: 'They also release oxygen.', chapter: 'The process', start_seconds: 12, end_seconds: 24 },
  ],
  takeaways: ['Light energy is converted into chemical energy.'],
};

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
  URL.createObjectURL = jest.fn(() => 'blob:podcast-test');
  URL.revokeObjectURL = jest.fn();
});

test('records study activity and generates a podcast from pasted notes', async () => {
  api.post.mockResolvedValueOnce({ data: episode });
  api.get.mockResolvedValueOnce({ data: new Blob(['audio']) });
  render(<Podcast />);

  expect(markTodayAsStudied).toHaveBeenCalledTimes(1);
  fireEvent.change(screen.getByLabelText(/Your study material/i), {
    target: { value: 'Photosynthesis uses light, water, and carbon dioxide to produce sugars and release oxygen.' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Generate Podcast/i }));

  expect(await screen.findByRole('heading', { name: episode.title })).toBeInTheDocument();
  expect(api.post).toHaveBeenCalledWith('/podcast', expect.objectContaining({
    text: expect.stringContaining('Photosynthesis uses light'),
  }), expect.objectContaining({ timeout: 900000 }));
  expect(api.get).toHaveBeenCalledWith('/podcast/audio/episode-id', expect.objectContaining({ responseType: 'blob' }));
  expect(screen.getByText('A short conversation about plant energy.')).toBeInTheDocument();
});

test('shows an actionable error when a generation request fails', async () => {
  api.post.mockRejectedValueOnce({ response: { status: 502 } });
  render(<Podcast />);
  fireEvent.change(screen.getByLabelText(/Your study material/i), {
    target: { value: 'Photosynthesis uses light, water, and carbon dioxide to produce sugars and release oxygen.' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Generate Podcast/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not create the podcast.');
});

test('rejects unsupported source files before requesting generation', async () => {
  render(<Podcast />);
  const input = document.querySelector('input[type="file"]');
  fireEvent.change(input, { target: { files: [new File(['bad'], 'notes.exe')] } });
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Add PDF, Word, PowerPoint, text, PNG, JPEG, or WebP files'));
  expect(api.post).not.toHaveBeenCalled();
});

test.each(['lecture.pdf', 'LECTURE.PDF', 'notes.docx', 'diagram.png'])(
  'accepts a supported source file named %s', async (name) => {
    render(<Podcast />);
    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [new File(['source'], name)] } });
    expect(await screen.findByText(name)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  }
);
