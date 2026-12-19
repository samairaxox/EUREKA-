import TriviaBlast from '../TriviaBlast';
import { profileApi } from '../api/auth';
import LogicDuel from './LogicDuel';
import SequenceSprint from './SequenceSprint';
import { DigitalEscape, MatchingPairs, CategorizationSort } from './NewGames';
import { act, fireEvent, render, screen } from '@testing-library/react';
import AnswerRush, { buildRushRun } from '../AnswerRush';
import { buildRun } from './logicEngine';
import { PAIR_PACKS, SORT_PACKS } from './bank/pairs';
import { buildDeck } from './NewGames';
import { drawPairs } from './bank/pairs';
import { DAILY_QUESTION_COUNT } from '../TriviaBlast';

jest.mock('../api/auth', () => ({ profileApi: { recordQuizResult: jest.fn().mockResolvedValue({}) } }));
jest.mock('../progress/ProgressContext', () => ({ useProgress: () => ({ refresh: jest.fn() }) }));
beforeEach(() => { jest.useFakeTimers(); localStorage.clear(); });
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });
const advance = ms => act(() => jest.advanceTimersByTime(ms));
const click = name => fireEvent.click(screen.getByRole('button', { name }));

test('Rush builds an offline run for the chosen subject, locks a catch and times out without CSS animation', () => {
  jest.spyOn(Math,'random').mockReturnValue(0);
  const first = buildRushRun('Mathematics', () => 0)[0];
  render(<AnswerRush/>);
  fireEvent.change(screen.getByLabelText('Choose a subject'), {target:{value:'Mathematics'}});
  click(/Start Game/);
  expect(screen.getByText(first.question)).toBeInTheDocument();
  const bubble = screen.getByText(first.answer).closest('button');
  fireEvent.click(bubble);
  fireEvent.click(bubble);
  advance(420);
  advance(8000);
  advance(420);
  expect(screen.getByText(/hit the ground/)).toBeInTheDocument();
  expect(screen.getByText('10')).toBeInTheDocument();
});

test('Rush runs have 12 distinct questions with four options and differ between plays', () => {
  const run = buildRushRun('Mixed');
  expect(run).toHaveLength(12);
  expect(new Set(run.map(q => q.question)).size).toBe(12);
  run.forEach(q => { expect(q.options).toHaveLength(4); expect(q.options).toContain(q.answer); });
  const again = buildRushRun('Mixed');
  expect(again.map(q => q.question)).not.toEqual(run.map(q => q.question));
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

test('matching deals eight pairs, locks two wrong cards for 850ms and stops the clock after the last pair', () => {
  jest.spyOn(Math,'random').mockReturnValue(0);
  render(<MatchingPairs/>);
  click('Start game');
  expect(screen.getAllByRole('button',{name:/Face-down card/})).toHaveLength(16);
  const deck = buildDeck(drawPairs(PAIR_PACKS.Science, 8, () => 0), () => 0);
  expect(deck).toHaveLength(16);
  const flip = n => click('Face-down card ' + n);
  flip(1); flip(3); flip(4);
  expect(screen.getAllByRole('button',{pressed:true})).toHaveLength(2);
  advance(850);
  for (let n = 1; n <= 16; n += 2) {
    const a = deck[n - 1], b = deck.findIndex((c, i) => i !== n - 1 && c.pair === a.pair);
    flip(n); flip(b + 1);
  }
  expect(screen.getByText(/All 8 pairs found/)).toBeInTheDocument();
  advance(3000);
  click('Play again');
  expect(screen.getByText(/0 moves/)).toBeInTheDocument();
});

test('Logic Duel locks answers and completes after twelve timeouts without negative scores', () => {
  render(<LogicDuel/>);
  click('Start game');
  for(let i=0;i<12;i++) {
    advance(45000);
    fireEvent.keyDown(window,{key:'1'});
    expect(screen.getByText(/Time is up/)).toBeInTheDocument();
    advance(3500);
  }
  expect(screen.getByText('12')).toBeInTheDocument();
  click('Play again');
  expect(screen.getByText('Question 1 of 12')).toBeInTheDocument();
});

test('sorting deals twelve cards, ignores the second click of a double click and scores every correct bin', () => {
  jest.spyOn(Math,'random').mockReturnValue(.9);
  render(<CategorizationSort/>);
  click('Start game');
  const pack = SORT_PACKS['Living things'];
  const cardLabel = () => document.querySelector('.ac-sample').textContent.replace('Unsorted','');
  const binFor = label => pack.bins[pack.cards.find(([name]) => name === label)[1]];
  const first = screen.getByRole('button',{name:'Place in ' + binFor(cardLabel())});
  fireEvent.click(first,{detail:1});
  fireEvent.click(first,{detail:2});
  expect(screen.getByText('Card 2 of 12')).toBeInTheDocument();
  for (let i = 1; i < 12; i++) click('Place in ' + binFor(cardLabel()));
  expect(screen.getByText('12 / 12')).toBeInTheDocument();
  click('Play again');
  expect(screen.getByText('Correct 0')).toBeInTheDocument();
});

test('a three-bin sorting pack shows all three bins and scores wrong picks', () => {
  render(<CategorizationSort/>);
  fireEvent.change(screen.getByRole('combobox'),{target:{value:'States of matter'}});
  click('Start game');
  ['Solid','Liquid','Gas'].forEach(bin => expect(screen.getByRole('button',{name:'Place in ' + bin})).toBeInTheDocument());
  for (let i = 0; i < 12; i++) click('Place in Solid');
  expect(screen.getByText(/Sorting complete/)).toBeInTheDocument();
});

test('archive has five rooms, rejects a wrong code, charges for a hint, saves 48 of 50 and resets', () => {
  jest.spyOn(Math,'random').mockReturnValue(0);
  render(<DigitalEscape/>);
  click('Start game');
  const unlock = code => {
    fireEvent.change(screen.getByRole('textbox'),{target:{value:code}});
    click('Unlock');
  };
  expect(screen.getByText('Room 1 of 5')).toBeInTheDocument();
  unlock('1');
  expect(screen.getByText(/Still locked/)).toBeInTheDocument();
  click(/Reveal a hint/);
  unlock('12');
  expect(screen.getByText('Score 8')).toBeInTheDocument();
  unlock(' The Pacific ');
  unlock('2');
  unlock('42');
  unlock('38');
  expect(screen.getByText('48 / 50')).toBeInTheDocument();
  expect(localStorage.getItem('eureka.best.digital-escape')).toBe('48');
  click('Play again');
  expect(screen.getByText('Score 0')).toBeInTheDocument();
});

test('daily quiz times out, submits only once, then stays complete on remount', () => {
  profileApi.recordQuizResult.mockResolvedValue({});
  const { unmount } = render(<TriviaBlast/>);
  click(/Play today/);
  for (let i=0;i<12;i++) advance(1000);
  expect(screen.getByText(/Time is up/)).toBeInTheDocument();
  advance(850);
  for (let i=1;i<DAILY_QUESTION_COUNT;i++) {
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
  const run = buildRun(() => .9);
  render(<LogicDuel/>);
  click('Start game');
  fireEvent.keyDown(window,{key:String(run[0].answer + 1)});
  fireEvent.keyDown(window,{key:String(run[0].answer + 1)});
  expect(screen.getByText('Score 150')).toBeInTheDocument();
  expect(screen.getByText(run[0].explain)).toBeInTheDocument();
  advance(3500);
  const wrong = (run[1].answer + 1) % run[1].options.length;
  fireEvent.keyDown(window,{key:String(wrong + 1)});
  expect(screen.getByText('Score 100')).toBeInTheDocument();
});
