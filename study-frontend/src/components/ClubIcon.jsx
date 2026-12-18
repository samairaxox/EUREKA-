/** Local navigation symbols for the application shell. */
export default function ClubIcon({ name }) {
  const paths = {
    home: <><path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/></>,
    'study-tools': <><path d="M4 5h7q2 0 2 3v12q-1-3-4-3H4zM20 5h-5q-2 0-2 3v12q1-3 4-3h3z"/></>,
    focus: <><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/></>,
    'game-zone': <><path d="M7 8h10q3 0 4 5l1 4q0 4-4 2l-4-3h-4l-4 3q-4 2-4-2l1-4q1-5 4-5zM7 11v5m-2-2h4"/><circle cx="16" cy="12" r="1"/><circle cx="19" cy="15" r="1"/></>,
    workspace: <><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h4"/></>,
    planner: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 11h18m-14 4h3m4 0h3"/></>,
    profile: <><circle cx="12" cy="8" r="4"/><path d="M4 21q0-8 8-8t8 8"/></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
