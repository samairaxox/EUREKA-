import { useEffect, useState } from 'react';
import { errorMessage } from '../api/client';
import { checklistsApi } from '../api/workspace';
import { COLORS } from './NoteEditor';

function ChecklistCard({ checklist, onChanged, onError }) {
  const [newItem, setNewItem] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const colorHex = COLORS.find(c => c.id === checklist.color)?.hex || COLORS[1].hex;
  const { progress } = checklist;

  const run = async (fn, fallback) => {
    if (busy) return;
    setBusy(true);
    try {
      onChanged(await fn());
    } catch (err) {
      onError(errorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const addItem = event => {
    event.preventDefault();
    if (!newItem.trim()) return;
    run(() => checklistsApi.addItem(checklist.id, newItem.trim()).then(c => { setNewItem(''); return c; }), 'The item could not be added.');
  };

  const toggle = (item, done) => run(() => checklistsApi.updateItem(checklist.id, item.id, { done }), 'The item could not be updated.');
  const saveEdit = item => {
    if (!editText.trim()) return;
    run(() => checklistsApi.updateItem(checklist.id, item.id, { text: editText.trim() }).then(c => { setEditingId(null); return c; }), 'The item could not be saved.');
  };
  const removeItem = item => run(() => checklistsApi.removeItem(checklist.id, item.id), 'The item could not be removed.');
  const deleteList = () => {
    if (!window.confirm(`Delete the checklist “${checklist.title}”?`)) return;
    run(async () => { await checklistsApi.remove(checklist.id); return null; }, 'Could not delete the list.');
  };

  return (
    <article className="desk-list" style={{ "--list": colorHex }} aria-label={`Checklist: ${checklist.title}`}>
      <header className="desk-row">
        <h3>{checklist.title}</h3>
        <button type="button" className="desk-danger" disabled={busy} onClick={deleteList}>Delete</button>
      </header>
      <div className="desk-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={progress.percent} aria-label={`${progress.done} of ${progress.total} done`}>
        <span style={{ width: `${progress.percent}%` }} />
      </div>
      <p role="status">{progress.done} of {progress.total} done · {progress.total && progress.done === progress.total ? 'All done!' : (progress.total - progress.done) + ' remaining'}</p>

      <ul className="desk-tasks">
        {checklist.items.map(item => (
          <li key={item.id} className="desk-task">
            {editingId === item.id ? (
              <form className="desk-row" onSubmit={e => { e.preventDefault(); saveEdit(item); }}>
                <input disabled={busy} value={editText} maxLength={300} onChange={e => setEditText(e.target.value)} aria-label="Item text" autoFocus />
                <button type="submit"  disabled={busy}>Save</button>
                <button type="button"  disabled={busy} onClick={() => setEditingId(null)}>Cancel</button>
              </form>
            ) : (
              <>
                <label className={`desk-check${item.done ? ' is-checked' : ''}`}>
                  <input type="checkbox" checked={item.done} onChange={event => toggle(item, event.target.checked)} disabled={busy} />
                  <span className="desk-check-label">{item.text}</span>
                </label>
                <span className="desk-row">
                  <button type="button"  disabled={busy || editingId !== null} onClick={() => { setEditingId(item.id); setEditText(item.text); }}>Edit</button>
                  <button type="button" className="desk-danger" disabled={busy} onClick={() => removeItem(item)}>Remove</button>
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
      {checklist.items.length === 0 && <p className="desk-empty">No items yet.</p>}

      <form className="desk-row" onSubmit={addItem}>
        <input disabled={busy} value={newItem} maxLength={300} placeholder="Add an item" aria-label="New checklist item"
          onChange={e => setNewItem(e.target.value)} />
        <button type="submit"  disabled={busy || !newItem.trim()}>Add</button>
      </form>
    </article>
  );
}

export default function ChecklistsPanel() {
  const [lists, setLists] = useState(null);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');

  const [creating,setCreating] = useState(false);
  const [retry,setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    setError('');
    checklistsApi.list().then(rows => {
      if (live) setLists(rows);
    }).catch(err => {
      if (live) setError(errorMessage(err,'Could not load checklists.'));
    });
    return () => { live = false; };
  }, [retry]);

  const create = async event => {
    event.preventDefault();
    if (creating || !title.trim() || !lists) return;
    setCreating(true);
    setError('');
    try {
      const saved = await checklistsApi.create({title:title.trim()});
      setLists(rows => [saved,...rows]);
      setTitle('');
    } catch (err) {
      setError(errorMessage(err,'Could not create the checklist.'));
    } finally { setCreating(false); }
  };

  return <section aria-label="Checklists" id="desk-tasks">
    <header className="desk-row"><h2>To-Do Desk</h2><span aria-hidden="true">✓</span></header>
    <form className="desk-row" onSubmit={create}>
      <input value={title} maxLength={120} placeholder="New checklist title" aria-label="New checklist title"
        disabled={creating} onChange={e => setTitle(e.target.value)}/>
      <button className="desk-primary" disabled={creating || !title.trim() || !lists}>Create checklist</button>
    </form>
    {error && <p role="alert">{error} {!lists && <button onClick={() => setRetry(n => n+1)}>Retry</button>}</p>}
    {!lists && !error && <p role="status">Loading checklists…</p>}
    {lists?.length === 0 && <p className="desk-empty">Create a list, then add your first task.</p>}
    {lists?.map(list => <ChecklistCard key={list.id} checklist={list} onError={setError}
      onChanged={saved => {
        setError('');
        setLists(rows => saved ? rows.map(row => row.id === list.id ? saved : row) : rows.filter(row => row.id !== list.id));
      }}/>)}
  </section>;
}
