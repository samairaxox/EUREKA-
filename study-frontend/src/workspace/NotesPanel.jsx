import { useEffect, useState } from 'react';
import { errorMessage } from '../api/client';
import { notesApi } from '../api/workspace';
import NoteEditor, { COLORS } from './NoteEditor';

function NotePreview({ note, open, change, busy }) {
  // The workspace API serializes naive UTC timestamps.
  const date = note.updated_at && new Date(/[zZ]|[+-]\d\d:\d\d$/.test(note.updated_at) ? note.updated_at : note.updated_at + 'Z');
  return <li style={{ '--paper': COLORS.find(c => c.id === note.color)?.hex || COLORS[0].hex }}>
    <button className="desk-open" onClick={open} disabled={busy}>
      {date && <small>Edited {date.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}</small>}
      <strong>{note.title}</strong>
      <span>{note.body || 'No text yet'}</span>
    </button>
    <footer className="desk-row">
      <button disabled={busy} onClick={() => change(note)}>{note.archived ? 'Restore' : 'Archive'}</button>
      <button disabled={busy} className="desk-danger" onClick={() => change(note,true)}>Delete</button>
    </footer>
  </li>;
}

export default function NotesPanel() {
  const [notes,setNotes] = useState(null);
  const [archived,setArchived] = useState(false);
  const [query,setQuery] = useState('');
  const [editing,setEditing] = useState(null);
  const [retry,setRetry] = useState(0);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');

  useEffect(() => {
    let live = true;
    setNotes(null);
    setError('');
    notesApi.list(archived).then(rows => {
      if (live) setNotes(rows);
    }).catch(err => {
      if (live) setError(errorMessage(err,'Could not load notes.'));
    });
    return () => { live = false; };
  }, [archived,retry]);

  const change = async (note, remove = false) => {
    if (busy || (remove && !window.confirm('Permanently delete “' + note.title + '”?'))) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (remove) await notesApi.remove(note.id);
      else await notesApi.update(note.id,{archived:!archived});
      setNotes(rows => rows.filter(row => row.id !== note.id));
      setNotice(remove ? 'Note deleted.' : archived ? 'Note restored.' : 'Note archived.');
    } catch (err) {
      setError(errorMessage(err,'Could not update the note. Please try again.'));
    } finally { setBusy(false); }
  };
  const visible = notes?.filter(n => (n.title + ' ' + n.body).toLowerCase().includes(query.trim().toLowerCase()));
  return <section aria-label="Notebook">
    <header className="desk-row"><h2>The Notebook</h2>
      <button className="desk-primary" disabled={busy || !notes} onClick={() => setEditing('new')}>New note</button>
    </header>
    <div className="desk-row">
      <input type="search" aria-label="Search notes" placeholder="Search titles and text" value={query} onChange={e => setQuery(e.target.value)}/>
      <button disabled={busy} aria-pressed={archived} onClick={() => { setArchived(!archived); setQuery(''); setNotice(''); }}>
        {archived ? 'Show active' : 'Show archived'}
      </button>
    </div>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error} {!notes && <button onClick={() => setRetry(n => n+1)}>Retry</button>}</p>}
    {!notes && !error && <p role="status">Loading notes…</p>}
    {visible?.length === 0 && <p className="desk-empty">{query ? 'No matching notes.' : archived ? 'No archived notes.' : 'Start your notebook with a question or an idea.'}</p>}
    <ul className="desk-notes">{visible?.map(note =>
      <NotePreview key={note.id} note={note} busy={busy} open={() => setEditing(note)} change={change}/>
    )}</ul>
    {editing && <NoteEditor note={editing === 'new' ? null : editing} onCancel={() => setEditing(null)}
      onSaved={saved => {
        setEditing(null);
        setNotice('Note saved.');
        setError('');
        setQuery('');
        setArchived(saved.archived);
        setNotes(rows => [saved, ...rows.filter(n => n.id !== saved.id)]);
      }}/>}
  </section>;
}
