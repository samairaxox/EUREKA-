import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import { refreshSession, sessionRestoreUnavailable } from '../api/client';
import ProtectedRoute from '../components/ProtectedRoute';

jest.mock('../api/client', () => ({
  refreshSession: jest.fn(), sessionRestoreUnavailable: jest.fn(),
  setAccessToken: jest.fn(), SESSION_EXPIRED_EVENT: 'expired',
}));

function mount() {
  return render(<AuthProvider><MemoryRouter initialEntries={['/app?tool=quiz']}>
    <Routes>
      <Route path="/app" element={<ProtectedRoute><p>Study dashboard</p></ProtectedRoute>}/>
      <Route path="/signin" element={<p>Sign-in screen</p>}/>
    </Routes>
  </MemoryRouter></AuthProvider>);
}

beforeEach(() => jest.resetAllMocks());

test('a slow session check shows feedback and an unavailable server can be retried', async () => {
  let finish;
  refreshSession.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockResolvedValueOnce({ user: { id: 1 }, expires_in: 900 });
  sessionRestoreUnavailable.mockReturnValue(true);
  mount();
  expect(screen.getByRole('status')).toHaveTextContent('Checking your study session');
  await act(async () => finish(null));
  expect(screen.getByRole('alert')).toHaveTextContent('couldn’t connect');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Study dashboard')).toBeInTheDocument();
});

test('an absent session still redirects to sign-in', async () => {
  refreshSession.mockResolvedValue(null);
  sessionRestoreUnavailable.mockReturnValue(false);
  mount();
  expect(await screen.findByText('Sign-in screen')).toBeInTheDocument();
  expect(screen.queryByText('Study dashboard')).not.toBeInTheDocument();
});
