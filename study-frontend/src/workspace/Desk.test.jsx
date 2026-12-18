import { ChecklistsCard } from '../components/WorkspaceCards';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { notesApi, checklistsApi } from '../api/workspace';
import { useAuth } from '../auth/AuthContext';
import Workspace from './Workspace';

jest.mock('../auth/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../api/workspace', () => ({
  notesApi:{list:jest.fn(),create:jest.fn(),update:jest.fn(),remove:jest.fn()},
  checklistsApi:{list:jest.fn(),create:jest.fn(),updateItem:jest.fn(),removeItem:jest.fn(),addItem:jest.fn(),remove:jest.fn()}
}));
beforeEach(() => {
  useAuth.mockReturnValue({user:{id:1}});
  notesApi.list.mockResolvedValue([]);
  checklistsApi.list.mockResolvedValue([]);
});
afterEach(() => jest.restoreAllMocks());
const click = name => fireEvent.click(screen.getByRole('button',{name}));
const fill = (label,value) => fireEvent.change(screen.getByLabelText(label),{target:{value}});
const note = {id:1,title:'Genetics',body:'DNA\n'.repeat(4900),color:'sage',archived:false};

test('long note survives a failed manual save, retry, edit and confirmed deletion', async () => {
  notesApi.create.mockRejectedValueOnce(new Error()).mockResolvedValue(note);
  notesApi.update.mockResolvedValue({...note,title:'Cells'});
  notesApi.remove.mockResolvedValue({});
  render(<Workspace/>);
  await screen.findByText(/Start your notebook/);
  click('New note');
  fill('Title',note.title);
  fill('Note',note.body);
  click('Sage');
  click('Save note');
  await screen.findByRole('alert');
  expect(screen.getByLabelText('Note')).toHaveValue(note.body);
  click('Save note');
  await screen.findByText('Genetics');
  click(/Genetics/);
  fill('Title','Cells');
  click('Save note');
  await screen.findByText('Cells');
  jest.spyOn(window,'confirm').mockReturnValueOnce(false).mockReturnValue(true);
  click('Delete');
  expect(notesApi.remove).not.toHaveBeenCalled();
  click('Delete');
  await waitFor(() => expect(screen.queryByText('Cells')).not.toBeInTheDocument());
});

test('account switch removes the previous notebook and editor',async () => {
  notesApi.list.mockResolvedValueOnce([note]);
  const view=render(<Workspace/>);
  await screen.findByText('Genetics');
  click(/Genetics/);
  useAuth.mockReturnValue({user:{id:2}});
  view.rerender(<Workspace/>);
  await screen.findByText(/Start your notebook/);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.queryByText('Genetics')).not.toBeInTheDocument();
});

test('checklist changes are confirmed by the API and reflected after returning home', async () => {
  const list = {id:3,title:'Biology',items:[],progress:{done:0,total:0,percent:0}};
  const task = {id:4,text:'Read',done:false};
  const one = {...list,items:[task],progress:{done:0,total:1,percent:0}};
  const done = {...one,items:[{...task,done:true}],progress:{done:1,total:1,percent:100}};
  checklistsApi.create.mockResolvedValue(list);
  checklistsApi.addItem.mockResolvedValue(one);
  checklistsApi.updateItem.mockRejectedValueOnce(new Error()).mockResolvedValueOnce(done)
    .mockResolvedValue({...done,items:[{...task,done:true,text:'Review'}]});
  checklistsApi.removeItem.mockResolvedValue(list);
  checklistsApi.remove.mockResolvedValue({});
  const view=render(<Workspace/>);
  await screen.findByText(/Create a list/);
  fill('New checklist title','Biology');
  click('Create checklist');
  await screen.findByText('Biology');
  fill('New checklist item','Read');
  click('Add'); click('Add');
  expect(checklistsApi.addItem).toHaveBeenCalledTimes(1);
  const box=await screen.findByRole('checkbox');
  fireEvent.click(box);
  await screen.findByRole('alert');
  expect(box).not.toBeChecked();
  fireEvent.click(box);
  await screen.findByText(/All done/);
  click('Edit'); fill('Item text','Review'); click('Save');
  await screen.findByText('Review');
  checklistsApi.list.mockResolvedValue([done]);
  view.rerender(<ChecklistsCard/>);
  await screen.findByText('1 of 1 done');
  view.rerender(<Workspace/>);
  await screen.findByText('Read');
  click('Remove');
  await screen.findByText('No items yet.');
  jest.spyOn(window,'confirm').mockReturnValue(true);
  click('Delete');
  await screen.findByText(/Create a list/);
});

test('archive search ignores late active-list responses and restore uses the selected record',async () => {
  let finish;
  notesApi.list.mockReturnValueOnce(new Promise(resolve => {finish=resolve;}))
    .mockResolvedValueOnce([{...note,archived:true,body:'Mendel'}]);
  notesApi.update.mockResolvedValue(note);
  render(<Workspace/>);
  click('Show archived');
  await screen.findByText('Genetics');
  await act(async () => finish([]));
  fill('Search notes','seed');
  expect(screen.getByText('No matching notes.')).toBeInTheDocument();
  fill('Search notes','mendel');
  click('Restore');
  await screen.findByText('Note restored.');
  expect(notesApi.update).toHaveBeenCalledWith(1,{archived:false});
});

test('checklist results from a signed-out account never appear on the next desk',async () => {
  let finish;
  checklistsApi.list.mockReturnValueOnce(new Promise(resolve => {finish=resolve;}));
  const view=render(<Workspace/>);
  useAuth.mockReturnValue({user:{id:2}});
  view.rerender(<Workspace/>);
  await screen.findByText(/Create a list/);
  await act(async () => finish([{id:1,title:'Private list',progress:{total:0,done:0,percent:0},items:[]}]));
  expect(screen.queryByText('Private list')).not.toBeInTheDocument();
});
