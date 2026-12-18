import { useEffect, useRef, useState } from 'react';
import { errorMessage } from '../api/client';
import { notesApi } from '../api/workspace';

export const COLORS = [
  { id: 'lavender', label: 'Lavender', hex: '#E9E4F7' },
  { id: 'butter', label: 'Butter', hex: '#F7EBB8' },
  { id: 'blush', label: 'Blush', hex: '#EDCFCB' },
  { id: 'powder', label: 'Powder blue', hex: '#DCE6F8' },
  { id: 'sage', label: 'Sage', hex: '#DDEBD9' },
];

export default function NoteEditor({ note, onSaved, onCancel }) {
  const [title, setTitle] = useState(note?.title || '');
  const [body, setBody] = useState(note?.body || '');
  const [color, setColor] = useState(note?.color || 'lavender');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const dialog = useRef(null);
  const dirty = title !== (note?.title || '') || body !== (note?.body || '') || color !== (note?.color || 'lavender');
  useEffect(() => {
    const el = dialog.current;
    if (el.showModal) el.showModal();
    else el.open = true;
    return () => el.close?.();
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = e => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const cancel = () => {
    if (!saving && (!dirty || window.confirm('Discard your unsaved changes?'))) onCancel();
  };

  const save = async event => {
    event.preventDefault();
    if (saving) return;
    if (!title.trim()) {
      setError('Give your note a title.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = { title: title.trim(), body, color };
      const saved = note ? await notesApi.update(note.id, payload) : await notesApi.create(payload);
      onSaved(saved);
    } catch (err) {
      setError(errorMessage(err, 'The note could not be saved. Your text is still here; try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog className="desk-editor" ref={dialog} aria-labelledby="edit-title" onCancel={e => { e.preventDefault(); cancel(); }}>
    <form onSubmit={save} style={{ background: COLORS.find(c => c.id === color)?.hex }}>
      <h2 id="edit-title">{note ? "Edit note" : "New note"}</h2>
      <fieldset disabled={saving}><label>
        <span>Title</span>
        <input value={title} maxLength={120} onChange={e => setTitle(e.target.value)} required />
      </label>
      <label >
        <span>Note</span>
        <textarea rows={10} value={body} maxLength={20000} onChange={e => setBody(e.target.value)} />
      </label>
      <div className="desk-row" role="group" aria-label="Note colour">
        {COLORS.map(c => (
          <button key={c.id} type="button" aria-pressed={color === c.id} aria-label={c.label}
            className="desk-swatch" style={{ background: c.hex }}
            onClick={() => setColor(c.id)} />
        ))}
      </div>
      </fieldset>
      <p role="status">{saving ? "Saving…" : dirty ? "Unsaved changes" : "No changes"} · {body.length.toLocaleString()} / 20,000</p>
      {error && <p className="error-msg" role="alert">{error}</p>}
      <div className="desk-row">
        <button type="submit" className="desk-primary" disabled={saving}>{saving ? 'Saving…' : 'Save note'}</button>
        <button type="button" disabled={saving} onClick={cancel}>Cancel</button>
      </div>
    </form></dialog>
  );
}
