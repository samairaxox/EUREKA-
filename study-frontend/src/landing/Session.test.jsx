import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../auth/AuthContext';
import { authApi } from '../api/auth';
import { refreshSession, setAccessToken, SESSION_EXPIRED_EVENT } from '../api/client';
import ProtectedRoute from '../components/ProtectedRoute';
import WelcomePage from '../pages/WelcomePage';
import SignInPage from '../pages/SignInPage';

jest.mock('../api/client',()=>({
  refreshSession:jest.fn(),setAccessToken:jest.fn(),SESSION_EXPIRED_EVENT:'expired',
}));
jest.mock('../api/auth',()=>({authApi:{logout:jest.fn()}}));

function Account() {
  const {logout}=useAuth();
  return <button onClick={logout}>Sign out</button>;
}
function routes(path='/welcome') {
  refreshSession.mockResolvedValue({user:{id:1,display_name:'Mira'},expires_in:900});
  return render(<AuthProvider><MemoryRouter initialEntries={[{pathname:path,state:{from:'/focus'}}]}>
    <Routes>
      <Route path="/welcome" element={<ProtectedRoute><WelcomePage/></ProtectedRoute>}/>
      <Route path="/focus" element={<ProtectedRoute><Account/></ProtectedRoute>}/>
      <Route path="/signin" element={<SignInPage/>}/>
    </Routes>
  </MemoryRouter></AuthProvider>);
}
afterEach(()=>jest.useRealTimers());

test('welcome keeps the existing delay and resumes the requested route',async()=>{
  jest.useFakeTimers();
  routes();
  await act(async()=>{});
  expect(screen.getByText('Hello, Mira.')).toBeInTheDocument();
  act(()=>jest.advanceTimersByTime(1499));
  expect(screen.queryByText('Sign out')).toBeNull();
  act(()=>jest.advanceTimersByTime(1));
  expect(screen.getByText('Sign out')).toBeInTheDocument();
});

test('continue immediately, then session expiration removes protected content',async()=>{
  routes();
  fireEvent.click(await screen.findByText(/Continue now/));
  expect(screen.getByText('Sign out')).toBeInTheDocument();
  act(()=>window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT)));
  expect(screen.queryByText('Sign out')).toBeNull();
  expect(await screen.findByText('Welcome back')).toBeInTheDocument();
});

test('restored sessions skip welcome and sign-out clears the session even on network failure',async()=>{
  authApi.logout.mockRejectedValue(new Error());
  routes('/signin');
  fireEvent.click(await screen.findByText('Sign out'));
  await screen.findByText('Welcome back');
  expect(setAccessToken).toHaveBeenLastCalledWith(null);
  expect(authApi.logout).toHaveBeenCalledTimes(1);
});
