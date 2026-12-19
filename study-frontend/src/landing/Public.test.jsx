import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import LandingPage from '../pages/LandingPage';

jest.mock('../auth/AuthContext',()=>({useAuth:jest.fn()}));

function landing(status='anonymous') {
  useAuth.mockReturnValue({status});
  render(<MemoryRouter><LandingPage/></MemoryRouter>);
}

test('menu opens, Escape restores focus and all real tools have protected links',()=>{
  landing();
  const menu=screen.getByRole('button',{name:'Menu'});
  fireEvent.click(menu);
  expect(menu).toHaveAttribute('aria-expanded','true');
  fireEvent.keyDown(menu,{key:'Escape'});
  expect(menu).toHaveFocus();
  expect(menu).toHaveAttribute('aria-expanded','false');
  const paths=screen.getAllByRole('link').map(a=>a.getAttribute('href'));
  for(const id of ['summarizer','quiz','flashcards','practice-test','planner','rag','podcast','answer-rush','trivia-blast','sequence-sprint','logic-duel','digital-escape','matching-pairs','categorization-sort']){
    expect(paths).toContain('/app?tool='+id);
  }
  fireEvent.click(screen.getByText('45 min'));
  expect(screen.getByText('45:00')).toBeInTheDocument();
});

test('authenticated landing links bypass onboarding',()=>{
  landing('authenticated');
  for(const link of screen.getAllByRole('link',{name:'Open dashboard'})) expect(link).toHaveAttribute('href','/app');
  expect(screen.queryByText('Sign in')).not.toBeInTheDocument();
});

test('desk and closing links point to real destinations and examples are labelled',()=>{
  landing();
  expect(screen.getByText(/Example notebook/)).toBeInTheDocument();
  expect(screen.getByRole('link',{name:/Open the study desk/})).toHaveAttribute('href','/app?tool=workspace');
  expect(screen.getByRole('link',{name:/Get started with EUREKA/})).toHaveAttribute('href','/signin?mode=register');
  for (const link of screen.getAllByRole('link')) {
    const href = link.getAttribute('href');
    if (href.startsWith('#')) expect(document.getElementById(href.slice(1))).toBeTruthy();
  }
});
