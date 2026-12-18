import Euki from '../components/Euki';

// The server's lifetime longest streak is the only unlock signal.
const badges = [
  { days:1, name:'Spark', tint:'#fff0b2' },
  { days:10, name:'On Fire', tint:'#ffdbce' },
  { days:30, name:'Rising Star', tint:'#ded6ff' },
  { days:50, name:'Legend', tint:'#c6f2e1' },
  { days:100, name:'GOAT', tint:'#ffd2e5' },
];

export function Sticker({ name }) {
  if (name === 'Spark') return <Euki size={92}/>;
  return <svg width="92" height="92" viewBox="0 0 100 100" aria-hidden="true" stroke="#292b35" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
    {name === 'On Fire' && <>
      <path fill="#f18d79" d="M39 11Q74 25 63 47Q72 45 76 33C103 80 65 96 44 90Q6 83 21 39L32 53Q48 38 39 11Z"/>
      <path fill="#ffd45c" d="M49 48Q79 77 52 88Q27 82 49 48Z"/>
    </>}
    {name === 'Rising Star' && <>
      <path fill="#a895ff" d="M9 91L39 25L76 60Z"/>
      <path d="M12 64L28 30M41 90L73 75" stroke="#6851d5"/>
      <path fill="#ffd45c" d="M59 8L70 27L92 31L76 48L79 69L58 59L39 69L41 47L26 31L48 27Z"/>
      <path d="M51 37v4m14-4v4m-11 6q4 5 9 0" fill="none"/>
    </>}
    {name === 'Legend' && <>
      <path d="M34 24H10Q10 54 38 53M64 24H90Q90 54 62 53" fill="#fff8e7"/>
      <path fill="#ffd45c" d="M24 14H76Q76 55 56 61V76H66V85H34V76H44V61Q24 55 24 14Z"/>
      <path fill="#fffefa" d="M50 23L55 32L65 34L58 41L59 51L50 46L41 51L42 41L35 34L45 32Z"/>
      <rect x="23" y="80" width="54" height="10" rx="4" fill="#68bea2"/>
    </>}
    {name === 'GOAT' && <>
      <path fill="#ffd45c" d="M28 42Q9 24 32 10Q27 24 45 29M72 42Q91 24 68 10Q73 24 55 29"/>
      <path fill="#fffefa" d="M31 35Q8 26 7 40Q12 55 29 52L40 80L50 93L60 80L71 52Q88 55 93 40Q92 26 69 35Q50 16 31 35Z"/>
      <ellipse cx="50" cy="69" rx="18" ry="13" fill="#ffbda9"/>
      <path d="M35 47v5m30-5v5M45 66h1m8 0h1m-10 7q5 5 10 0" fill="none"/>
      <path fill="#ffd45c" d="M36 33L31 17L44 21L50 10L56 21L69 17L64 33Z"/>
    </>}
  </svg>;
}

export default function StickerBook({ longest }) {
  const earned = badges.filter(b => longest >= b.days).length;
  return <section className="sticker-book" aria-label="Sticker Book">
    <header className="desk-row"><div><span className="rhythm-eyebrow">Longest study streak</span><h2>Sticker Book</h2></div>
      <strong>{earned} / {badges.length} earned</strong></header>
    <ul>{badges.map(({days,name,tint}) => {
      const unlocked = longest >= days;
      return <li key={name} style={{'--tint':tint}} className={unlocked ? 'collected' : ''}>
        <div><Sticker name={name}/></div>
        <h3>{name}</h3>
        <span>{days === 1 ? 'Study for one day' : days + ' days in a row'}</span>
        <b>{unlocked ? '✓ Earned' : 'Not yet earned'}</b>
        <progress aria-label={name + ' best streak'} max={days} value={Math.min(longest,days)}/>
        <small>{Math.min(longest,days)} / {days} {days === 1 ? 'day' : 'days'}</small>
      </li>;
    })}</ul>
  </section>;
}
