import { useRef, useState } from 'react';
import { api, errorMessage, LONG_AI_TIMEOUT_MS } from './api/client';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PdfPicker, StudyError, StudyFeedback, StudyHeader, StudyPanel, ResultHeading, useResultFocus, validatePdf } from './components/StudyWorkspace';
import PlanningAgenda, { planText } from './components/PlanningAgenda';
import { formatScheduleDate, normalizeScheduleResponse } from './scheduleUtils';
import './styles/planning-desk.css';

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export default function Planner() {
  const [topic, setTopic] = useState('');
  const [startDate, setStartDate] = useState('');
  const [examDate, setExamDate] = useState('');
  const [document, setDocument] = useState(null);
  const [plan, setPlan] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [fileError, setFileError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = useRef(false);
  const resultRef = useRef(null);
  useResultFocus(plan, resultRef);

  function change(setter, value) {
    setter(value); setPlan(null); setNotice(''); setError('');
  }
  async function upload(file) {
    if (busy.current) return;
    const invalid = validatePdf(file);
    setFileError(invalid);
    if (invalid) return;
    busy.current = true; setUploading(true); setNotice('');
    try {
      const body = new FormData(); body.append('file', file);
      const { data } = await api.post('/rag/upload', body, { timeout: LONG_AI_TIMEOUT_MS });
      if (!data?.session_id) throw new Error('The PDF index could not be created. Please try again.');
      setDocument({ id: data.session_id, name: file.name }); setTopic(''); setPlan(null); setError('');
    } catch (err) { setFileError(err.response ? errorMessage(err, 'The PDF could not be indexed.') : err.message); }
    finally { busy.current = false; setUploading(false); }
  }
  async function generate(event) {
    event?.preventDefault();
    if (busy.current) return;
    const days = (Date.parse(examDate) - Date.parse(startDate)) / 86400000 + 1;
    if ((!topic.trim() && !document) || !startDate || !examDate || !Number.isFinite(days) ||
        startDate < localToday() || days < 1 || days > 120 || topic.trim().length > 12000) {
      setError('Add a topic or PDF and choose a valid date range of up to 120 days.'); return;
    }
    busy.current = true; setLoading(true); setError(''); setNotice(''); setPlan(null);
    try {
      const body = { exam_date: examDate, start_date: startDate };
      const { data } = document
        ? await api.post('/rag/plan', { ...body, session_id: document.id }, { timeout: LONG_AI_TIMEOUT_MS })
        : await api.post('/plan', { ...body, topic: topic.trim() }, { timeout: LONG_AI_TIMEOUT_MS });
      const raw = data?.schedule ?? data?.study_plan ?? data;
      const next = typeof raw === 'string' && raw.trim() ? raw : normalizeScheduleResponse(data);
      setSnapshot({ topic: document?.name || topic.trim(), startDate, examDate }); setPlan(next);
    } catch (err) { setError(err.response ? errorMessage(err, 'The plan could not be generated.') : err.message); }
    finally { busy.current = false; setLoading(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(planText(plan)); setNotice('Plan copied.'); }
    catch { setNotice('Copy is unavailable. You can select the plan text instead.'); }
  }
  function download() {
    const doc = new jsPDF();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(41, 43, 53);
    doc.text('Study Schedule — EUREKA', 14, 19);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    const lines = doc.splitTextToSize('Topic: ' + snapshot.topic.slice(0, 180), 180);
    doc.text(lines, 14, 29);
    const y = 29 + lines.length * 5;
    doc.text('Exam date: ' + snapshot.examDate, 14, y);
    if (typeof plan === 'string') {
      const body = doc.splitTextToSize(plan, 180);
      let cursor = y + 10;
      body.forEach(line => { if (cursor > 280) { doc.addPage(); cursor = 18; } doc.text(line, 14, cursor); cursor += 5; });
    } else autoTable(doc, {
      startY: y + 7, head: [['Day', 'Date', 'Task', 'Duration']],
      body: plan.map(row => [row.day, formatScheduleDate(row.date), [row.task,
        row.topics?.length ? 'Topics: ' + row.topics.join(', ') : '',
        row.pages?.length ? 'Pages: ' + row.pages.join(', ') : ''].filter(Boolean).join('\n'), row.duration]),
      theme: 'grid', styles: { fontSize: 9, cellPadding: 4, overflow: 'linebreak', textColor: [41, 43, 53] },
      headStyles: { fillColor: [41, 43, 53], textColor: [255, 248, 231] }, alternateRowStyles: { fillColor: [238, 233, 255] },
    });
    doc.save((snapshot.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'study') + '-schedule.pdf');
  }
  const disabled = loading || uploading;
  return <div className="study-workspace planning-desk">
    <StudyHeader name="Study Planner" title="The planning desk." description="Turn your study material and dates into a practical revision agenda."/>
    <StudyPanel title="Plan your revision" eyebrow="Study setup">
      <form onSubmit={generate} noValidate>
        <label className="sw-label" htmlFor="plan-topic">Subject / Topic</label>
        <input id="plan-topic" value={topic} maxLength={12000} disabled={disabled} placeholder="e.g. Thermodynamics"
          onChange={e => { change(setTopic, e.target.value); setDocument(null); setFileError(''); }}/>
        <p className="sw-help">Or index a PDF syllabus to plan from the full document.</p>
        <PdfPicker onFile={upload} disabled={disabled} label={uploading ? 'Indexing PDF…' : document ? 'Replace PDF' : 'Upload syllabus PDF'} error={fileError}/>
        {document && <div className="pd-file"><span>✓ {document.name}</span><button type="button" className="sw-secondary" disabled={disabled}
          onClick={() => { setDocument(null); setPlan(null); }}>Remove PDF</button></div>}
        <div className="pd-dates">
          <div><label className="sw-label" htmlFor="plan-start">Start date</label><input id="plan-start" type="date" min={localToday()} value={startDate}
            disabled={disabled} onChange={e => change(setStartDate, e.target.value)}/></div>
          <div><label className="sw-label" htmlFor="plan-exam">Exam date</label><input id="plan-exam" type="date" min={startDate || localToday()} value={examDate}
            disabled={disabled} onChange={e => change(setExamDate, e.target.value)}/></div>
        </div>
        <p className="sw-help">Choose a study period of up to 120 days.</p><StudyError>{error}</StudyError>
        <button className="sw-primary" disabled={disabled}> {loading ? 'Building your plan…' : 'Generate study plan →'}</button>
      </form>
    </StudyPanel>
    <div className="pd-output">
      {loading ? <StudyFeedback state="loading" title="Building your agenda…"/> : plan ? <StudyPanel>
        <ResultHeading title="Your study agenda" resultRef={resultRef}>
          <button className="sw-secondary" onClick={copy}>Copy plan</button>
          <button className="sw-secondary" onClick={download}>Download schedule PDF</button>
          <button className="sw-secondary" onClick={generate}>Regenerate</button>
        </ResultHeading>
        <p className="sw-help">{snapshot.topic} · Exam {formatScheduleDate(snapshot.examDate)}</p>
        <PlanningAgenda plan={plan}/>
      </StudyPanel> : <StudyFeedback title="Your agenda will appear here">Choose your material and dates to create a day-by-day plan.</StudyFeedback>}
      {notice && <p className="sw-notice" role="status">{notice}</p>}
    </div>
  </div>;
}
