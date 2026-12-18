import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';

const LIBRARY_KEY = 'eureka:podcast-library:v1';
export const podcastLibraryKey = userId => LIBRARY_KEY + ':' + (userId || 'guest');
export function readPodcastLibrary(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value.slice(0, 8) : [];
  } catch { return []; }
}
function writeLibrary(key, items) {
  try { localStorage.setItem(key, JSON.stringify(items)); } catch { /* Storage may be unavailable. */ }
}
export function formatRadioTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

// Owns one playback engine at a time. Request generations prevent late audio
// downloads from replacing a more recently selected episode.
export default function usePodcastPlayer(userId) {
  const key = podcastLibraryKey(userId);
  const [library, setLibrary] = useState(() => readPodcastLibrary(key));
  const [episode, setEpisode] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState({ current: 0, total: 0 });
  const [speechIndex, setSpeechIndex] = useState(-1);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);
  const audioRef = useRef(null), urlRef = useRef(''), speechRef = useRef(null);
  const request = useRef(0), seek = useRef(0), lastSaved = useRef(-1);
  const episodeRef = useRef(null);
  const removed = useRef(new Set());

  const stopEngines = useCallback(() => {
    audioRef.current?.pause();
    if (speechRef.current) {
      speechRef.current = null;
      window.speechSynthesis?.cancel();
    }
    setPlaying(false);
  }, []);
  const clearUrl = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = '';
    setAudioUrl('');
  }, []);
  useEffect(() => {
    const generation = request;
    const audio = audioRef;
    // A changed account must never retain the previous account's library.
    request.current++;
    stopEngines(); clearUrl(); episodeRef.current = null; removed.current.clear();
    setEpisode(null); setLibrary(readPodcastLibrary(key)); setError(''); setOpening(false);
    setPosition({ current: 0, total: 0 }); setSpeechIndex(-1);
    return () => {
      generation.current++;
      audio.current?.pause();
      if (speechRef.current) { speechRef.current = null; window.speechSynthesis?.cancel(); }
      if (urlRef.current) { URL.revokeObjectURL(urlRef.current); urlRef.current = ''; }
    };
  }, [key, stopEngines, clearUrl]);

  function saveItem(item) {
    if (!item.audio_id) return;
    const next = [item, ...readPodcastLibrary(key).filter(old => old.audio_id !== item.audio_id)].slice(0, 8);
    writeLibrary(key, next); setLibrary(next);
  }
  async function selectEpisode(item, { save = false } = {}) {
    const token = ++request.current;
    stopEngines(); clearUrl(); setError(''); setOpening(Boolean(item.audio_id));
    episodeRef.current = item; setEpisode(item); setSpeechIndex(0); lastSaved.current = -1;
    const start = Number(item.resume_seconds || 0);
    seek.current = start; setPosition({ current: start, total: Number(item.duration_seconds || 0) });
    if (save && item.audio_id) { removed.current.delete(item.audio_id); saveItem(item); }
    if (!item.audio_id) { setOpening(false); return; }
    try {
      const response = await api.get('/podcast/audio/' + encodeURIComponent(item.audio_id), { responseType: 'blob', timeout: 120000 });
      if (request.current !== token) return;
      const url = URL.createObjectURL(response.data);
      urlRef.current = url; setAudioUrl(url);
    } catch (err) {
      if (request.current !== token) return;
      setError(err.response?.status === 404
        ? 'This audio has expired or is unavailable. Use browser speech to read the transcript, or generate it again.'
        : 'Audio could not be loaded. Use browser speech or reopen the episode to retry.');
    } finally { if (request.current === token) setOpening(false); }
  }
  function remove(audioId) {
    removed.current.add(audioId);
    const next = readPodcastLibrary(key).filter(item => item.audio_id !== audioId);
    writeLibrary(key, next); setLibrary(next);
  }
  function onMetadata(event) {
    const audio = event.currentTarget;
    audio.volume = .85;
    const total = Number.isFinite(audio.duration) ? audio.duration : 0;
    audio.currentTime = Math.min(seek.current, total); seek.current = 0;
    setPosition({ current: audio.currentTime, total });
  }
  function onTimeUpdate(event) {
    const audio = event.currentTarget;
    const current = audio.currentTime, total = Number.isFinite(audio.duration) ? audio.duration : 0;
    setPosition({ current, total });
    const item = episodeRef.current;
    // Persist at most once per second, keeping the original storage format.
    if (item?.audio_id && !removed.current.has(item.audio_id) && Math.floor(current) !== lastSaved.current) {
      lastSaved.current = Math.floor(current);
      const updated = { ...item, resume_seconds: current };
      episodeRef.current = updated; saveItem(updated);
    }
  }
  function audioFailed() {
    stopEngines(); clearUrl();
    setError('Audio playback is unavailable. You can read the transcript with browser speech.');
  }
  function seekTo(seconds) {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration, seconds));
    setPosition({ current: audio.currentTime, total: audio.duration });
  }
  function toggle() {
    setError('');
    if (audioUrl && audioRef.current) {
      const audio = audioRef.current;
      if (audio.paused) {
        const attempt = audio.play();
        attempt?.catch(() => { setPlaying(false); setError('Playback was blocked. Press Play to try again.'); });
      } else audio.pause();
      return;
    }
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) {
      setError('Browser speech is unavailable. Generate the episode again to retry audio.'); return;
    }
    if (speechRef.current && playing) { synth.pause(); setPlaying(false); return; }
    if (speechRef.current) { synth.resume(); setPlaying(true); return; }
    const lines = episodeRef.current?.dialogue || [];
    if (!lines.length) return;
    function speak(index) {
      if (index >= lines.length) {
        speechRef.current = null; setPlaying(false); setSpeechIndex(-1); return;
      }
      const utterance = new window.SpeechSynthesisUtterance(lines[index].text);
      utterance.lang = episodeRef.current?.language === 'Hindi' ? 'hi-IN' : 'en-US';
      utterance.pitch = lines[index].speaker === 'HOST_A' ? 1.1 : .9;
      utterance.onstart = () => {
        if (speechRef.current === utterance) { setSpeechIndex(index); setPlaying(true); }
      };
      utterance.onend = () => { if (speechRef.current === utterance) speak(index + 1); };
      utterance.onerror = () => {
        if (speechRef.current !== utterance) return;
        speechRef.current = null; setPlaying(false); setError('Browser speech could not play this episode.');
      };
      speechRef.current = utterance;
      synth.speak(utterance);
    }
    speak(speechIndex < 0 ? 0 : speechIndex);
  }
  const dialogue = episode?.dialogue || [];
  const activeLine = audioUrl
    ? dialogue.findIndex(line => Number.isFinite(line.start_seconds) && Number.isFinite(line.end_seconds) &&
      position.current >= line.start_seconds && position.current < line.end_seconds)
    : speechIndex;
  return { library, episode, audioUrl, audioRef, playing, position, activeLine, error, opening,
    selectEpisode, remove, toggle, seekTo, onMetadata, onTimeUpdate, audioFailed,
    onPlay: () => setPlaying(true), onPause: () => setPlaying(false), onEnded: () => setPlaying(false),
    setError };
}
