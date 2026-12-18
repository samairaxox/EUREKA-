import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ClubShell from './ClubShell';
import ClubToolGrid from './ClubToolGrid';

jest.mock('../auth/AuthContext', () => ({ useAuth: () => ({ user: { display_name: 'Student' } }) }));

test('shell opens destinations and exposes mobile workspace navigation', () => {
  const open = jest.fn();
  render(<MemoryRouter><ClubShell page="home" onOpen={open} onSignOut={() => {}}>Content</ClubShell></MemoryRouter>);
  fireEvent.click(screen.getAllByRole('button', { name: 'Study Tools' })[0]);
  expect(open).toHaveBeenCalledWith('study-tools');
  fireEvent.click(screen.getByRole('button', { name: 'More' }));
  const notes = screen.getAllByRole('button', { name: 'Notes & Checklists' });
  fireEvent.click(notes[notes.length - 1]);
  expect(open).toHaveBeenCalledWith('workspace');
});

test('every study tile links to its existing tool route', () => {
  render(<MemoryRouter><ClubToolGrid/></MemoryRouter>);
  expect(screen.getAllByRole('link')).toHaveLength(7);
  expect(screen.getByRole('link', { name: /PDF Study/ })).toHaveAttribute('href', '/app?tool=rag');
  expect(screen.getByRole('link', { name: /AI Podcasts/ })).toHaveAttribute('href', '/app?tool=podcast');
});

