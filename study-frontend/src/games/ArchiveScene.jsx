/** Decorative scenery only. A room-specific image can replace this SVG without touching locks or scoring. */
export default function ArchiveScene({ room }) {
  return <svg className="archive-scene" viewBox="0 0 800 226" aria-hidden="true" stroke="#17172d" strokeWidth="4" strokeLinejoin="round">
    <rect width="800" height="226" fill="#272443"/>
    {[0,1,2,3,4].map(i=><g key={i} transform={`translate(${i*160} 0)`}>
      <path d="M8 206V94Q8 34 80 9Q152 34 152 94V206Z" fill="#584885"/>
      <path d="M22 206V94Q22 52 80 25Q138 52 138 94V206Z" fill="#232443"/>
      <path d="M80 26V205M22 107H138" stroke="#504479"/>
      {[0,1,2,3,4].map(j=><circle key={j} cx={36+(j*47+i*9)%90} cy={65+(j*31+i*23)%110} r={j%2+1} fill="#ffe699" stroke="none"/>)}
    </g>)}
    <path d="M0 202H800V226H0Z" fill="#67518a"/>
    {[0,1].map(side=><g key={side} transform={side?'translate(800) scale(-1 1)':undefined}>
      <path d="M0 176Q75 152 145 180T300 178V203H0Z" fill="#37305d"/>
      <path d="M0 0H154Q90 68 35 88L80 202H0Z" fill="#653967"/>
      <path d="M0 91L43 83M0 100L44 92" stroke="#ffd382"/>
      <path d="M183 0V68" stroke="#dfab65"/>
      <path d="M161 83L183 61L205 83L200 124H166Z" fill="#e5a758"/>
      <rect x="171" y="85" width="24" height="30" rx="6" fill="#fff1ae"/>
      <circle cx="183" cy="101" r="54" fill="#ffd45c" opacity=".09" stroke="none"/>
      <path d="M108 205V165H238V205M110 184H236" fill="#75465a"/>
      <path d="M148 164V136H214V164M152 150H210" fill="#9473af"/>
    </g>)}
    {room===0 ? <g>
      <path d="M352 210L401 120L453 210M401 120V212" stroke="#c88a61" strokeWidth="10"/>
      <g transform="rotate(-27 400 113)">
        <path d="M300 102H356V124H300Z" fill="#c68750"/>
        <path d="M333 96L484 76V150L333 130Z" fill="#eaaa56"/>
        <path d="M383 90V136M454 80V146" strokeWidth="10"/>
        <ellipse cx="484" cy="113" rx="13" ry="38" fill="#b7e4ff"/>
      </g>
      <circle cx="400" cy="129" r="14" fill="#ffdb83"/>
    </g> : room===1 ? <g>
      <path d="M338 203V96H462V203Z" fill="#884c4b"/>
      <path d="M400 134V180" stroke="#ffd279" strokeWidth="8"/>
      <circle cx="400" cy="177" r="16" fill="#e9aa4b"/>
      <circle cx="400" cy="89" r="78" fill="#e4a35a"/>
      <circle cx="400" cy="89" r="66" fill="#ffedb2"/>
      {Array.from({length:12},(_,i)=><path key={i} d="M400 30v10" transform={`rotate(${30*i} 400 89)`}/>)}
      <path d="M451 89H400L434 94" fill="none" strokeWidth="6"/>
    </g> : <g>
      <path d="M320 202V103a80 80 0 01160 0V202Z" fill="#a87551"/>
      <path d="M335 202V103a65 65 0 01130 0V202Z" fill="#553558"/>
      <path d="M400 38V202M335 97H465M335 164H465"/>
      <path d="M376 123V99a24 24 0 0148 0v24" fill="none" stroke="#f8cb72" strokeWidth="10"/>
      <rect x="364" y="115" width="72" height="55" rx="10" fill="#ffd372"/>
      <path d="M397 142a7 7 0 116 0l4 15h-14Z" fill="#241f35"/>
    </g>}
  </svg>;
}
