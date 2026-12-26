import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CheckCheck, ChevronDown, CircleHelp, Command, LoaderCircle, Plus, Search, SlidersHorizontal, X } from 'lucide-react';

const API = 'https://api.oluwasetemi.dev';
const PAGE_SIZE = 10;
const sampleTasks = [
  { id: 'sample-1', title: 'Plan the week ahead', description: 'Make a little space to think about what matters most this week.', completed: true, priority: 'high', category: 'Personal' },
  { id: 'sample-2', title: 'Send the project proposal', description: 'Share the latest draft with the team for feedback.', completed: false, priority: 'high', category: 'Work' },
  { id: 'sample-3', title: 'Pick up a few groceries', description: 'Coffee, oat milk, and something green for dinner.', completed: false, priority: 'normal', category: 'Life admin' },
  { id: 'sample-4', title: 'Read for twenty minutes', description: 'A small pause before the day gets busy.', completed: false, priority: 'normal', category: 'Personal' },
  { id: 'sample-5', title: 'Book a table for Friday', description: 'Somewhere cosy, preferably outside.', completed: false, priority: 'low', category: 'Personal' },
  { id: 'sample-6', title: 'Review monthly expenses', description: 'Check subscriptions and update the budget.', completed: true, priority: 'normal', category: 'Life admin' },
  { id: 'sample-7', title: 'Take a proper lunch break', description: 'Step away from the desk and get some fresh air.', completed: false, priority: 'low', category: 'Personal' },
];

function normalize(item, i) {
  const status = String(item.status ?? '').toUpperCase();
  const completed = Boolean(item.completed ?? item.isCompleted ?? item.done ?? (status === 'DONE' || status === 'COMPLETED'));
  const taskStatus = ['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED'].includes(status) ? status : completed ? 'DONE' : 'TODO';
  return { ...item, id: item.id ?? item._id ?? i, title: item.title ?? item.name ?? 'Untitled task', description: item.description ?? item.body ?? '', completed, status: taskStatus, category: item.category ?? item.tag ?? 'Inbox', priority: String(item.priority ?? 'normal').toLowerCase() };
}
const STATUS_COLUMNS = [
  { id: 'TODO', title: 'To do', dot: 'blue' },
  { id: 'IN_PROGRESS', title: 'In progress', dot: 'amber' },
  { id: 'DONE', title: 'Done', dot: 'green' },
  { id: 'CANCELLED', title: 'Cancelled', dot: 'gray' },
];

function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [usingDemo, setUsingDemo] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [viewOpen, setViewOpen] = useState(false);
  const [sortBy, setSortBy] = useState('default');
  const [viewMode, setViewMode] = useState('board');
  const viewMenuRef = useRef(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [draftPriority, setDraftPriority] = useState('MEDIUM');
  const location = useLocation();
  const navigate = useNavigate();
  if (location.pathname === '/__error-demo') throw new Error('Intentional error boundary demo.');

  async function loadTasks() {
    setLoading(true); setError('');
    try {
      const response = await fetch(`${API}/tasks?all=true`);
      if (!response.ok) throw new Error(`The task service returned ${response.status}.`);
      const payload = await response.json();
      const items = Array.isArray(payload) ? payload : payload.data ?? payload.tasks ?? [];
      setTasks(items.map(normalize)); setUsingDemo(false);
    } catch (e) {
      setTasks(sampleTasks); setUsingDemo(true);
      setError('We couldn’t reach the task service. You’re viewing a sample list for now.');
    } finally { setLoading(false); }
  }
  useEffect(() => { loadTasks(); }, []);
  useEffect(() => {
    if (!viewOpen) return;
    const closeMenu = event => {
      if (event.type === 'keydown' && event.key === 'Escape') setViewOpen(false);
      if (event.type === 'pointerdown' && !viewMenuRef.current?.contains(event.target)) setViewOpen(false);
    };
    document.addEventListener('pointerdown', closeMenu);
    document.addEventListener('keydown', closeMenu);
    return () => { document.removeEventListener('pointerdown', closeMenu); document.removeEventListener('keydown', closeMenu); };
  }, [viewOpen]);

  const counts = useMemo(() => ({ all: tasks.length, active: tasks.filter(t => !t.completed).length, completed: tasks.filter(t => t.completed).length }), [tasks]);
  const filtered = useMemo(() => tasks.filter(t => {
    const matchesQuery = `${t.title} ${t.description} ${t.category}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (filter === 'all' || (filter === 'active' ? !t.completed : t.completed));
  }), [tasks, query, filter]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const sorted = useMemo(() => {
    const items = [...filtered];
    if (sortBy === 'title') items.sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === 'priority') {
      const rank = { high: 0, normal: 1, low: 2 };
      items.sort((a, b) => (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1));
    }
    return items;
  }, [filtered, sortBy]);
  const visible = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => setPage(1), [query, filter]);

  async function toggleTask(task) {
    await updateTaskStatus(task, task.completed ? 'TODO' : 'DONE');
  }
  async function updateTaskStatus(task, status) {
    const next = { ...task, status, completed: status === 'DONE' };
    const previous = tasks;
    setTasks(all => [next, ...all.filter(t => t.id !== task.id)]);
    if (!usingDemo) try {
      const res = await fetch(`${API}/tasks/${task.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
      if (!res.ok) { const detail = await res.text(); throw new Error(detail || `The task service returned ${res.status}.`); }
    } catch (e) { setTasks(previous); setError(e.message || 'That update didn’t save. Please try again.'); }
  }
  async function createTask(event) {
    event.preventDefault(); if (!draft.trim()) return;
    const fresh = normalize({ id: `local-${Date.now()}`, name: draft.trim(), description: '', status: 'TODO', priority: draftPriority, category: 'Inbox' });
    if (!usingDemo) try {
      const res = await fetch(`${API}/tasks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: fresh.title, description: '', status: 'TODO', priority: draftPriority }) });
      if (!res.ok) {
        const detail = await res.text();
        throw new Error(detail || `The task service returned ${res.status}.`);
      }
      const raw = await res.text();
      const data = raw ? JSON.parse(raw) : {};
      const created = data.data ?? data.task ?? data;
      setTasks(all => [normalize({ ...created, id: created.id ?? created._id ?? fresh.id, name: created.name ?? created.title ?? fresh.title, status: created.status ?? 'TODO', priority: created.priority ?? draftPriority, category: created.category ?? 'Inbox' }), ...all]);
    } catch (e) { setError(e.message || 'We couldn’t save your task. Check your connection and try again.'); return; }
    else setTasks(all => [fresh, ...all]);
    setDraft(''); setDraftPriority('MEDIUM'); setModalOpen(false); setFilter('all'); setQuery(''); setPage(1);
  }

  const isDetail = /^\/tasks\/[^/]+\/?$/.test(location.pathname);
  const id = isDetail ? decodeURIComponent(location.pathname.split('/')[2]) : null;
  const selected = isDetail ? tasks.find(t => String(t.id) === id) : null;
  if (isDetail && loading) return <Shell><div className="loading-panel"><LoaderCircle className="spin"/><span>Finding your task…</span></div></Shell>;
  if (isDetail && !selected) return <Shell><NotFound /></Shell>;
  if (isDetail) return <Shell><Detail task={selected} onToggle={() => toggleTask(selected)} /></Shell>;

  return <Shell>
    <div className="workspace">
      <aside className="sidebar" aria-label="Main navigation">
        <Link to="/" className="brand"><span>barak</span></Link>
        <div className="side-caption">WORKSPACE</div>
        <button className="side-link selected"><span className="nav-dot"/> My tasks <span className="side-count">{counts.all}</span></button>
        <button className="side-link" onClick={() => { setFilter('active'); setQuery(''); }}><span className="nav-dot muted"/> Upcoming</button>
        <button className="side-link" onClick={() => { setFilter('completed'); setQuery(''); }}><CheckCheck size={16}/> Completed</button>
        <div className="sidebar-bottom"><div className="profile"><div className="avatar">K</div><div><strong>Kelvin</strong><small>Personal workspace</small></div><ChevronDown size={15}/></div></div>
      </aside>

      <main className="main-content">
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <b>My tasks</b></div><div className="top-actions"><button className="icon-button" aria-label="Help"><CircleHelp size={18}/></button><div className="top-avatar">K</div></div></header>
        <section className="content-wrap">
          <div className="heading-row"><button className="primary-button" onClick={() => setModalOpen(true)}><Plus size={17}/> New task</button></div>

          <div className="task-section-head"><div><h2>Your tasks <span className="total-pill">{counts.all}</span></h2><p>Move each task through its next step.</p></div><div className="view-menu-wrap" ref={viewMenuRef}><button className="subtle-button" aria-haspopup="menu" aria-expanded={viewOpen} onClick={() => setViewOpen(open => !open)}><SlidersHorizontal size={15}/> View options <ChevronDown size={14}/></button>{viewOpen&&<div className="view-menu" role="menu" aria-label="Task view options"><span className="view-menu-label">LAYOUT</span><button role="menuitemradio" aria-checked={viewMode==='board'} className={viewMode==='board'?'view-menu-item chosen':'view-menu-item'} onClick={()=>{setViewMode('board');setViewOpen(false)}}>Kanban board</button><button role="menuitemradio" aria-checked={viewMode==='list'} className={viewMode==='list'?'view-menu-item chosen':'view-menu-item'} onClick={()=>{setViewMode('list');setViewOpen(false)}}>List view</button><span className="view-menu-label view-menu-divider">SORT TASKS</span><button role="menuitemradio" aria-checked={sortBy==='default'} className={sortBy==='default'?'view-menu-item chosen':'view-menu-item'} onClick={()=>{setSortBy('default');setPage(1);setViewOpen(false)}}>Default order</button><button role="menuitemradio" aria-checked={sortBy==='title'} className={sortBy==='title'?'view-menu-item chosen':'view-menu-item'} onClick={()=>{setSortBy('title');setPage(1);setViewOpen(false)}}>Title, A to Z</button><button role="menuitemradio" aria-checked={sortBy==='priority'} className={sortBy==='priority'?'view-menu-item chosen':'view-menu-item'} onClick={()=>{setSortBy('priority');setPage(1);setViewOpen(false)}}>Priority, high first</button></div>}</div></div>
          <div className="list-controls"><div className="tabs" role="tablist" aria-label="Filter tasks">{[['all','All',counts.all],['active','To do',counts.active],['completed','Done',counts.completed]].map(([key,label,count])=><button key={key} role="tab" aria-selected={filter===key} className={filter===key?'tab active':'tab'} onClick={()=>setFilter(key)}>{label}<span>{count}</span></button>)}</div><label className="search-box"><Search size={16}/><input aria-label="Search tasks by title" placeholder="Find a task..." value={query} onChange={e=>setQuery(e.target.value)}/><kbd><Command size={10}/> K</kbd></label></div>

          {error && <div className="notice" role="status"><span>{error}</span><button aria-label="Dismiss notice" onClick={()=>setError('')}><X size={15}/></button></div>}
          {usingDemo && !loading && <div className="demo-note"><span className="demo-dot"/> Sample workspace <button onClick={loadTasks}>Try again</button></div>}
          {loading ? <div className="task-list" aria-live="polite"><div className="loading-panel"><LoaderCircle className="spin"/><span>Gathering your tasks…</span></div></div> : visible.length ? viewMode==='board' ? <div className="kanban-board" aria-label="Tasks by status">{STATUS_COLUMNS.map(column=>{const columnTasks=visible.filter(task=>task.status===column.id);return <section className="kanban-column" key={column.id} aria-labelledby={`column-${column.id}`}><header className="kanban-column-head"><div><span className={`status-dot ${column.dot}`}/><h3 id={`column-${column.id}`}>{column.title}</h3><span className="column-count">{columnTasks.length}</span></div><button className="column-add" aria-label={`Add task to ${column.title}`} onClick={()=>setModalOpen(true)}><Plus size={16}/></button></header><div className="kanban-cards">{columnTasks.length?columnTasks.map((task,i)=><TaskCard key={task.id} task={task} index={i} onToggle={()=>toggleTask(task)} onStatusChange={status=>updateTaskStatus(task,status)}/>):<div className="column-empty">Nothing here yet</div>}</div></section>})}</div> : <div className="task-list" aria-live="polite">{visible.map((task,i)=><TaskRow key={task.id} task={task} index={i} onToggle={()=>toggleTask(task)} />)}</div> : <div className="empty-state"><div className="empty-icon"><Search size={20}/></div><strong>{query ? 'No tasks found' : filter === 'completed' ? 'Nothing completed just yet' : 'A fresh start'}</strong><span>{query ? 'Try a different search, or clear your filters.' : 'Add a task to give your day a little direction.'}</span>{!query&&<button className="text-button" onClick={()=>setModalOpen(true)}><Plus size={15}/> Add your first task</button>}</div>}
          {!loading && filtered.length>0 && <div className="pagination"><span>Showing <b>{(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE,filtered.length)}</b> of <b>{filtered.length}</b> tasks</span><div className="page-actions"><button className="page-button" aria-label="Previous page" disabled={page===1} onClick={()=>setPage(p=>p-1)}><ArrowLeft size={15}/></button><span className="page-label">Page <b>{page}</b> of {totalPages}</span><button className="page-button" aria-label="Next page" disabled={page===totalPages} onClick={()=>setPage(p=>p+1)}><ArrowRight size={15}/></button></div></div>}
        </section>
      </main>
    </div>
    {modalOpen&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModalOpen(false)}}><form className="task-modal" onSubmit={createTask} aria-labelledby="modal-title"><div className="modal-top"><div><span className="modal-kicker">A NEW BEGINNING</span><h2 id="modal-title">What’s on your mind?</h2></div><button type="button" className="icon-button" aria-label="Close" onClick={()=>setModalOpen(false)}><X size={18}/></button></div><label className="field-label" htmlFor="task-title">Task name</label><input autoFocus id="task-title" className="task-input" placeholder="Give it a clear name…" value={draft} onChange={e=>setDraft(e.target.value)} maxLength={140} required/><label className="field-label priority-field-label" id="task-priority-label">Priority</label><ChoiceMenu id="task-priority" value={draftPriority} options={[{id:'LOW',title:'Low'},{id:'MEDIUM',title:'Medium'},{id:'HIGH',title:'High'}]} label="Choose task priority" onChange={setDraftPriority}/><div className="modal-footer"><span>Choose a priority for this task.</span><button className="primary-button" type="submit"><Plus size={16}/> Add task</button></div></form></div>}
  </Shell>;
}

function Shell({children}) { return <div className="app-shell">{children}</div>; }
function ChoiceMenu({value,options,label,onChange,id}) {
  const [open,setOpen]=useState(false);
  const root=useRef(null);
  useEffect(()=>{
    if(!open)return;
    const close=event=>{
      if(event.type==='keydown'&&event.key==='Escape')setOpen(false);
      if(event.type==='pointerdown'&&!root.current?.contains(event.target))setOpen(false);
    };
    document.addEventListener('pointerdown',close);document.addEventListener('keydown',close);
    return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',close)};
  },[open]);
  const current=options.find(option=>option.id===value)?.title??options[0].title;
  return <div className="status-control-wrap" ref={root}><button id={id} className="status-select-button" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}>{current}<ChevronDown size={14}/></button>{open&&<div className="view-menu status-menu" role="menu" aria-label={label}>{options.map(option=><button key={option.id} role="menuitemradio" aria-checked={value===option.id} className={value===option.id?'view-menu-item chosen':'view-menu-item'} onClick={()=>{onChange(option.id);setOpen(false)}}>{option.title}{value===option.id&&<Check size={14}/>}</button>)}</div>}</div>;
}
function TaskStatusMenu({task,onChange}) {
  return <ChoiceMenu id={`status-${task.id}`} value={task.status} options={STATUS_COLUMNS.map(({id,title})=>({id,title}))} label={`Status for ${task.title}`} onChange={onChange}/>;
}
function TaskCard({task,index,onToggle,onStatusChange}) { const priorityLabel=task.priority==='high'?'High':task.priority==='low'?'Low':task.priority==='medium'?'Medium':'Normal'; return <article className="kanban-card" style={{'--row-index':index}}><div className="kanban-card-top"><span className="category-tag"><span/> {task.category}</span><span className={`priority-pill ${task.priority==='high'?'priority-high':task.priority==='low'?'priority-low':''}`}>{priorityLabel}</span></div><Link to={`/tasks/${task.id}`} className="kanban-card-title">{task.title}</Link>{task.description&&<p className="kanban-card-description">{task.description}</p>}<div className="kanban-card-bottom"><button className="check-button" aria-label={task.completed?`Mark ${task.title} as not done`:`Mark ${task.title} as done`} aria-pressed={task.completed} onClick={onToggle}>{task.completed&&<Check size={13} strokeWidth={2.5}/>}</button><TaskStatusMenu task={task} onChange={onStatusChange}/><Link to={`/tasks/${task.id}`} className="row-arrow" aria-label={`View ${task.title}`}><ArrowUpRight size={16}/></Link></div></article>; }
function TaskRow({task,index,onToggle}) { const priorityLabel = task.priority==='high'?'High priority':task.priority==='low'?'Low priority':task.priority==='medium'?'Medium priority':'Normal'; return <article className={`task-row ${task.completed?'is-complete':''}`} style={{'--row-index':index}}><button className="check-button" aria-label={task.completed?`Mark ${task.title} as not done`:`Mark ${task.title} as done`} aria-pressed={task.completed} onClick={onToggle}>{task.completed&&<Check size={13} strokeWidth={2.5}/>}</button><Link to={`/tasks/${task.id}`} className="task-main"><span className="task-title">{task.title}</span>{task.description&&<span className="task-description">{task.description}</span>}</Link><span className="category-tag"><span/> {task.category}</span><span className={`priority ${task.priority==='high'?'priority-high':''}`}><i/> {priorityLabel}</span><Link className="row-arrow" to={`/tasks/${task.id}`} aria-label={`View ${task.title}`}><ArrowUpRight size={17}/></Link></article>; }
function Detail({task,onToggle}) { const navigate=useNavigate(); return <main className="detail-page"><header className="detail-top"><Link to="/" className="brand"><span>barak</span></Link><div className="top-avatar">K</div></header><div className="detail-card"><button className="back-link" onClick={()=>navigate(-1)}><ArrowLeft size={15}/> Back to tasks</button><div className="detail-meta"><span className="category-tag"><span/> {task.category}</span><span className={task.completed?'status-done':'status-open'}>{task.completed?'Completed':'In progress'}</span></div><h1>{task.title}</h1><p className="detail-description">{task.description||'No extra details added. Keep your next step small and clear.'}</p><div className="detail-divider"/><div className="detail-info"><div><span>PRIORITY</span><b>{task.priority==='high'?'High':task.priority==='low'?'Low':task.priority==='medium'?'Medium':'Normal'}</b></div><div><span>STATUS</span><b>{task.completed?'Done':'To do'}</b></div></div><button className={task.completed?'secondary-button':'primary-button'} onClick={onToggle}>{task.completed?<><Check size={16}/> Mark as to do</>:<><Check size={16}/> Mark as complete</>}</button></div></main>; }
function NotFound() { return <main className="not-found"><span className="not-found-code">404</span><div className="eyebrow"><span className="eyebrow-line"/> A LITTLE OFF TRACK</div><h1>This page wandered off.</h1><p>We couldn’t find what you were looking for. Let’s get you back to your list.</p><Link to="/" className="primary-button"><ArrowLeft size={16}/> Back to my tasks</Link></main>; }

export default App;
