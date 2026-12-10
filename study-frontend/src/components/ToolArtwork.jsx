function StudyMark({ kind }) {
  if (kind === 'flashcards') {
    return <g>
      <circle cx="222" cy="147" r="36" fill="#ee8d7c" />
      <path d="M181 146c17-25 64-37 87-12 12 13 4 28-10 35-23 12-59 8-77-5" fill="none" stroke="#7555bf" strokeWidth="7" strokeLinecap="round" />
      <path d="M190 149c18-16 47-22 66-11" fill="none" stroke="#ffcfbd" strokeWidth="3" strokeLinecap="round" />
      <circle cx="211" cy="137" r="5" fill="#ffd5bf" opacity=".8" />
    </g>;
  }

  if (kind === 'quiz' || kind === 'practice-test') {
    return <g>
      <circle cx="222" cy="111" r="30" fill={kind === 'quiz' ? '#6151ed' : '#4f6bff'} />
      <text x="222" y="123" textAnchor="middle" fill="white" fontFamily="Arial,sans-serif" fontSize="38" fontWeight="700">{kind === 'quiz' ? '?' : '✓'}</text>
      {[0, 1, 2].map((row) => <g key={row}>
        <circle cx="173" cy={158 + row * 23} r="6" fill={row === 1 ? '#6556ef' : 'none'} stroke="#6657eb" strokeWidth="2" />
        {row === 1 && <path d={`m169 ${158 + row * 23} 3 3 6-7`} fill="none" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />}
        <path d={`M188 ${158 + row * 23}h58`} stroke="#7d8494" strokeWidth="4" strokeLinecap="round" />
        <path d={`M188 ${166 + row * 23}h35`} stroke="#dce5eb" strokeWidth="3" strokeLinecap="round" />
      </g>)}
    </g>;
  }

  if (kind === 'planner') {
    return <g>
      <rect x="174" y="91" width="96" height="85" rx="9" fill="#fafcff" stroke="#6a5bee" strokeWidth="2" />
      <path d="M174 113h96" stroke="#6a5bee" strokeWidth="8" />
      <path d="M192 84v15m60-15v15" stroke="#4541a8" strokeWidth="5" strokeLinecap="round" />
      {[0, 1, 2, 3, 4, 5].map((n) => <rect key={n} x={188 + (n % 3) * 25} y={127 + Math.floor(n / 3) * 25} width="14" height="14" rx="4" fill={n === 4 ? '#55c8df' : '#e9e6ff'} />)}
      <path d="m214 152 5 5 8-10" fill="none" stroke="#4541a8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </g>;
  }

  if (kind === 'rag') {
    return <g>
      <path d="M190 91h47l19 19v69h-66z" fill="#f9fbff" stroke="#6071f1" strokeWidth="2" />
      <path d="M237 91v20h19" fill="none" stroke="#6071f1" strokeWidth="2" />
      <rect x="200" y="125" width="48" height="24" rx="6" fill="#edf0ff" />
      <text x="224" y="142" textAnchor="middle" fill="#4d49cb" fontFamily="Arial,sans-serif" fontSize="13" fontWeight="700">PDF</text>
      <path d="M201 159h36m-36 9h27" stroke="#a7afc1" strokeWidth="3" strokeLinecap="round" />
    </g>;
  }

  if (kind === 'summarizer') {
    return <g>
      <path d="m218 95 8 18 18 8-18 8-8 18-8-18-18-8 18-8z" fill="#5f56e8" />
      <path d="M176 161h89m-89 13h70m-70 13h78" stroke="#7c8798" strokeWidth="4" strokeLinecap="round" />
      <path d="M176 161h57" stroke="#64c8d8" strokeWidth="5" strokeLinecap="round" />
    </g>;
  }

  return <g>
    <circle cx="223" cy="136" r="31" fill="#6b58ef" />
    <path d="M223 116v22l15 9" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" />
    <path d="M177 178h91m-91 12h63" stroke="#7c8798" strokeWidth="4" strokeLinecap="round" />
  </g>;
}

export default function ToolArtwork({ kind }) {
  return (
    <div className={`tool-artwork tool-artwork-${kind}`} aria-hidden="true">
      <svg viewBox="0 0 360 250" role="presentation" focusable="false">
        <rect width="360" height="250" rx="22" fill="#c7eff8" />
        <circle cx="38" cy="209" r="55" fill="#b2e8f4" opacity=".65" />
        <circle cx="331" cy="35" r="48" fill="#def8fb" opacity=".9" />
        <g transform="rotate(-7 149 135)">
          <rect x="56" y="25" width="177" height="208" rx="14" fill="#fffefa" />
          <path d="M91 25v208" stroke="#ef9bb0" strokeWidth="2" />
          {[0, 1, 2, 3, 4, 5, 6].map((row) => <path key={row} d={`M57 ${60 + row * 23}h176`} stroke="#bfe6f1" strokeWidth="2" />)}
          <path d="M111 74h88m-88 14h63m-63 86h81m-81 13h54" stroke="#303246" strokeWidth="4" strokeLinecap="round" />
          <path d="M110 119h91m-91 12h77" stroke="#303246" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g transform="rotate(6 224 137)">
          <rect x="142" y="52" width="181" height="176" rx="17" fill="#fff" />
          <path d="M165 76h82m-82 9h55" stroke="#dfe4ee" strokeWidth="3" strokeLinecap="round" />
          <StudyMark kind={kind} />
        </g>
        <path d="M281 48c18-30 49-22 45 1-2 15-17 28-34 36" fill="none" stroke="#272b9f" strokeWidth="8" strokeLinecap="round" />
        <path d="m287 79 8 12 14-3" fill="none" stroke="#272b9f" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
