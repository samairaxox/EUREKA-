import { Fragment } from 'react';

// Render the small Markdown subset used in study material as React nodes.
// Raw HTML is always text and is never inserted into the document.
function inline(text) {
  return String(text).split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('*') && part.endsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export default function StudyProse({ text = '' }) {
  const lines = String(text).replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  const list = line => /^\s*(?:[-*•]|\d+[.)])\s+/.test(line);
  const ordered = line => /^\s*\d+[.)]\s+/.test(line);
  const cells = line => line.trim().replace(/^\||\|$/g, '').split('|').map(s => s.trim());
  for (let i = 0; i < lines.length;) {
    const line = lines[i].trim();
    if (!line) { i++; continue; }
    if (line.startsWith('```')) {
      const code = []; i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i++]);
      if (i < lines.length) i++;
      blocks.push(<pre key={i}><code>{code.join('\n')}</code></pre>); continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const Tag = heading[1].length <= 2 ? 'h3' : 'h4';
      blocks.push(<Tag key={i}>{inline(heading[2])}</Tag>); i++; continue;
    }
    if (/^(Summary|Key points)$/i.test(line)) {
      blocks.push(<h3 key={i}>{line}</h3>); i++; continue;
    }
    if (line.includes('|') && /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[i + 1] || '')) {
      const header = cells(line); const rows = []; i += 2;
      while (i < lines.length && lines[i].includes('|')) rows.push(cells(lines[i++]));
      blocks.push(<div className="sw-table-wrap" key={i}><table><thead><tr>{header.map((c, n) => <th key={n}>{inline(c)}</th>)}</tr></thead>
        <tbody>{rows.map((row, n) => <tr key={n}>{row.map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>)}</tbody></table></div>); continue;
    }
    if (list(line)) {
      const isOrdered = ordered(line), Tag = isOrdered ? 'ol' : 'ul', items = [];
      while (i < lines.length && list(lines[i]) && ordered(lines[i]) === isOrdered) items.push(lines[i++].replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''));
      blocks.push(<Tag key={i}>{items.map((item, n) => <li key={n}>{inline(item)}</li>)}</Tag>); continue;
    }
    const paragraph = [line]; i++;
    while (i < lines.length && lines[i].trim() && !list(lines[i]) && !/^(?:#{1,6}\s|```)/.test(lines[i].trim())) {
      if (lines[i].includes('|') && /-{3}/.test(lines[i + 1] || '')) break;
      paragraph.push(lines[i++].trim());
    }
    blocks.push(<p key={i}>{inline(paragraph.join(' '))}</p>);
  }
  return <div className="sw-prose">{blocks}</div>;
}
