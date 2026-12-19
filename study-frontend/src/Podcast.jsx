import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from './api/client';
import { markTodayAsStudied } from './streak';
import { useAuth } from './auth/AuthContext';
import { StudyError, StudyFeedback, StudyHeader, StudyPanel } from './components/StudyWorkspace';
import RadioArtwork from './components/RadioArtwork';
import usePodcastPlayer, { formatRadioTime } from './hooks/usePodcastPlayer';
import './Podcast.css';

const FORMATS = ['Deep Dive', 'Quick Revision', 'Exam Preparation', 'Beginner Friendly'];
const DURATIONS = ['Short', 'Standard', 'Detailed'];
const LANGUAGES = ['English', 'Hindi', 'Hinglish'];

function EpisodePlayer({ player }) {
  const { episode, audioUrl, playing, position, activeLine } = player;
  const [speed, setSpeed] = useState('1');
  const [volume, setVolume] = useState('0.85');
  if (!episode) return null;
  const lines = episode.dialogue || [];
  const chapters = [];
  lines.forEach(line => {
    if (line.chapter && Number.isFinite(line.start_seconds) && !chapters.some(([name]) => name === line.chapter))
      chapters.push([line.chapter, line.start_seconds]);
  });
  return <>
    <section className="radio-player" aria-label="EUREKA Radio player">
      <div className="radio-player-top"><RadioArtwork/><div><p className="radio-kicker">EUREKA Radio · Episode</p>
        <h2>{episode.title}</h2><p>{episode.description}</p></div></div>
      {audioUrl && <div className="radio-timeline">
        <label className="sw-label" htmlFor="radio-seek">Playback position</label>
        <input id="radio-seek" type="range" min="0" max={position.total || 0} step=".1" value={Math.min(position.current, position.total || 0)}
          onChange={e => player.seekTo(Number(e.target.value))}/>
        <div><span>{formatRadioTime(position.current)}</span><span>{formatRadioTime(position.total)}</span></div>
      </div>}
      {!audioUrl && <p className="radio-fallback">Browser speech · segment playback</p>}
      {audioUrl && <audio ref={player.audioRef} src={audioUrl} preload="metadata" onLoadedMetadata={event => {
        player.onMetadata(event); event.currentTarget.playbackRate = Number(speed); event.currentTarget.volume = Number(volume);
      }}
        onTimeUpdate={player.onTimeUpdate} onPlay={player.onPlay} onPause={player.onPause} onEnded={player.onEnded} onError={player.audioFailed}/>}
      <div className="radio-controls">
        <button type="button" className="radio-play" disabled={player.opening} onClick={player.toggle}>{playing ? 'Ⅱ Pause' : '▶ Play'}</button>
        {audioUrl && <>
          <button type="button" onClick={() => player.seekTo(position.current - 15)} aria-label="Back 15 seconds">↶ 15s</button>
          <button type="button" onClick={() => player.seekTo(position.current + 15)} aria-label="Forward 15 seconds">↷ 15s</button>
          <label>Speed <select value={speed} onChange={e => { setSpeed(e.target.value); if (player.audioRef.current) player.audioRef.current.playbackRate = Number(e.target.value); }}>
            {[.75,1,1.25,1.5,1.75,2].map(n => <option key={n} value={n}>{n}×</option>)}</select></label>
          <label>Volume <input type="range" min="0" max="1" step=".05" value={volume} onChange={e => {
            setVolume(e.target.value); if (player.audioRef.current) player.audioRef.current.volume = Number(e.target.value);
          }}/></label>
          <a href={audioUrl} download={(episode.title || 'eureka-radio').replace(/[^a-z0-9-]/gi, '-') + '.mp3'}>Download MP3</a>
        </>}
      </div>
      <p className="radio-status" role="status">{playing ? 'Playing' : 'Paused'}</p>
      {chapters.length > 0 && audioUrl && <details className="radio-chapters"><summary>Chapters</summary>
        {chapters.map(([name, time]) => <button type="button" key={name} onClick={() => player.seekTo(time)}>{name} · {formatRadioTime(time)}</button>)}</details>}
    </section>
    <section className="radio-transcript" aria-label="Episode transcript">
      <h2>Transcript</h2><p className="sw-help">Follow the conversation at your own pace.</p>
      <div className="radio-lines">{lines.map((line, index) => <article key={index} className={'radio-line ' + (line.speaker === 'HOST_A' ? 'host-a' : 'host-b') + (index === activeLine ? ' is-active' : '')}
        aria-current={index === activeLine ? 'true' : undefined}>
        <div><strong>{line.speaker === 'HOST_A' ? 'Alex' : 'Jordan'}</strong>
          {Number.isFinite(line.start_seconds) && (audioUrl
            ? <button type="button" onClick={() => player.seekTo(line.start_seconds)} aria-label={'Seek to ' + formatRadioTime(line.start_seconds)}>{formatRadioTime(line.start_seconds)}</button>
            : <span>{formatRadioTime(line.start_seconds)}</span>)}</div><p>{line.text}</p>
      </article>)}</div>
    </section>
    {episode.takeaways?.length > 0 && <StudyPanel title="Key takeaways"><ul>{episode.takeaways.map((item, i) => <li key={i}>{item}</li>)}</ul></StudyPanel>}
  </>;
}

export default function Podcast() {
  const { user } = useAuth();
  const player = usePodcastPlayer(user?.id);
  const [notes, setNotes] = useState(''), [files, setFiles] = useState([]);
  const [format, setFormat] = useState(FORMATS[0]), [duration, setDuration] = useState(DURATIONS[0]);
  const [language, setLanguage] = useState(LANGUAGES[0]), [instructions, setInstructions] = useState('');
  const [stage, setStage] = useState(''), [error, setError] = useState('');
  const fileRef = useRef(null), busy = useRef(false), request = useRef(0);
  useEffect(() => { markTodayAsStudied(); }, []);
  useEffect(() => {
    const generation = request;
    busy.current = false; setStage(''); setError(''); setNotes(''); setFiles([]); setInstructions('');
    return () => { generation.current++; };
  }, [user?.id]);
  async function generate(event) {
    event.preventDefault();
    if (busy.current) return;
    const pdfs = files.filter(f => /\.pdf$/i.test(f.name)), others = files.filter(f => !/\.pdf$/i.test(f.name));
    if ((!files.length && notes.trim().length < 40) || notes.trim().length > 180000) {
      setError('Add at least 40 characters of notes or attach a supported file. Notes can contain up to 180,000 characters.'); return;
    }
    busy.current = true; const token = ++request.current; setError(''); setStage('Reading source files…');
    try {
      let text = notes.trim();
      if (others.length) {
        const data = new FormData(); others.forEach(file => data.append('files', file));
        const extracted = await api.post('/podcast/extract', data, { timeout: 180000 });
        if (token !== request.current) return;
        for (const doc of extracted.data.documents || []) if (doc.text?.trim()) text += (text ? '\n\n' : '') + '[Source: ' + doc.filename + ']\n' + doc.text;
      }
      const ids = [];
      for (const file of pdfs) {
        const data = new FormData(); data.append('file', file);
        const indexed = await api.post('/rag/upload', data, { timeout: 600000 });
        if (token !== request.current) return;
        if (!indexed.data?.session_id) throw new Error('The PDF index could not be created.');
        ids.push(indexed.data.session_id);
      }
      if (!ids.length && text.length < 40) throw new Error('Add at least 40 characters of readable study material.');
      if (text.length > 180000) throw new Error('The source text exceeds the 180,000-character limit.');
      setStage('Writing and recording your episode…');
      const options = { format, duration, language, instructions: instructions.trim() };
      const response = ids.length
        ? await api.post('/rag/podcast', { ...options, session_ids: ids, text }, { timeout: 900000 })
        : await api.post('/podcast', { ...options, text }, { timeout: 900000 });
      if (token !== request.current) return;
      if (!Array.isArray(response.data?.dialogue) || !response.data.dialogue.length) throw new Error('The episode response was incomplete. Please retry.');
      await player.selectEpisode({ ...response.data, saved_at: new Date().toISOString(), resume_seconds: 0 }, { save: true });
      if (response.data.audio_warning) setError(response.data.audio_warning);
    } catch (err) {
      if (token === request.current) setError(err.response ? errorMessage(err, 'Could not create the podcast.') : err.message || 'Could not create the podcast.');
    } finally { if (token === request.current) { busy.current = false; setStage(''); } }
  }
  function selectFiles(event) {
    const selected = Array.from(event.target.files || []); event.target.value = '';
    if (selected.some(file => !/\.(pdf|txt|docx|pptx|png|jpe?g|webp)$/i.test(file.name))) {
      setError('Add PDF, Word, PowerPoint, text, PNG, JPEG, or WebP files.'); return;
    }
    if (files.length + selected.length > 8) { setError('Choose up to 8 source files.'); return; }
    setError(''); setFiles(old => [...old, ...selected]);
  }
  return <div className="study-workspace radio-workspace">
    <StudyHeader name="AI Podcasts" title="EUREKA Radio." description="Turn study material into a two-host conversation."/>
    <div className="radio-layout">
      <StudyPanel title="Create an episode" eyebrow="Studio desk">
        <form className="radio-form" onSubmit={generate}>
          <label className="sw-label" htmlFor="radio-notes">Your study material</label>
          <textarea id="radio-notes" value={notes} maxLength={180000} disabled={!!stage} onChange={e => setNotes(e.target.value)} placeholder="Paste notes or a lecture outline…"/>
          <div className="radio-files"><button className="sw-secondary" type="button" disabled={!!stage} onClick={() => fileRef.current?.click()}>Add source files</button>
            <input ref={fileRef} type="file" hidden multiple accept=".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg,.webp" onChange={selectFiles}/>
            <small>PDF, documents or images · up to 8</small></div>
          {files.length > 0 && <ul>{files.map((file, i) => <li key={i}>{file.name} <button type="button" disabled={!!stage}
            aria-label={'Remove ' + file.name} onClick={() => setFiles(old => old.filter((_, n) => i !== n))}>×</button></li>)}</ul>}
          <div className="radio-settings">{[[format, setFormat, FORMATS, 'Format'], [duration, setDuration, DURATIONS, 'Length'],
            [language, setLanguage, LANGUAGES, 'Language']].map(([value, setter, options, label]) => <label key={label}>
            <span className="sw-label">{label}</span><select value={value} disabled={!!stage} onChange={e => setter(e.target.value)}>
              {options.map(option => <option key={option}>{option}</option>)}</select></label>)}</div>
          <label className="sw-label" htmlFor="radio-instructions">Host focus · optional</label>
          <input id="radio-instructions" value={instructions} maxLength={1200} disabled={!!stage} onChange={e => setInstructions(e.target.value)}/>
          <StudyError>{error}</StudyError>
          <button className="sw-primary" disabled={!!stage || (!notes.trim() && !files.length)}>{stage || 'Generate Podcast →'}</button>
          {stage && <StudyFeedback state="loading" title={stage}/>}
        </form>
      </StudyPanel>
      <div className="radio-listening">
        <StudyError>{player.error}</StudyError>
        {player.opening && <StudyFeedback state="loading" title="Loading episode audio…"/>}
        {player.episode ? <EpisodePlayer key={player.episode.audio_id || player.episode.title} player={player}/>
          : <StudyPanel className="radio-empty"><RadioArtwork/><StudyFeedback title="Your listening space">Generate an episode to listen and follow the transcript.</StudyFeedback></StudyPanel>}
        <section className="radio-library" aria-label="Podcast library">
          <h2>Saved episodes</h2>
          {!player.library.length && <p>No saved episodes yet.</p>}
          {player.library.map(item => <article className="radio-library-item" key={item.audio_id}>
            <RadioArtwork/><div><strong>{item.title}</strong><small>{Number(item.duration_seconds) > 0 ? formatRadioTime(item.duration_seconds) + ' · ' : ''}
              {item.saved_at ? new Date(item.saved_at).toLocaleDateString() : 'Date unavailable'} · Audio may expire</small>
              {item.topic && <small>Topic · {item.topic}</small>}</div>
            <button type="button" className="sw-secondary" onClick={() => player.selectEpisode(item)}>Open</button>
            <button type="button" className="sw-secondary" aria-label={'Remove ' + item.title} onClick={() => player.remove(item.audio_id)}>Remove</button>
          </article>)}
        </section>
      </div>
    </div>
  </div>;
}
