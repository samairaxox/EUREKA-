import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProfilePage from '../pages/ProfilePage';
import { ProgressProvider } from '../progress/ProgressContext';
import { profileApi } from '../api/auth';
import { useAuth } from '../auth/AuthContext';

jest.mock('../auth/AuthContext', () => ({useAuth:jest.fn()}));
jest.mock('../api/auth', () => ({profileApi:{getProgress:jest.fn(),updateProfile:jest.fn(),updateGoals:jest.fn()}}));
const data = {
  today:{date:'2026-01-02'}, streak:{current:0,longest:0}, study_dates:[],
  goal:{today_sessions:0,today_focus_minutes:0,today_percent:0,default_focus_minutes:25,daily_session_target:2},
  totals:{focus_minutes:0,focus_sessions:0,quizzes:0,quiz_average_percent:null},
  recent_activity:[], recent_quizzes:[]
};
const account = id => useAuth.mockReturnValue({status:'authenticated',user:{id,display_name:'Student '+id},updateUser:jest.fn()});
const page = () => <MemoryRouter><ProgressProvider><ProfilePage/></ProgressProvider></MemoryRouter>;
beforeEach(() => { account(1); profileApi.getProgress.mockResolvedValue(data); });

test('profile shows loading, retry and accurate zero state without a fabricated average',async () => {
  profileApi.getProgress.mockRejectedValueOnce(new Error());
  render(page());
  expect(screen.getByRole('status')).toBeInTheDocument();
  fireEvent.click(await screen.findByText('Try again'));
  await screen.findByText(/Your first score/);
  expect(screen.getByText(/No study days recorded/)).toBeInTheDocument();
});

test('late progress from a previous account cannot replace current totals',async () => {
  let finish;
  profileApi.getProgress.mockReturnValueOnce(new Promise(resolve => {finish=resolve;}));
  const view=render(page());
  account(2);
  view.rerender(page());
  await screen.findByText(/Your first score/);
  await act(async () => finish({...data,totals:{...data.totals,quizzes:47}}));
  expect(screen.queryByText('47 completed')).not.toBeInTheDocument();
});

test('weekly activity deduplicates dates across New Year and settings use the existing API',async () => {
  profileApi.getProgress.mockResolvedValue({...data,study_dates:['2025-12-31','2026-01-02','2026-01-02'],
    totals:{focus_minutes:85,focus_sessions:3,quiz_average_percent:75,quizzes:1}});
  profileApi.updateGoals.mockResolvedValue({});
  profileApi.updateProfile.mockResolvedValue({display_name:'Jo'});
  render(page());
  await screen.findByText('1 h 25 min');
  expect(screen.getByText(/2 study days in the last/)).toBeInTheDocument();
  expect(screen.getByText('75% overall accuracy')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Display name'),{target:{value:'Jo'}});
  fireEvent.click(screen.getByText('Save name'));
  await screen.findByText(/name has been updated/);
  expect(profileApi.updateProfile).toHaveBeenCalledWith('Jo');
  fireEvent.click(screen.getByText('Save goals'));
  await screen.findByText(/goals have been saved/);
  expect(profileApi.updateGoals).toHaveBeenCalledWith({default_focus_minutes:25,daily_session_target:2});
});

test.each([[0,0],[1,1],[9,1],[10,2],[29,2],[30,3],[50,4],[100,5]])('longest streak %i awards exactly %i stickers', async (longest,count) => {
  profileApi.getProgress.mockResolvedValue({...data,streak:{current:0,longest}});
  const view=render(page());
  await screen.findByText(count + ' / 5 earned');
  view.rerender(page());
  expect(screen.queryAllByText('✓ Earned')).toHaveLength(count);
  expect(screen.queryAllByText('Not yet earned')).toHaveLength(5-count);
  expect(screen.getByLabelText('Rising Star best streak').value).toBe(Math.min(longest,30));
});
