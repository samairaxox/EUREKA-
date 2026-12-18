/** Small original illustrations shared by dashboard and tool directory. */
export default function CuriosityIllustration({ kind, className = '' }) {
  const art = {
    summarizer: <><path fill="#fffefa" d="M34 20h49l15 15v57H34z"/><path fill="#cbbdf8" d="M83 20v16h15"/><path d="M45 46h34M45 56h42M45 66h24"/><path fill="#ffd45c" d="m78 77 6-12 6 12-6 10z"/></>,
    quiz: <><rect x="31" y="24" width="65" height="66" rx="8" fill="#fffefa"/><path d="m40 42 4 4 7-9m-11 21 4 4 7-9m-11 21 4 4 7-9M58 42h25M58 58h25M58 74h18"/><circle cx="94" cy="25" r="13" fill="#ffd45c"/><path d="M90 21q5-5 8 0 1 4-4 6m0 4v1"/></>,
    flashcards: <><rect x="30" y="29" width="61" height="49" rx="7" fill="#68bea2" transform="rotate(-13 60 53)"/><rect x="38" y="32" width="61" height="49" rx="7" fill="#fffefa" transform="rotate(8 68 56)"/><path d="m56 55 8-14 8 14m-13-5h10" fill="none"/><path d="M55 67h28"/></>,
    'practice-test': <><rect x="34" y="24" width="54" height="66" rx="6" fill="#fffefa"/><path d="M45 39h30M45 49h22M45 60h17"/><circle cx="91" cy="72" r="18" fill="#ffd45c"/><path d="M91 60v12l7 4m-11-24h8"/></>,
    planner: <><rect x="27" y="29" width="70" height="58" rx="7" fill="#fffefa"/><path fill="#f18d79" d="M27 38q0-9 8-9h54q8 0 8 9v7H27z"/><path d="M41 23v13m41-13v13M40 56h8m9 0h8m9 0h8M40 68h8m9 0h8m9 0h8"/></>,
    rag: <><path fill="#fffefa" d="M32 18h47l16 16v56H32z"/><path fill="#cbbdf8" d="M79 18v17h16"/><path d="M43 47h31M43 56h22"/><circle cx="79" cy="69" r="13" fill="#68bea2"/><path d="m88 79 12 12"/></>,
    podcast: <><rect x="50" y="20" width="27" height="48" rx="13" fill="#f18d79"/><path d="M43 50v5a20 20 0 0 0 40 0v-5M63 75v13m-13 0h26M55 34h17m-17 8h17"/></>,
    'answer-rush': <><circle cx="42" cy="63" r="17" fill="#cbbdf8"/><circle cx="80" cy="41" r="20" fill="#68bea2"/><path d="M72 31q5-6 12-4M34 57l4-4m50 24 6-11h-9l5-10"/></>,
    'matching-pairs': <><rect x="27" y="28" width="34" height="49" rx="6" fill="#cbbdf8" transform="rotate(-9 44 52)"/><rect x="66" y="35" width="34" height="49" rx="6" fill="#fffefa" transform="rotate(9 83 60)"/><path d="m37 53 7-11 7 11m25 8 7-11 7 11"/></>,
    'sequence-sprint': <><g fill="#fffefa"><rect x="28" y="26" width="29" height="28" rx="5"/><rect x="67" y="26" width="29" height="28" rx="5"/><rect x="28" y="64" width="29" height="25" rx="5"/><rect x="67" y="64" width="29" height="25" rx="5" fill="#ffd45c"/></g><rect x="28" y="26" width="29" height="28" rx="5" fill="#68bea2"/><path d="m46 39 32 0m-7-5 7 5-7 5m-29 10v10"/></>,
  };
  return <svg className={'cc-art '+className} viewBox="0 0 128 108" aria-hidden="true">
    <g stroke="#292b35" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none">{art[kind] || art.summarizer}</g>
  </svg>;
}
