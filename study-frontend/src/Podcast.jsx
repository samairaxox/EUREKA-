import { useEffect, useMemo, useRef, useState } from 'react';
import { api, errorMessage } from './api/client';
import { markTodayAsStudied } from './streak';
import { useAuth } from './auth/AuthContext';
import './Podcast.css';

const LIBRARY_KEY = 'eureka:podcast-library:v1';
const FORMATS = ['Deep Dive', 'Quick Revision', 'Exam Preparation', 'Beginner Friendly'];
const DURATIONS = ['Short', 'Standard', 'Detailed'];
const LANGUAGES = ['English', 'Hindi', 'Hinglish'];

function readLibrary(key) {
  try {
    const items = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(items) ? items.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  return `${mins}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

export default function Podcast() {
  const { user } = useAuth();
  const libraryKey = `${LIBRARY_KEY}:${user?.id || 'guest'}`;
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState([]);
  const [format, setFormat] = useState(FORMATS[0]);
  const [duration, setDuration] = useState(DURATIONS[0]);
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const [instructions, setInstructions] = useState('');
  const [episode, setEpisode] = useState(null);
  const [library, setLibrary] = useState(() => readLibrary(libraryKey));
  const [audioUrl, setAudioUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [playback, setPlayback] = useState({ current: 0, total: 0 });
  const audioRef = useRef(null);
  const fileRef = useRef(null);
  const pendingSeekRef = useRef(null);
  const objectUrlRef = useRef('');
  const speechRef = useRef(null);
  const speechIndexRef = useRef(0);

  useEffect(() => { markTodayAsStudied(); }, []);
  useEffect(() => () => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    if (speechRef.current && window.speechSynthesis) window.speechSynthesis.cancel();
  }, []);

  const dialogue = useMemo(() => episode?.dialogue || [], [episode?.dialogue]);
  const currentTime = playback.current;
  const activeLineIndex = useMemo(() => {
    if (!dialogue.length) return -1;
    if (!audioUrl) return speechIndexRef.current;
    return dialogue.findIndex(line => currentTime >= Number(line.start_seconds || 0)
      && currentTime < Number(line.end_seconds || 0));
  }, [dialogue, currentTime, audioUrl]);
  const chapters = useMemo(() => {
    const seen = new Set();
    return dialogue.filter(line => {
      if (seen.has(line.chapter)) return false;
      seen.add(line.chapter);
      return true;
    }).map(line => ({ title: line.chapter, time: Number(line.start_seconds || 0) }));
  }, [dialogue]);
  const progress = playback.total ? Math.min(100, (playback.current / playback.total) * 100) : 0;

  const setAudioFromId = async audioId => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = '';
    setAudioUrl('');
    const response = await api.get(`/podcast/audio/${encodeURIComponent(audioId)}`, {
      responseType: 'blob', timeout: 120000,
    });
    const nextUrl = URL.createObjectURL(response.data);
    objectUrlRef.current = nextUrl;
    setAudioUrl(nextUrl);
  };

  const updateLibrary = item => {
    const next = [item, ...readLibrary(libraryKey).filter(saved => saved.audio_id !== item.audio_id)].slice(0, 8);
    setLibrary(next);
    localStorage.setItem(libraryKey, JSON.stringify(next));
  };

  const generate = async event => {
    event.preventDefault();
    if (loading || uploading) return;
    const pdfs = files.filter(file => file.name.toLowerCase().endsWith('.pdf'));
    const otherFiles = files.filter(file => !file.name.toLowerCase().endsWith('.pdf'));
    let combinedNotes = notes.trim();
    setLoading(true);
    setError('');
    try {
      if (otherFiles.length) {
        setUploading(true);
        const data = new FormData();
        otherFiles.forEach(file => data.append('files', file));
        const extracted = await api.post('/podcast/extract', data, { timeout: 180000 });
        for (const document of extracted.data.documents || []) {
          if (document.text?.trim()) combinedNotes += `${combinedNotes ? '\n\n' : ''}[Source: ${document.filename}]\n${document.text}`;
        }
        setUploading(false);
      }
      const options = { format, duration, language, instructions: instructions.trim() };
      let response;
      if (pdfs.length) {
        setUploading(true);
        const sessionIds = [];
        for (const file of pdfs) {
          const data = new FormData();
          data.append('file', file);
          const indexed = await api.post('/rag/upload', data, { timeout: 600000 });
          sessionIds.push(indexed.data.session_id);
        }
        setUploading(false);
        response = await api.post('/rag/podcast', {
          ...options, session_ids: sessionIds, text: combinedNotes,
        }, { timeout: 900000 });
      } else {
        if (combinedNotes.length < 40) throw new Error('Add at least 40 characters of notes, or attach a supported document.');
        response = await api.post('/podcast', { ...options, text: combinedNotes }, { timeout: 900000 });
      }
      const nextEpisode = { ...response.data, saved_at: new Date().toISOString(), resume_seconds: 0 };
      if (window.speechSynthesis && speechRef.current) {
        speechRef.current = null;
        window.speechSynthesis.cancel();
        setIsPlaying(false);
      }
      speechIndexRef.current = 0;
      pendingSeekRef.current = 0;
      if (nextEpisode.audio_id) {
        try { await setAudioFromId(nextEpisode.audio_id); }
        catch {
          if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
          objectUrlRef.current = '';
          setAudioUrl('');
          setError('Audio could not be loaded. The transcript is ready; use browser speech or retry.');
        }
      } else {
        if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = '';
        setAudioUrl('');
      }
      setEpisode(nextEpisode);
      setPlayback({ current: 0, total: Number(nextEpisode.duration_seconds || 0) });
      if (nextEpisode.audio_id) updateLibrary(nextEpisode);
      if (nextEpisode.audio_warning) setError(nextEpisode.audio_warning);
    } catch (requestError) {
      setUploading(false);
      setError(requestError.response ? errorMessage(requestError, 'Could not create the podcast.')
        : requestError.message || 'Could not create the podcast. Check that the API and speech service are available.');
    } finally {
      setLoading(false);
    }
  };

  const openSaved = async item => {
    setError('');
    try {
      await setAudioFromId(item.audio_id);
      setEpisode(item);
      const start = Number(item.resume_seconds || 0);
      pendingSeekRef.current = start;
      setPlayback({ current: start, total: Number(item.duration_seconds || 0) });
    } catch (requestError) {
      setError(errorMessage(requestError, 'This saved episode has expired. Generate it again from the source notes.'));
    }
  };

  const removeSaved = (event, audioId) => {
    event.stopPropagation();
    const next = library.filter(item => item.audio_id !== audioId);
    setLibrary(next);
    localStorage.setItem(libraryKey, JSON.stringify(next));
  };

  const seekTo = seconds => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = Math.max(0, Math.min(playback.total, seconds));
  };

  const jumpChapter = seconds => {
    if (!audioUrl) return;
    seekTo(seconds);
    if (audioRef.current?.paused) audioRef.current.play().catch(() => {});
  };

  const togglePlay = () => {
    if (!audioUrl) {
      const synth = window.speechSynthesis;
      if (!synth || !window.SpeechSynthesisUtterance) {
        setError('Browser speech is unavailable. Generate the episode again to retry audio.');
        return;
      }
      if (synth.paused) { synth.resume(); setIsPlaying(true); return; }
      if (synth.speaking) { synth.pause(); setIsPlaying(false); return; }
      const speakLine = index => {
        if (index >= dialogue.length) { speechRef.current = null; speechIndexRef.current = 0; setIsPlaying(false); return; }
        const utterance = new window.SpeechSynthesisUtterance(dialogue[index].text);
        utterance.lang = language === 'Hindi' ? 'hi-IN' : 'en-US';
        utterance.pitch = dialogue[index].speaker === 'HOST_A' ? 1.1 : 0.9;
        utterance.onstart = () => {
          speechIndexRef.current = index;
          setIsPlaying(true);
          setPlayback({ current: index, total: dialogue.length });
        };
        utterance.onend = () => { if (speechRef.current === utterance) speakLine(index + 1); };
        utterance.onerror = () => { speechRef.current = null; setIsPlaying(false); setError('Browser speech could not play this episode.'); };
        speechRef.current = utterance;
        synth.speak(utterance);
      };
      speakLine(speechIndexRef.current >= dialogue.length ? 0 : speechIndexRef.current);
      return;
    }
    if (!audioRef.current) return;
    if (audioRef.current.paused) audioRef.current.play().catch(() => setError('Audio playback could not start. Please try again.'));
    else audioRef.current.pause();
  };

  const selectFiles = event => {
    const selected = Array.from(event.target.files || []);
    const unsupported = selected.find(file => !/\.(pdf|txt|docx|pptx|png|jpe?g|webp)$/i.test(file.name));
    if (unsupported) {
      setError('Add PDF, Word, PowerPoint, text, PNG, JPEG, or WebP files.');
      event.target.value = '';
      return;
    }
    setError('');
    setFiles(current => [...current, ...selected].slice(0, 8));
    event.target.value = '';
  };

  return (
    <section className="podcast-mode" aria-label="Podcast Mode">
      <header className="podcast-heading">
        <div className="podcast-eyebrow">LISTEN &amp; LEARN</div>
        <h2>🎙️ Podcast Mode</h2>
        <p>Turn your study material into a conversation.</p>
      </header>

      <div className="podcast-layout">
        <form className="podcast-form" onSubmit={generate}>
          <label className="podcast-field">
            <span className="podcast-label">Your study material</span>
            <textarea value={notes} onChange={event => setNotes(event.target.value)} rows={6}
              placeholder="Paste notes, lecture outlines, or study material here…" />
          </label>

          <div className="podcast-upload-row">
            <div><strong>Add source files</strong><small>Documents or images · up to 8 files</small></div>
            <button className="podcast-button podcast-button--quiet" type="button" onClick={() => fileRef.current?.click()}>Choose files</button>
            <input ref={fileRef} className="podcast-visually-hidden" type="file" multiple accept=".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg,.webp" onChange={selectFiles} />
          </div>
          {files.length > 0 && <ul className="podcast-file-list" aria-label="Selected files">
            {files.map((file, index) => <li key={`${file.name}-${index}`}><span>{file.name}</span>
              <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles(current => current.filter((_, fileIndex) => fileIndex !== index))}>×</button>
            </li>)}
          </ul>}

          <div className="podcast-options">
            <label><span className="podcast-label">Format</span><select value={format} onChange={event => setFormat(event.target.value)}>{FORMATS.map(option => <option key={option}>{option}</option>)}</select></label>
            <label><span className="podcast-label">Length</span><select value={duration} onChange={event => setDuration(event.target.value)}>{DURATIONS.map(option => <option key={option}>{option}</option>)}</select></label>
            <label><span className="podcast-label">Language</span><select value={language} onChange={event => setLanguage(event.target.value)}>{LANGUAGES.map(option => <option key={option}>{option}</option>)}</select></label>
          </div>
          <label className="podcast-field podcast-extra-field">
            <span className="podcast-label">What should the hosts focus on? <span>(optional)</span></span>
            <input value={instructions} onChange={event => setInstructions(event.target.value)} maxLength={1200}
              placeholder="Topics to focus on, skip, or explain in a certain way" />
          </label>
          {error && <p className="podcast-error" role="alert">{error}</p>}
          <button className="podcast-button podcast-button--primary" type="submit" disabled={loading || uploading || (!notes.trim() && files.length === 0)}>
            {(loading || uploading) && <span className="podcast-spinner" aria-hidden="true" />}
            {uploading ? 'Reading your files…' : loading ? 'Writing and recording your episode…' : 'Generate Podcast'}
            {!loading && !uploading && <span aria-hidden="true">↗</span>}
          </button>
          <p className="podcast-provider-note">Notes are processed by EUREKA’s AI provider and Edge Neural Speech creates the voices. Audio stays available for 24 hours.</p>
        </form>

        <div className="podcast-side-column">
          {episode ? (
            <article className="podcast-player-card">
              <div className="podcast-cover" aria-label="EUREKA podcast episode cover">
                <span className="podcast-cover-mark">E.</span><span className="podcast-cover-wave" aria-hidden="true">〰</span>
                <span className="podcast-cover-label">A STUDY CONVERSATION</span>
              </div>
              <div className="podcast-episode-heading"><div className="podcast-eyebrow">YOUR EPISODE · {episode.format}</div>
                <h3>{episode.title}</h3><p>{episode.description}</p>
              </div>
              <div className="podcast-host-row" aria-label="Episode hosts">
                <div className={`podcast-host${dialogue[activeLineIndex]?.speaker === 'HOST_A' && isPlaying ? ' is-speaking' : ''}`}><span>👩🏻</span><div><strong>Alex</strong><small>Explainer</small></div></div>
                <span className="podcast-host-connector" aria-hidden="true">· · ·</span>
                <div className={`podcast-host${dialogue[activeLineIndex]?.speaker === 'HOST_B' && isPlaying ? ' is-speaking' : ''}`}><span>👨🏻</span><div><strong>Jordan</strong><small>Curious learner</small></div></div>
              </div>
              <div className={`podcast-waveform${isPlaying ? ' is-playing' : ''}`} aria-label={isPlaying ? 'Audio playing' : 'Audio paused'}>
                {Array.from({ length: 48 }, (_, index) => <i key={index} style={{ '--wave-height': `${12 + ((index * 17 + 9) % 23)}px`, '--wave-delay': `${(index % 12) * 45}ms` }} />)}
              </div>
              {audioUrl && <audio ref={audioRef} src={audioUrl} preload="metadata" onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)}
                onLoadedMetadata={event => {
                  event.currentTarget.volume = 0.85;
                  if (pendingSeekRef.current !== null) {
                    event.currentTarget.currentTime = pendingSeekRef.current;
                    pendingSeekRef.current = null;
                  }
                  setPlayback(state => ({ current: event.currentTarget.currentTime || state.current, total: event.currentTarget.duration || state.total }));
                }}
                onTimeUpdate={event => {
                  const current = event.currentTarget.currentTime || 0;
                  const total = event.currentTarget.duration || 0;
                  setPlayback({ current, total });
                  if (episode) {
                    const updated = { ...episode, resume_seconds: current };
                    setEpisode(updated);
                    updateLibrary(updated);
                  }
                }} onEnded={() => setIsPlaying(false)} />}
              {audioUrl && <div className="podcast-timeline">
                <input aria-label="Seek podcast" type="range" min="0" max={playback.total || 0} step="0.1" value={Math.min(playback.current, playback.total || 0)} style={{ '--podcast-progress': `${progress}%` }} onChange={event => seekTo(Number(event.target.value))} />
                <div><span>{formatTime(playback.current)}</span><span>{formatTime(playback.total)}</span></div>
              </div>}
              <div className="podcast-player-controls">
                {audioUrl && <label className="podcast-speed"><span className="podcast-visually-hidden">Playback speed</span><select aria-label="Playback speed" defaultValue="1" onChange={event => { if (audioRef.current) audioRef.current.playbackRate = Number(event.target.value); }}>
                  {[0.75, 1, 1.25, 1.5, 1.75, 2].map(value => <option value={value} key={value}>{value}×</option>)}
                </select></label>}
                {audioUrl && <button type="button" className="podcast-skip" aria-label="Back 15 seconds" onClick={() => seekTo(playback.current - 15)}>↶ <small>15</small></button>}
                <button type="button" className="podcast-main-play" onClick={togglePlay} aria-label={isPlaying ? 'Pause podcast' : 'Play podcast'}>{isPlaying ? 'Ⅱ' : '▶'}</button>
                {audioUrl && <button type="button" className="podcast-skip" aria-label="Forward 15 seconds" onClick={() => seekTo(playback.current + 15)}>↷ <small>15</small></button>}
                {audioUrl && <label className="podcast-volume"><span aria-hidden="true">◖</span><input aria-label="Volume" type="range" min="0" max="1" step="0.05" defaultValue="0.85" onChange={event => { if (audioRef.current) audioRef.current.volume = Number(event.target.value); }} /></label>}
                {audioUrl && <a className="podcast-download" href={audioUrl} download={`${episode.title.replace(/[^a-z0-9-]/gi, '-').slice(0, 60) || 'eureka-podcast'}.mp3`} aria-label="Download episode MP3">↓</a>}
              </div>
              {chapters.length > 0 && <div className="podcast-chapters"><h4>Chapters</h4>{chapters.map(chapter => <button type="button" key={chapter.title} onClick={() => jumpChapter(chapter.time)}><span>{chapter.title}</span><time>{formatTime(chapter.time)}</time></button>)}</div>}
              <details className="podcast-transcript-details" open>
                <summary>Transcript <span>{dialogue.length} lines</span></summary>
                <div className="podcast-transcript">
                  {dialogue.map((line, index) => <button type="button" key={`${line.speaker}-${index}`} className={`podcast-transcript-line${index === activeLineIndex ? ' is-active' : ''}`} onClick={() => jumpChapter(Number(line.start_seconds || 0))}>
                    <span className="podcast-transcript-meta"><strong>{line.speaker === 'HOST_A' ? 'Alex' : 'Jordan'}</strong><time>{formatTime(Number(line.start_seconds || 0))}</time></span>
                    <span>{line.text}</span>
                  </button>)}
                </div>
              </details>
              {episode.takeaways?.length > 0 && <details className="podcast-takeaways"><summary>Key takeaways</summary><ul>{episode.takeaways.map((item, index) => <li key={index}>{item}</li>)}</ul></details>}
            </article>
          ) : (
            <div className="podcast-empty-player"><div className="podcast-empty-cover"><span>♪</span><i /><i /><i /><i /><i /></div><div className="podcast-eyebrow">YOUR LISTENING SPACE</div><h3>Ideas sound better in conversation.</h3><p>Generate an episode to listen, follow the transcript, and revisit important chapters.</p></div>
          )}

          {library.length > 0 && <section className="podcast-library" aria-label="Podcast library"><div className="podcast-library-title"><div><div className="podcast-eyebrow">YOUR PODCAST LIBRARY</div><h3>Recent episodes</h3></div><span>{library.length}</span></div>
            {library.map(item => <div className="podcast-library-item" key={item.audio_id}>
              <button type="button" className="podcast-library-open" onClick={() => openSaved(item)}>
                <span className="podcast-library-play" aria-hidden="true">▶</span><span className="podcast-library-copy"><strong>{item.title}</strong><small>{new Date(item.saved_at).toLocaleDateString()} · {item.language} · saved for 24h</small></span>
              </button>
              <button type="button" className="podcast-library-remove" aria-label={`Remove ${item.title}`} onClick={event => removeSaved(event, item.audio_id)}>×</button>
            </div>)}
          </section>}
        </div>
      </div>
    </section>
  );
}
