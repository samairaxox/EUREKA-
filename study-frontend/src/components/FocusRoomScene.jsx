import Euki from './Euki';

export const FOCUS_ROOMS = [
  { id: 'curiosity', name: 'Curiosity Room', description: 'A sunny desk with Euki.' },
  { id: 'cafe', name: 'Rainy Café', description: 'A warm window seat on a rainy day.' },
  { id: 'minimal', name: 'Minimal Mode', description: 'A quiet, uncluttered space.' },
];

/** Original, lightweight room scenes, also used in the session view. */
export default function FocusRoomScene({ room, className = '' }) {
  if (room === 'minimal') return <svg className={className} viewBox="0 0 320 180" aria-hidden="true">
    <circle cx="160" cy="90" r="61" fill="#f9f6ff" stroke="#b5a5e3" strokeWidth="2"/>
    <circle cx="160" cy="90" r="48" fill="none" stroke="#d8ceef" strokeWidth="2" strokeDasharray="3 6"/>
    <path d="M50 137h42m136 0h42M70 45h18m144 0h18" stroke="#b5a5e3" strokeWidth="3" strokeLinecap="round"/>
  </svg>;
  const cafe = room === 'cafe';
  return <svg className={className} viewBox="0 0 320 180" aria-hidden="true">
    <g stroke="#292b35" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="24" y="12" width="122" height="100" rx="9" fill={cafe ? '#e7b98e' : '#fff8e7'}/>
      <rect x="31" y="19" width="108" height="86" rx="4" fill={cafe ? '#829db0' : '#b9def0'}/>
      {cafe ? <g stroke="#e0edf5" strokeWidth="2">
        <path d="m44 29-4 10m22-14-4 10m27-6-5 12m31-15-5 12m22 8-5 11m-73-8-5 11m30-8-5 12m24-7-5 12m28-5-5 11m-67-6-5 11m26-6-5 12m31-9-5 11"/>
      </g> : <><circle cx="112" cy="38" r="12" fill="#ffd45c"/><path d="M31 83q24-29 51-8 26-24 57-9v39H31z" fill="#68bea2"/></>}
      <path d="M85 19v86M31 62h108" fill="none"/>
      <path d="M13 141h294l-9 12H23z" fill={cafe ? '#c58a62' : '#ffd45c'}/>
      <path d="M33 153v17m254-17v17" fill="none"/>
      <path d="M34 137h57v-9H34z" fill="#68bea2"/><path d="M40 128h49v-9H40z" fill="#cbbdf8"/>
      {cafe ? <>
        <path d="M180 139h60l-6-10q-14-6-24 1-12-7-24-1z" fill="#fff8e7"/>
        <path d="M210 130v9M255 119h24v14q-12 12-24 0z" fill="#f18d79"/>
        <path d="M279 122q12-2 8 6-3 4-9 3M259 112q-5-6 1-11m9 11q-5-6 1-11" fill="none"/>
      </> : <>
        <g transform="translate(112 18) scale(.69)"><Euki size={150} expression="happy"/></g>
        <path d="M267 140h24l-4-21h-16z" fill="#f18d79"/>
        <path d="m274 119-5-22 5-2 6 24m2 0 5-25 5 1-5 24" fill="#ffd45c"/>
      </>}
    </g>
  </svg>;
}
