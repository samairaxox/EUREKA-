import { render, screen } from '@testing-library/react';
import CompactActivity from './CompactActivity';

test('shows an honest empty state without recent study dates', () => {
  render(<CompactActivity dates={[]} today="2026-12-18"/>);
  expect(screen.getByText(/No study days/)).toBeInTheDocument();
});

test('counts recorded days once and excludes future dates', () => {
  render(<CompactActivity dates={['2026-12-17','2026-12-17','2026-12-18','2026-12-19']} today="2026-12-18"/>);
  expect(screen.getByRole('img', { name: '2 study days over the last 8 weeks' })).toBeInTheDocument();
});

