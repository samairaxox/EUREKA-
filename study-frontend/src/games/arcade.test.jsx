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
