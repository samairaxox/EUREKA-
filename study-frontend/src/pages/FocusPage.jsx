import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FOCUS_ROOMS } from '../components/FocusRoomScene';
import FocusRoomArtwork from '../components/FocusRoomArtwork';
import Euki from '../components/Euki';
import { profileApi } from '../api/auth';
import { errorMessage } from '../api/client';
import { useProgress } from '../progress/ProgressContext';
import { toLocalDateString } from '../streak';
import '../styles/curiosity-tokens.css';
import '../styles/focus-club.css';

const DURATIONS = [25, 45, 60];
const toMs = minutes => minutes * 60 * 1000;

function sessionKey() {
  return window.crypto?.randomUUID?.().replace(/-/g, '') ||
    `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

function clockText(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}

export default function FocusPage() {
  const { progress, refresh } = useProgress();
  const [phase, setPhase] = useState('setup');
  const [minutes, setMinutes] = useState(25);
  const [room, setRoom] = useState('curiosity');
  const [remaining, setRemaining] = useState(toMs(25));
  const [confirm, setConfirm] = useState(false);
  const [saveState, setSaveState] = useState('idle');
  const [saveError, setSaveError] = useState('');
  const [streak, setStreak] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  const dialog = useRef(null);
  const endButton = useRef(null);
  const liveView = useRef(null);
  const session = useRef(null);
  const deadline = useRef(0);
  const paused = useRef(0);
  const saving = useRef(false);
  const completed = useRef(false);
  const userChoseDuration = useRef(false);

  useEffect(() => {
    const saved = progress?.goal?.default_focus_minutes;
    if (DURATIONS.includes(saved) && !userChoseDuration.current && phase === 'setup') {
      setMinutes(saved);
      setRemaining(toMs(saved));
    }
  }, [progress, phase]);

  const save = useCallback(async () => {
    if (saving.current || !session.current?.completedAt) return;
    saving.current = true;
    setSaveState('saving');
    setSaveError('');
    const record = session.current;
    try {
      await profileApi.recordFocusSession({
        client_session_id: record.key,
        duration_minutes: record.minutes,
        started_at: record.startedAt.toISOString(),
        completed_at: record.completedAt.toISOString(),
        local_date: toLocalDateString(record.completedAt),
      });
      setSaveState('saved');
      const updated = await refresh();
      setStreak(updated?.streak?.current ?? null);
    } catch (err) {
      setSaveState('error');
      setSaveError(errorMessage(err, 'Your session could not be saved. Please try again.'));
    } finally {
      saving.current = false;
    }
  }, [refresh]);

  useEffect(() => {
    if (phase !== 'running') return undefined;
    const tick = () => {
      const left = Math.max(0, deadline.current - Date.now());
      setRemaining(left);
      if (left === 0 && !completed.current) {
        completed.current = true;
        session.current.completedAt = new Date();
        setConfirm(false);
        setPhase('complete');
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [phase]);

  useEffect(() => {
    if (phase === 'complete') save();
  }, [phase, save]);

  useEffect(() => {
    if (phase !== 'running' && phase !== 'paused') return undefined;
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [phase]);

  useEffect(() => {
    if (!confirm) return undefined;
    const previous = endButton.current;
    const onKey = event => {
      if (event.key === 'Escape') { event.preventDefault(); setConfirm(false); }
      if (event.key === 'Tab') {
        const buttons = dialog.current?.querySelectorAll('button');
        if (!buttons?.length) return;
        if (event.shiftKey && document.activeElement === buttons[0]) {
          event.preventDefault(); buttons[buttons.length - 1].focus();
        } else if (!event.shiftKey && document.activeElement === buttons[buttons.length - 1]) {
          event.preventDefault(); buttons[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); previous?.focus(); };
  }, [confirm]);

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  useEffect(() => {
    if (phase !== 'running' && phase !== 'paused' && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }, [phase]);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen?.();
      else await liveView.current?.requestFullscreen?.();
    } catch {
      // The session continues in the browser window if fullscreen is unavailable.
    }
  };

  const start = () => {
    const now = new Date();
    session.current = { key: sessionKey(), minutes, room, startedAt: now };
    completed.current = false;
    deadline.current = now.getTime() + toMs(minutes);
    setRemaining(toMs(minutes));
    setSaveState('idle');
    setSaveError('');
    setStreak(null);
    setConfirm(false);
    setPhase('running');
  };
  const pause = () => {
    paused.current = Math.max(0, deadline.current - Date.now());
    if (!paused.current) return;
    setRemaining(paused.current);
    setPhase('paused');
  };
  const resume = () => {
    deadline.current = Date.now() + paused.current;
    setPhase('running');
  };
  const end = () => {
    completed.current = true;
    setConfirm(false);
    setPhase('ended');
  };
  const reset = () => {
    session.current = null;
    setPhase('setup');
    setRemaining(toMs(minutes));
    setSaveState('idle');
    setSaveError('');
    setConfirm(false);
  };
  const selectedRoom = FOCUS_ROOMS.find(item => item.id === room);

  return <main className={'cc-focus-page cc-room-' + room + (phase === 'running' || phase === 'paused' ? ' is-immersive' : '')}>
    <div className="cc-focus-inner">
      <header className="cc-focus-header" hidden={phase === 'running' || phase === 'paused'}>
        {phase !== 'running' && phase !== 'paused' ? <Link to="/app">← Back to dashboard</Link> : <span>Focus in progress</span>}<span>Curiosity Club · Focus Mode</span>
      </header>
      {phase === 'setup' && <>
        <div className="cc-focus-intro">
          <p className="cc-focus-kicker">Focus Mode</p>
          <h1>Ready to lock in?</h1>
          <p>Choose a quiet space and a length for your next study session.</p>
        </div>
        <div className="cc-focus-setup">
          <section className="cc-focus-choices">
            <fieldset>
              <legend>Session length</legend>
              <div className="cc-duration-options">
                {DURATIONS.map(value => <label key={value} className={minutes === value ? 'is-selected' : ''}>
                  <input type="radio" name="duration" value={value} checked={minutes === value}
                    onChange={() => { userChoseDuration.current = true; setMinutes(value); setRemaining(toMs(value)); }}/>
                  <strong>{value}</strong><span>minutes</span>
                </label>)}
              </div>
            </fieldset>
            <fieldset>
              <legend>Choose your room</legend>
              <div className="cc-room-options">
                {FOCUS_ROOMS.map(item => <label key={item.id} className={'cc-room-option cc-room-' + item.id + (room === item.id ? ' is-selected' : '')}>
                  <input type="radio" name="room" value={item.id} checked={room === item.id} onChange={() => setRoom(item.id)}/>
                  <FocusRoomArtwork key={item.id} room={item.id}/>
                  <span><strong>{item.name}</strong><small>{item.description}</small></span>
                </label>)}
              </div>
            </fieldset>
            <button className="cc-focus-cta" onClick={start}>Start session →</button>
          </section>
          <aside className={'cc-focus-preview-room cc-room-' + room} aria-label="Selected room preview">
            <FocusRoomArtwork key={room} room={room}/><p>{selectedRoom.name}</p>
          </aside>
        </div>
      </>}
      {(phase === 'running' || phase === 'paused') && <section ref={liveView}
        className={'cc-focus-live cc-live-' + room}>
        <FocusRoomArtwork key={room} room={room} className="cc-live-art"/>
        <div className="cc-live-shade" aria-hidden="true"/>
        <div className="cc-live-content">
          <p className="cc-live-label">{phase === 'paused' ? 'Session paused' : 'Focus session'} · {selectedRoom.name}</p>
          <div className="cc-live-clock" role="timer" aria-label={clockText(remaining) + ' remaining'}>{clockText(remaining)}</div>
          <div className="cc-live-actions">
            <button className="cc-focus-cta" onClick={phase === 'running' ? pause : resume}>{phase === 'running' ? 'Pause' : 'Resume'}</button>
            <button ref={endButton} className="cc-focus-secondary" onClick={() => setConfirm(true)}>End session</button>
            {document.fullscreenEnabled && <button className="cc-focus-secondary" onClick={toggleFullscreen}
              aria-pressed={fullscreen}>{fullscreen ? 'Exit full screen' : 'Full screen'}</button>}
          </div>
        </div>
        {confirm && <div ref={dialog} className="cc-focus-overlay" role="alertdialog" aria-modal="true" aria-labelledby="end-focus-title" aria-describedby="end-focus-description">
          <div><h2 id="end-focus-title">End this session?</h2>
            <p id="end-focus-description">Ending now will not be recorded, and your streak will not change.</p>
            <div className="cc-live-actions">
              <button className="cc-focus-cta" autoFocus onClick={() => setConfirm(false)}>Keep going</button>
              <button className="cc-focus-secondary" onClick={end}>End session</button>
            </div>
          </div>
        </div>}
      </section>}
      {(phase === 'complete' || phase === 'ended') && <section className="cc-focus-result">
        <Euki size={120}/>
        <p className="cc-focus-kicker">{phase === 'complete' ? 'Session complete' : 'Session ended'}</p>
        <h1>{phase === 'complete' ? 'Well done, you focused!' : 'Session ended early.'}</h1>
        {phase === 'ended' ? <p>Unfinished sessions are not recorded. Your streak is unchanged.</p> : <>
          <p>{minutes} minutes in {selectedRoom.name}.</p>
          {saveState === 'saving' && <p role="status">Saving your session…</p>}
          {saveState === 'error' && <p role="alert">{saveError} <button className="cc-focus-secondary" onClick={save}>Try saving again</button></p>}
          {saveState === 'saved' && streak !== null && <p role="status">Your streak is now {streak} {streak === 1 ? 'day' : 'days'}.</p>}
        </>}
        <div className="cc-live-actions">
          <button className="cc-focus-cta" onClick={reset} disabled={saveState === 'saving'}>Start another session</button>
          <Link className="cc-focus-secondary" to="/app">Return to dashboard</Link>
        </div>
      </section>}
    </div>
  </main>;
}
