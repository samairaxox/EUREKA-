import Euki from './Euki';

/** Lightweight, replaceable welcome illustration. */
export default function EukiScene() {
  return <div className="cc-scene" aria-hidden="true">
    <svg viewBox="0 0 260 150" className="cc-scene-back" fill="none">
      <circle cx="132" cy="72" r="62" fill="#ffedb2" stroke="#292b35" strokeWidth="1.5" strokeDasharray="3 5"/>
      <path d="m20 43 4 7 8 2-8 3-3 8-3-8-8-3 8-2zM229 26l3 6 6 2-6 2-3 7-2-7-7-2 7-2z" fill="#6851d5"/>
    </svg>
    <Euki size={120} expression="curious"/>
    <svg viewBox="0 0 260 62" className="cc-scene-desk">
      <g stroke="#292b35" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M12 53h236" fill="none"/>
        <rect x="23" y="39" width="64" height="12" rx="3" fill="#68bea2"/>
        <rect x="30" y="26" width="62" height="12" rx="3" fill="#f18d79"/>
        <rect x="20" y="13" width="65" height="12" rx="3" fill="#b9aaf5"/>
        <path d="M31 18h47M39 31h45M32 44h47" fill="none" strokeWidth="1.5"/>
        <path d="m201 27-5-19 5-5 5 20m8 4 9-20 5 2-7 22" fill="#ffd45c"/>
        <path d="M192 26h34l-4 25h-26z" fill="#f18d79"/>
        <path d="M200 34h18" fill="none"/>
      </g>
    </svg>
  </div>;
}
