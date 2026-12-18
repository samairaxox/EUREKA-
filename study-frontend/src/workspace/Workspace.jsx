import { useAuth } from '../auth/AuthContext';
import Euki from '../components/Euki';
import NotesPanel from './NotesPanel';
import ChecklistsPanel from './ChecklistsPanel';
import './desk.css';

export default function Workspace() {
  const { user } = useAuth();
  return <div className="desk" key={user.id}>
    <header className="desk-banner">
      <div><b>Personal workspace</b><h1>My study desk</h1></div>
      <a href="#desk-tasks">Checklists ↓</a><Euki size={96}/>
    </header>
    <div className="desk-columns"><NotesPanel/><ChecklistsPanel/></div>
  </div>;
}
