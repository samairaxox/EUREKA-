import Euki from '../components/Euki';

export function Player({ size = 112, expression }) {
  return <span className="ac-player" aria-hidden="true"><Euki size={size} expression={expression}/>
    <svg viewBox="0 0 100 100" fill="#a995ff" stroke="#292b35" strokeWidth="2.5">
      <path d="M15 55 C5 1 95 1 85 55" fill="none" strokeWidth="7"/>
      <path d="M15 55 C5 1 95 1 85 55" fill="none" stroke="#a995ff" strokeWidth="3"/>
      {[9,78].map(x=><rect key={x} x={x} y="43" width="13" height="23" rx="6"/>)}
    </svg></span>;
}

function Tag({ x, y, label, color = '#fffefa', angle = 0, w = 56, h = 48 }) {
  return <g transform={`translate(${x} ${y}) rotate(${angle})`}>
    <rect x={-w/2} y={4-h/2} width={w} height={h} rx="10" fill="#292b35"/>
    <rect x={-w/2} y={-h/2} width={w} height={h} rx="10" fill={color}/>
    <text y="8" stroke="none" fill="#292b35" fontSize="23" fontWeight="800" textAnchor="middle">{label}</text>
  </g>;
}

export default function ArcadeArt({ id }) {
  const yellow = '#ffd45c', lilac = '#b6a5ff', mint = '#87dfbf';
  return <svg className="ac-art" viewBox="0 0 260 140" aria-hidden="true" stroke="#292b35" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
    <path d="M24 77h14m-7-7v14m183-44h14m-7-7v14M48 27l6 5m153 78 6 5"/>
    {id === 'answer-rush' && <><path d="M76 20v31m-10-13v21m116-38v13m11-6v20M48 124h164"/>
      {['A','B','C'].map((a,i)=><g key={a} transform={`translate(${71+i*59} ${[91,50,79][i]})`}><circle r="27" fill={[yellow,'white',mint][i]}/><path d="M-18-8q2-8 10-10" stroke="white" fill="none"/><text y="8" textAnchor="middle" stroke="none" fontWeight="800" fontSize="24">{a}</text></g>)}
      <path d="M125 57l9 42 8-11 12 14 8-8-13-13 14-5Z" fill="white"/></>}
    {id === 'trivia-blast' && <><path d="M95 17l14 17m54-17-14 17"/><rect x="56" y="32" width="148" height="85" rx="20" fill={lilac}/><Tag x={118} y={72} w={94} h={60} label="?"/><circle cx="184" cy="60" r="8" fill={yellow}/><path d="M178 86h12m-12 9h12"/>{[0,1,2,3].map(i=><circle key={i} cx={88+i*27} cy="101" r="8" fill={i===2?mint:yellow}/>)}</>}
    {id === 'sequence-sprint' && <>{[0,1,2,3].map(i=><Tag key={i} x={98+i%2*64} y={39+Math.floor(i/2)*58} color={i===1?yellow:lilac} label={['1','2','4','3'][i]}/>)}<path d="M198 18l9-9m-7 21h13m-17 12 10 6" stroke={yellow}/></>}
    {id === 'logic-duel' && [2,4,8,'?'].map((n,i)=><Tag key={i} x={54+i*50} y={85-i*12} w={44} label={n} color={i===3?yellow:'white'} angle={i===3?9:-6}/>)}
    {id === 'digital-escape' && <><path d="M88 117V61a42 42 0 0184 0v56Z" fill="#514684"/><path d="M102 117V61a28 28 0 0156 0v56Z" fill="#292b35"/><path d="M74 119h112M88 63h14m56 0h14m-42-44v14" stroke={yellow}/><g transform="rotate(-30 130 80)" fill={yellow}><path d="M95 71h87v26h-12V86h-11v9h-12V84H95Z"/><circle cx="93" cy="78" r="22"/><circle cx="93" cy="78" r="8" fill="#514684"/></g></>}
    {id === 'matching-pairs' && <><Tag x={87} y={70} w={65} h={90} angle={-14} label="H₂O"/><Tag x={132} y={67} w={65} h={90} angle={4} label="✦" color={lilac}/><Tag x={175} y={76} w={65} h={90} angle={16} label="≈" color="#fffefa"/></>}
    {id === 'categorization-sort' && <>{[mint,yellow,'#ffa78c'].map((color,i)=><g key={i}><Tag x={68+i*62} y={94} color={color} label={['○','△','□'][i]}/><path d={`M${40+i*62} 76h56`}/></g>)}<circle cx="68" cy="44" r="12" fill={mint}/><path d="M130 17l15 26h-30Z" fill={yellow}/><rect x="181" y="34" width="22" height="22" fill="#ffa78c"/></>}
    {id === 'concept-quest' && <><circle cx="52" cy="58" r="19" fill="#fffefa"/><path d="M44 52q3-6 10-7" stroke={lilac}/><path d="m66 72 14 14" strokeWidth="7"/>
      <rect x="88" y="72" width="88" height="46" rx="7" fill="#ffa78c"/><path d="M88 72V62c0-14 18-24 44-24s44 10 44 24v10Z" fill={yellow}/><path d="M88 72h88M114 42v76m36-76v76"/>
      <rect x="123" y="66" width="18" height="20" rx="4" fill="white"/><circle cx="132" cy="76" r="2.5" fill="#292b35" stroke="none"/>
      <path d="M182 52l28-6 28 6v42l-28-6-28 6Z" fill="#fffefa"/><path d="M210 46v42"/><path d="M218 60l12 12m0-12-12 12" stroke="#e8573d"/><path d="M132 14v12m-6-6h12" stroke={yellow}/></>}
  </svg>;
}
