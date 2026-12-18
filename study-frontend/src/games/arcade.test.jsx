import SequenceSprint from './SequenceSprint';
import { MatchingPairs } from './NewGames';
import { act, fireEvent, render, screen } from '@testing-library/react';
import AnswerRush from '../AnswerRush';
import { api } from '../api/client';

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
