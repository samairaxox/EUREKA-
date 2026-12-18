import { useId } from 'react';

// Original station artwork. The wave is decorative, never a signal visualization.
export default function RadioArtwork({ className = '' }) {
  const id = useId().replace(/:/g, '');
  return <svg className={'radio-art ' + className} viewBox="0 0 240 180" aria-hidden="true">
    <defs><pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#cbbdf8"/></pattern></defs>
    <rect width="240" height="180" rx="18" fill="#e9e2ff"/>
    <rect width="240" height="180" rx="18" fill={'url(#' + id + ')'} opacity=".55"/>
    <g stroke="#292b35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="139" cy="91" r="61" fill="#292b35"/>
      <g fill="none" stroke="#6851d5" strokeWidth="2"><circle cx="139" cy="91" r="48"/><circle cx="139" cy="91" r="38"/><circle cx="139" cy="91" r="28"/></g>
      <circle cx="139" cy="91" r="15" fill="#ffd45c"/><circle cx="139" cy="91" r="4" fill="#fff8e7"/>
      <path d="M43 94V78a35 35 0 0 1 70 0v16" fill="none" strokeWidth="7"/>
      <rect x="36" y="80" width="17" height="30" rx="7" fill="#68bea2"/>
      <rect x="103" y="80" width="17" height="30" rx="7" fill="#f18d79"/>
      <path d="m28 38 3-8 3 8 8 3-8 3-3 8-3-8-8-3z" fill="#ffd45c"/>
      <path d="m204 126 2-6 3 6 6 3-6 2-3 6-2-6-6-2z" fill="#ffd45c"/>
      <path d="M24 133v10m7-19v27m7-21v15m7-12v9" fill="none" stroke="#6851d5"/>
    </g>
  </svg>;
}
