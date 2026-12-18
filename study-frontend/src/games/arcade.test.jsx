import TriviaBlast from '../TriviaBlast';
import { profileApi } from '../api/auth';
import LogicDuel from './LogicDuel';
import SequenceSprint from './SequenceSprint';
import { DigitalEscape, MatchingPairs, CategorizationSort } from './NewGames';
import { act, fireEvent, render, screen } from '@testing-library/react';
import AnswerRush from '../AnswerRush';
import { api } from '../api/client';

jest.mock('../api/auth', () => ({ profileApi: { recordQuizResult: jest.fn().mockResolvedValue({}) } }));
jest.mock('../progress/ProgressContext', () => ({ useProgress: () => ({ refresh: jest.fn() }) }));
jest.mock('../api/client', () => ({ api: { post: jest.fn() } }));
beforeEach(() => { jest.useFakeTimers(); localStorage.clear(); });
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });
const advance = ms => act(() => jest.advanceTimersByTime(ms));
const click = name => fireEvent.click(screen.getByRole('button', { name }));

test('Rush rejects invalid data, locks a catch and times out without CSS animation', async () => {
  const q = { question:'Planet?', options:['Earth','Sky','Moon','Sun'], answer:'Earth' };
  api.post.mockResolvedValueOnce({data:{questions:[]}}).mockResolvedValue({data:{questions:[q,q]}});
  render(<AnswerRush/>);
  expect(screen.getByRole('button',{name:/Start Game/})).toBeDisabled();
  fireEvent.change(screen.getByRole('textbox'), {target:{value:'Space'}});
  await act(async () => click(/Start Game/));
  expect(screen.getByRole('alert')).toBeInTheDocument();
  await act(async () => click(/Start Game/));
  expect(api.post).toHaveBeenLastCalledWith('/quiz',{topic:'Space',num_questions:10},expect.anything());
  const bubble = screen.getByRole('button',{name:/Earth/});
  fireEvent.click(bubble);
  fireEvent.click(bubble);
  advance(420);
  advance(7000);
  advance(420);
  expect(screen.getByText(/hit the ground/)).toBeInTheDocument();
  expect(screen.getByText('10')).toBeInTheDocument();
});

test('memory board locks observation and gives a round bonus only once', () => {
  jest.spyOn(Math,'random').mockReturnValue(0);
  const { unmount } = render(<SequenceSprint/>);
  click('Start game');
  expect(screen.getByRole('button',{name:/circle/})).toBeDisabled();
  fireEvent.keyDown(window,{key:'1'});
  for(let i=0;i<3;i++){ advance(250); advance(650); }
  for(let i=0;i<4;i++) fireEvent.keyDown(window,{key:'1'});
  expect(screen.getByText('Score 100')).toBeInTheDocument();
  unmount();
  expect(jest.getTimerCount()).toBe(0);
});

test('matching locks two wrong cards for 850ms and stops the clock after six pairs', () => {
  jest.spyOn(Math,'random').mockReturnValue(.9);
  render(<MatchingPairs/>);
  click('Start game');
  const flip = n => click('Face-down card ' + n);
  flip(1); flip(3); flip(4);
  expect(screen.getAllByRole('button',{pressed:true})).toHaveLength(2);
  advance(850);
  for(let n=1;n<=12;n++) flip(n);
  expect(screen.getByText('825')).toBeInTheDocument();
  advance(3000);
  click('Play again');
  expect(screen.getByText(/0 moves/)).toBeInTheDocument();
});

test('Logic Duel locks answers and completes after ten timeouts without negative scores', () => {
  render(<LogicDuel/>);
  click('Start game');
  for(let i=0;i<10;i++) {
    advance(30000);
    fireEvent.keyDown(window,{key:'1'});
    expect(screen.getByText(/Time is up/)).toBeInTheDocument();
    advance(1100);
  }
  expect(screen.getByText('10')).toBeInTheDocument();
  click('Play again');
  expect(screen.getByText('Question 1 of 10')).toBeInTheDocument();
});

test('sorting ignores the second click of a double click and reports the final correction', () => {
  jest.spyOn(Math,'random').mockReturnValue(.9);
  render(<CategorizationSort/>);
  click('Start game');
  const mammal = screen.getByRole('button',{name:'Place in Mammal'});
  fireEvent.click(mammal,{detail:1});
  fireEvent.click(mammal,{detail:2});
  expect(screen.getByText('Card 2 of 8')).toBeInTheDocument();
  for(let i=1;i<8;i++) fireEvent.click(mammal);
  expect(screen.getByText('4 / 8')).toBeInTheDocument();
  expect(screen.getByText(/Salmon belongs/)).toBeInTheDocument();
  click('Play again');
  expect(screen.getByText('Correct 0')).toBeInTheDocument();
});

test('archive rejects a wrong code, charges for a hint, saves 28 of 30 and resets', () => {
  render(<DigitalEscape/>);
  click('Start game');
  const unlock = code => {
    fireEvent.change(screen.getByRole('textbox'),{target:{value:code}});
    click('Unlock');
  };
  unlock('1');
  expect(screen.getByText(/Still locked/)).toBeInTheDocument();
  click(/Reveal a hint/);
  unlock('12');
  expect(screen.getByText('Score 8')).toBeInTheDocument();
  unlock('42');
  unlock('2');
  expect(screen.getByText('28 / 30')).toBeInTheDocument();
  expect(localStorage.getItem('eureka.best.digital-escape')).toBe('28');
  click('Play again');
  expect(screen.getByText('Score 0')).toBeInTheDocument();
});

test('daily quiz times out, submits only once, then stays complete on remount', () => {
  profileApi.recordQuizResult.mockResolvedValue({});
  const { unmount } = render(<TriviaBlast/>);
  click(/Play today/);
  for (let i=0;i<10;i++) advance(1000);
  expect(screen.getByText(/Time is up/)).toBeInTheDocument();
  advance(850);
  for (let i=1;i<5;i++) {
    const first = screen.getAllByRole('button')[0];
    fireEvent.click(first);
    fireEvent.click(first);
    advance(850);
  }
  expect(profileApi.recordQuizResult).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem('totalDaysPlayed')).toBe('1');
  unmount();
  render(<TriviaBlast/>);
  expect(screen.getByText('Come back tomorrow!')).toBeInTheDocument();
});

test('three lost lives end a sequence run and replay starts fresh', () => {
  jest.spyOn(Math,'random').mockReturnValue(0);
  render(<SequenceSprint/>);
  for(let i=0;i<3;i++) {
    if(i===0) click('Start game');
    for(let j=0;j<3;j++){advance(250);advance(650);}
    if(i===0) advance(4500);
    else fireEvent.keyDown(window,{key:'2'});
  }
  click('Play again');
  expect(screen.getByLabelText('3 lives left')).toBeInTheDocument();
});

test('Logic Duel scores an instant correct answer once and applies a wrong penalty', () => {
  jest.spyOn(Math,'random').mockReturnValue(.9);
  render(<LogicDuel/>);
  click('Start game');
  fireEvent.keyDown(window,{key:'3'});
  fireEvent.keyDown(window,{key:'3'});
  expect(screen.getByText('Score 150')).toBeInTheDocument();
  advance(1100);
  fireEvent.keyDown(window,{key:'1'});
  expect(screen.getByText('Score 100')).toBeInTheDocument();
});
