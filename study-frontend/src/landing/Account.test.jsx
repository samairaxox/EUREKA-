import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import SignInPage from '../pages/SignInPage';
import { studyDestination } from './studyDestination';

jest.mock('../auth/AuthContext',()=>({useAuth:jest.fn()}));
const login=jest.fn(),register=jest.fn(),googleSignIn=jest.fn();
beforeEach(()=>{
  useAuth.mockReturnValue({status:'anonymous',login,register,googleSignIn});
});
function Destination() {
  return <p>{useLocation().state.from}</p>;
}
function form() {
  render(<MemoryRouter initialEntries={[{pathname:'/signin',state:{from:'/app?tool=quiz'}}]}>
    <Routes><Route path="/signin" element={<SignInPage/>}/><Route path="/welcome" element={<Destination/>}/></Routes>
  </MemoryRouter>);
}
const click = name => fireEvent.click(screen.getByRole('button',{name}));
const fill = (label,value) => fireEvent.change(screen.getByLabelText(label),{target:{value}});
const address = 'student@example.test';

test('validates login and registration and clears password on mode change',async()=>{
  form();
  click('Sign in');
  expect(screen.getByRole('alert')).toHaveTextContent(/valid email/);
  fill('Email',address);
  fill('Password','short');
  click('Show password');
  expect(screen.getByLabelText('Password')).toHaveAttribute('type','text');
  click('Create account');
  expect(screen.getByLabelText('Password')).toHaveValue('');
  fill('Password','short');
  click('Create account');
  expect(screen.getByRole('alert')).toHaveTextContent(/10 characters/);
  expect(register).not.toHaveBeenCalled();
  register.mockResolvedValue({});
  fill('Password','fixture only');
  click('Create account');
  await screen.findByText('/app?tool=quiz');
  expect(register).toHaveBeenCalledTimes(1);
});

test('login locks duplicate submits, masks server details and preserves email for retry',async()=>{
  let reject;
  login.mockReturnValueOnce(new Promise((_,fail)=>{reject=fail;})).mockResolvedValue({});
  form();
  fill('Email',address); fill('Password','fixture only');
  const button=screen.getByText('Sign in');
  fireEvent.submit(button.form); fireEvent.submit(button.form);
  expect(login).toHaveBeenCalledTimes(1);
  await act(async()=>reject({response:{status:401,data:{detail:'private details'}}}));
  expect(screen.getByRole('alert')).not.toHaveTextContent('private details');
  expect(screen.getByLabelText('Email')).toHaveValue(address);
  expect(screen.getByLabelText('Password')).toHaveValue('');
  fill('Password','try fixture again');
  click('Sign in');
  await screen.findByText('/app?tool=quiz');
});

test('only app destinations survive sign-in',()=>{
  for(const value of ['//example.test','https://example.test','/welcome','/signin',{}]) expect(studyDestination(value)).toBe('/app');
  expect(studyDestination('/focus')).toBe('/focus');
});
