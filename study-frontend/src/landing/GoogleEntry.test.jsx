import { act, render, screen } from '@testing-library/react';

const previous = process.env.REACT_APP_GOOGLE_CLIENT_ID;
process.env.REACT_APP_GOOGLE_CLIENT_ID='test-client.example.invalid';
const GoogleSignIn = require('../components/GoogleSignIn').default;
afterAll(()=>{
  if (previous === undefined) delete process.env.REACT_APP_GOOGLE_CLIENT_ID;
  else process.env.REACT_APP_GOOGLE_CLIENT_ID=previous;
});
afterEach(()=>{delete window.google;});

test('uses the provider button and ignores callbacks after unmount',()=>{
  const id={initialize:jest.fn(),renderButton:jest.fn()};
  window.google={accounts:{id}};
  const onCredential=jest.fn(),onError=jest.fn();
  const view=render(<GoogleSignIn onCredential={onCredential} onError={onError}/>);
  expect(id.renderButton).toHaveBeenCalledTimes(1);
  const {callback}=id.initialize.mock.calls[0][0];
  callback({});
  expect(onError).toHaveBeenCalledTimes(1);
  callback({credential:'fixture only'});
  expect(onCredential).toHaveBeenCalledTimes(1);
  view.unmount();
  callback({credential:'late fixture'});
  expect(onCredential).toHaveBeenCalledTimes(1);
});

test('reports a failed provider load without leaving an endless spinner',()=>{
  const onError=jest.fn();
  render(<GoogleSignIn onCredential={jest.fn()} onError={onError}/>);
  const script=document.querySelector('script[src*="accounts.google.com"]');
  act(()=>script.dispatchEvent(new Event('error')));
  expect(onError).toHaveBeenCalled();
  expect(screen.queryByRole('status')).toBeNull();
});

test('missing provider globals after script load fall back to email',()=>{
  const onError=jest.fn();
  render(<GoogleSignIn onCredential={jest.fn()} onError={onError}/>);
  const script=document.querySelector('script[src*="accounts.google.com"]');
  act(()=>script.dispatchEvent(new Event('load')));
  expect(onError).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('status')).toBeNull();
  script.remove();
});
