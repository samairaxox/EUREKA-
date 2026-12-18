import { useId } from 'react';

/** Original, replaceable Euki artwork. Decorative unless a label is supplied. */
export default function Euki({ size = 120, expression = 'happy', label }) {
  const id = useId().replace(/:/g, '');
  const curious = expression === 'curious';
  return (
    <svg width={size} height={size} viewBox="0 0 180 170" role={label ? 'img' : undefined}
      aria-label={label} aria-hidden={label ? undefined : true} className="cc-euki">
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffe486"/><stop offset="1" stopColor="#ffbf3f"/></linearGradient></defs>
      <g stroke="#292b35" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M47 102 Q28 101 22 87 M22 87 l-7 -5 m7 5 l-1 -10 m1 10 l-9 1" fill="none"/>
        <path d="M135 100 Q153 96 160 79 M160 79 l9 -5 m-9 5 l1 -11 m-1 11 l9 2" fill="none"/>
        <path d="M65 137 l-8 15 q-2 5 8 5 l11 -1 m42 -17 l7 14 q2 4 12 3" fill="none"/>
        <path d="M42 101 Q37 84 51 66 L62 49 68 24 Q70 18 75 25 L91 42 111 28 Q117 23 118 31 L121 51 Q140 61 143 81 L151 104 Q155 120 143 130 Q132 139 116 135 Q102 147 88 137 Q72 145 58 134 Q39 132 39 116 Z" fill={'url(#'+id+')'} />
        <path d="M62 65 Q69 59 78 61 M101 58 Q110 54 118 60" fill="none" strokeWidth="2.7"/>
        <ellipse cx="75" cy="81" rx="10" ry="14" fill="#fffefa"/>
        <ellipse cx="108" cy="79" rx="10" ry="14" fill="#fffefa"/>
        <ellipse cx={curious ? 78 : 76} cy="84" rx="4" ry="7" fill="#292b35" stroke="none"/>
        <ellipse cx={curious ? 111 : 108} cy="82" rx="4" ry="7" fill="#292b35" stroke="none"/>
        {curious ? <ellipse cx="94" cy="108" rx="5" ry="7" fill="#292b35"/> : <path d="M82 104 Q94 119 107 102" fill="none"/>}
      </g>
      <g fill="#d58b30"><circle cx="56" cy="99" r="2"/><circle cx="62" cy="104" r="2"/><circle cx="130" cy="96" r="2"/></g>
    </svg>
  );
}
