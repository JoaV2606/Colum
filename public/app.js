import { createPageEditor } from './editor.js';

const paths = {
  home:'<path d="m3 10 9-7 9 7m-2-1v11H5V9m5 11v-6h4v6"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
  board:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m6-16v16"/>',
  list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  activity:'<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  filter:'<path d="M4 7h16M7 12h10m-7 5h4"/>',
  chevron:'<path d="m8 10 4 4 4-4"/>',
  next:'<path d="m9 6 6 6-6 6"/>',
  ellipsis:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  checkSquare:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m7.5 12 3 3 6-6"/>',
  text:'<path d="M4 6h16M4 10h16M4 14h16M4 18h10"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
  rocket:'<path d="M12 16 8 12c2.5-5.5 6-8 13-9-1 7-3.5 10.5-9 13ZM8 12l-4 1 1-5 6-2m1 10-1 4 5-1 2-6M5 16l-2 5 5-2"/><circle cx="16" cy="8" r="1"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  spark:'<path d="M12 2v5m0 10v5M2 12h5m10 0h5M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/>',
  settings:'<path d="M9 3h6l.6 2.5 2.4 1.4 2.5-.6 3 5.2-1.9 1.9v2.7l1.3 1.5-3 4.4-2.4-.8-2.2 1.4-.4 1.4H9l-.5-2-2.3-1.3-2.6.5L1 16.4 3 14v-2.7L1 9l2.7-4.4 2.6.5L8.6 4z" transform="translate(1 0) scale(.91)"/><circle cx="12" cy="12" r="2.8"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  edit:'<path d="m4 16-1 5 5-1L20 8l-4-4L4 16Zm10-10 4 4"/>',
  duplicate:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  trash:'<path d="M3 6h18m-2 0-1 14H6L5 6m4 0V3h6v3m-5 4v6m4-6v6"/>',
  grip:'<path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" stroke-width="3.5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  left:'<path d="m14 6-6 6 6 6"/>',
  flag:'<path d="M5 21V4m0 1c5-4 8 4 14 0v9c-6 4-9-4-14 0"/>',
};
const icon = (name, size = 18) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name] || paths.layers)+'</svg>';
const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const root = document.querySelector('#app');
const demoMode = document.body.dataset.storage === 'browser';
const storagePrefix = demoMode ? 'colum-demo:'+new URL('.',location.href).pathname+':' : 'colum-';
const dialog = document.querySelector('#dialog');
const priorityNames = { none:'Sin prioridad', low:'Baja', medium:'Media', high:'Alta' };
const tagStyles = { Diseño:'violet', Producto:'blue', Desarrollo:'mint', Investigación:'coral', Marketing:'gold' };
const themes = { indigo:'Índigo', forest:'Bosque', dawn:'Amanecer', ocean:'Océano', plum:'Ciruela' };
const colors = { gray:'Gris', purple:'Violeta', amber:'Ámbar', green:'Verde', blue:'Azul' };
const timezone = 'America/Lima';
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone:timezone }).format(new Date());
const dateLabel = value => value ? new Intl.DateTimeFormat('es-PE',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(value.slice(0,10)+'T12:00:00Z')).replace('.','') : '';
const eventDate = at => new Intl.DateTimeFormat('es-PE',{dateStyle:'medium',timeStyle:'short',timeZone:timezone}).format(new Date(at));
const memory = {
  get(key, fallback = null) { try { return JSON.parse(localStorage.getItem(storagePrefix+key)) ?? fallback; } catch { return fallback; } },
  set(key,value) { try { localStorage.setItem(storagePrefix+key,JSON.stringify(value)); } catch { /* Preferences are optional. */ } }
};
const s = {
  spaces:[], space:null, view:'home', boardId:null, pageId:null, query:'', side:false, menu:null,
  mode:'grid', boardMode:'kanban', boardStart:'', boardEnd:'',
  filters:{priority:'', assignee:'', due:'', label:''}, favorites:memory.get('favorites', []),
};
const boardNow = () => s.space?.boards.find(board => board.id === s.boardId);
const pages = () => s.space?.pages ?? [];
const pageNow = () => pages().find(page => page.id === s.pageId);
const people = () => [...(s.space?.members ?? []), ...(s.space?.samples ?? [])];
const canAdmin = () => s.space?.role === 'owner' || s.space?.role === 'admin';
const allCards = board => board.lists.flatMap(list => list.cards.map(card => ({ card, list, board })));
const params = new URLSearchParams(location.search);
let messageTimer;
let returnFocus;
let drag;

function notify(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => toast.classList.remove('visible'), 3700);
}
async function api(path, data) {
  if (demoMode) return (await import('./browser-store.js')).browserApi(path, data);
  const response = await fetch('/api/' + path, data === undefined ? {} : {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error), { status:response.status });
  return result;
}
const editor = createPageEditor({
  escape:e, icon,
  async persist(workspace, page, value) {
    const { space } = await api('actions',{type:'page.save',workspace,page,value});
    if (s.space?.id===workspace && s.space.revision<=space.revision) {
      s.space=space;
      if (s.view==='page' && s.pageId===page) {
        const breadcrumb=root.querySelector('.breadcrumb strong');
        if (breadcrumb) breadcrumb.textContent=pageNow().title;
      } else if (['home','pages','tasks'].includes(s.view)) render();
    }
    return space.pages.find(item=>item.id===page);
  },
  async latest(workspace, page) {
    const { pages }=await api('workspace?id='+encodeURIComponent(workspace));
    const saved=pages?.find(item=>item.id===page);
    if (!saved) throw new Error('La página ya no está disponible.');
    return saved;
  }
});
const makeOptions = (choices, selected) => Object.entries(choices).map(([value,label]) =>
  '<option value="'+e(value)+'"'+(value===selected?' selected':'')+'>'+e(label)+'</option>').join('');
const btn = (name,label,action,extra = '',kind = 'button') => '<button type="button" class="'+kind+'" data-action="'+action+'" '+extra+'>'+icon(name)+'<span>'+e(label)+'</span></button>';
const square = (name,label,action,extra = '',classes = '') => '<button type="button" class="icon-button '+classes+'" title="'+e(label)+'" aria-label="'+e(label)+'" data-action="'+action+'" '+extra+'>'+icon(name)+'</button>';
const initials = name => name.trim().split(/\s+/).slice(0,2).map(word => word[0]?.toUpperCase()).join('');
const avatar = (person, cls = '') => {
  const tones = { 'demo-lucia':'pink', 'demo-mateo':'blue', 'demo-diego':'green' };
  const tone = tones[person.id] || 'violet';
  return '<span class="avatar '+tone+' '+cls+'" title="'+e(person.name)+'" aria-label="'+e(person.name)+'">'+e(initials(person.name))+'</span>';
};
const brand = () => '<span class="brand"><img width="34" height="34" src="./favicon.svg" alt=""><span>Colum<span class="brand-period">.</span></span></span>';
const nav = (glyph,label,key) => '<button type="button" class="side-link '+(s.view===key?'current':'')+'" data-action="navigate" data-view="'+key+'"'+(s.view===key?' aria-current="page"':'')+'>'+icon(glyph)+'<span>'+label+'</span></button>';
const boardIcon = (board, extra = '') => '<span class="board-icon tone-'+e(board.theme)+' '+extra+'">'+icon(board.icon)+'</span>';
const itemData = (board,list,card) => 'data-board="'+e(board.id)+'" data-list="'+e(list.id)+'"'+(card?' data-card="'+e(card.id)+'"':'');
const isFavorite = id => s.favorites.includes(s.space.id + '/' + id);

function sidebar() {
  return '<aside class="sidebar '+(s.side?'shown':'')+'" aria-label="Navegación">'+
    '<div class="logo-row"><button type="button" class="brand-button" data-action="navigate" data-view="home" aria-label="Colum, inicio">'+brand()+'</button>'+
    '<span class="mobile-only">'+square('close','Cerrar menú','toggle-sidebar')+'</span></div>'+
    '<button type="button" class="workspace" data-action="workspaces" aria-expanded="'+(s.menu?.kind==='workspaces')+'">'+
      '<span class="workspace-icon">'+e(initials(s.space.name))+'</span><span><strong>'+e(s.space.name)+'</strong><small>Espacio de trabajo</small></span>'+icon('chevron',16)+'</button>'+
    '<div class="side-section"><h2>ESPACIO</h2>'+nav('home','Inicio','home')+nav('text','Páginas','pages')+nav('checkSquare','Tareas de las páginas','tasks')+nav('grid','Mis tableros','boards')+nav('activity','Actividad','activity')+'</div>'+
    '<div class="side-section boards-nav"><h2>TABLEROS '+square('plus','Crear tablero','board-add')+'</h2>'+
      [...s.space.boards].sort((a,b)=>Number(isFavorite(b.id))-Number(isFavorite(a.id))).map(board =>
        '<button type="button" class="side-link board-link '+(s.view==='kanban'&&s.boardId===board.id?'current':'')+'" data-action="open-board" data-board="'+e(board.id)+'">'+boardIcon(board)+'<span>'+e(board.title)+'</span>'+(isFavorite(board.id)?icon('star',13):'')+'</button>').join('')+
      (s.space.boards.length?'':'<p class="side-empty">Sin tableros</p>')+'</div>'+
    '<div class="side-end"><button type="button" class="side-link" data-action="workspace-settings">'+icon('settings')+'<span>Ajustes del espacio</span></button>'+
      '<p class="storage-note">'+icon('checkSquare',16)+'<span>'+(demoMode?'Guardado en este navegador':'Guardado en este equipo')+'</span></p></div></aside>';
}
function topbar() {
  const title = ({home:'Inicio',boards:'Mis tableros',activity:'Actividad',pages:'Páginas',tasks:'Tareas de las páginas'})[s.view] || (s.view==='page'?pageNow()?.title:boardNow()?.title) || 'Colum';
  return '<header class="topbar"><div class="breadcrumb"><span class="mobile-only">'+square('menu','Abrir menú','toggle-sidebar')+'</span>'+
    '<button type="button" data-action="navigate" data-view="home" class="crumb-home">'+e(s.space.name)+'</button>'+icon('next',13)+'<strong>'+e(title)+'</strong></div>'+
    '<div class="top-actions"><button type="button" class="quick-search" data-action="search" aria-label="Buscar">'+icon('search',17)+'<span>Buscar</span><kbd>/</kbd></button></div></header>';
}
function heading(board) {
  return '<section class="hero theme-'+e(board.theme)+'"><div class="hero-inner"><div class="hero-copy">'+
    '<div class="hero-category">'+icon('board',14)+' Tablero de proyecto</div>'+
    '<h1>'+e(board.title)+'</h1><p>'+e(board.description)+'</p></div></div></section>';
}
function filterActive() { return Object.values(s.filters).filter(Boolean).length; }
function cardVisible(card) {
  const f = s.filters;
  const date = today();
  return (!s.query || clean(card.title+' '+card.description+' '+card.label).includes(clean(s.query))) &&
    (!f.priority || card.priority===f.priority) && (!f.assignee || (f.assignee==='none'?!card.assignee:card.assignee===f.assignee)) &&
    (!f.label || f.label===card.label) && (!f.due ||
      (f.due==='late' && card.due && card.due<date) ||
      (f.due==='today' && card.due===date) ||
      (f.due==='upcoming' && card.due && card.due>date) ||
      (f.due==='none' && !card.due));
}
const chip = label => label?'<span class="tag '+(tagStyles[label] || '')+'">'+e(label)+'</span>':'';
const prio = value => value && value!=='none'?'<span class="priority '+e(value)+'">'+icon('flag',13)+e(priorityNames[value])+'</span>':'';
const dueMark = (date,complete) => date?'<span class="due '+(!complete && date<today()?'late':'')+'">'+icon('calendar',14)+e(dateLabel(date))+'</span>':'';
function cardMarkup(board,list,card) {
  const person = people().find(p=>p.id===card.assignee);
  const count = card.checklist.filter(item=>item.done).length;
  return '<article class="task" draggable="true" data-drag="card" '+itemData(board,list,card)+'>'+
    '<button type="button" class="task-body" data-action="card-edit" '+itemData(board,list,card)+'>'+
      '<span class="card-top">'+(chip(card.label) || '<span></span>')+'<span class="card-number">CLM-'+card.number+'</span></span>'+
      '<strong>'+e(card.title)+'</strong>'+
      '<span class="card-meta">'+prio(card.priority)+dueMark(card.due,list.color==='green')+'</span>'+
      '<span class="task-footer"><span class="card-icons">'+(card.description?icon('text',15):'')+
      (card.checklist.length?'<span title="Lista de verificación">'+icon('checkSquare',15)+count+'/'+card.checklist.length+'</span>':'')+
      '</span>'+(person?avatar(person):'')+'</span></button>'+
    '</article>';
}
function columnMarkup(board,list) {
  const rows = list.cards.filter(cardVisible);
  return '<section class="column" data-drop-list="'+e(list.id)+'" data-board="'+e(board.id)+'">'+
    '<div class="column-head" draggable="true" data-drag="list" '+itemData(board,list)+'>'+
    '<span class="status-dot '+e(list.color)+'"></span><h2>'+e(list.title)+'</h2><span class="count" aria-label="'+rows.length+' tarjetas">'+rows.length+'</span>'+
    '<div class="column-actions">'+square('ellipsis','Opciones de '+list.title,'list-menu',itemData(board,list))+'</div></div>'+
    '<div class="card-stack">'+rows.map(card=>cardMarkup(board,list,card)).join('')+
    (!rows.length && list.cards.length?'<p class="empty-column">Sin coincidencias</p>':'')+
    btn('plus','Añadir tarjeta','card-add',itemData(board,list),'add-card')+'</div></section>';
}
function kanban(board) {
  return '<div class="board-page">'+heading(board)+
    '<div class="toolbar"><div class="tabs" aria-label="Vista del tablero">'+
      btn('board','Tablero','board-mode','data-mode="kanban" aria-pressed="'+(s.boardMode==='kanban')+'"','tab '+(s.boardMode==='kanban'?'selected':''))+
      btn('list','Lista','board-mode','data-mode="list" aria-pressed="'+(s.boardMode==='list')+'"','tab '+(s.boardMode==='list'?'selected':''))+
    '</div><div class="toolbar-actions">'+btn('filter','Filtros'+(filterActive()?' · '+filterActive():''),'filters','','button plain '+(filterActive()?'active':''))+
      square('star',isFavorite(board.id)?'Quitar de favoritos':'Marcar como favorito','favorite','data-board="'+e(board.id)+'" aria-pressed="'+isFavorite(board.id)+'"',isFavorite(board.id)?'starred':'')+
      square('ellipsis','Opciones del tablero','board-menu','data-board="'+e(board.id)+'"')+
      btn('plus','Nueva tarjeta','card-add','data-board="'+e(board.id)+'"','button primary')+'</div></div>'+
    (s.query?'<div class="query-bar">Resultados para «'+e(s.query)+'» '+btn('close','Quitar búsqueda','clear-query','','button plain')+'</div>':'')+
    '<div id="board-content">'+(s.boardMode==='list'?table(board):
      '<div class="kanban">'+board.lists.map(list=>columnMarkup(board,list)).join('')+
      btn('plus','Nueva lista','list-add','data-board="'+e(board.id)+'"','add-column')+'</div>')+'</div></div>';
}
function table(board) {
  const rows = allCards(board).filter(({card})=>cardVisible(card));
  return '<div class="table-wrap"><table><thead><tr><th>Tarjeta</th><th>Lista</th><th>Prioridad</th><th>Vencimiento</th><th>Responsable</th></tr></thead><tbody>'+
    rows.map(({card,list})=>{
      const person = people().find(p=>p.id===card.assignee);
      return '<tr><td><button type="button" class="table-title" data-action="card-edit" '+itemData(board,list,card)+'>'+e(card.title)+'</button> '+chip(card.label)+'</td>'+
      '<td><span class="inline"><span class="status-dot '+e(list.color)+'"></span>'+e(list.title)+'</span></td><td>'+ (prio(card.priority)||'—')+'</td>'+
      '<td>'+(dueMark(card.due,list.color==='green')||'—')+'</td><td>'+(person?'<span class="inline">'+avatar(person)+e(person.name)+'</span>':'—')+'</td></tr>';
    }).join('')+'</tbody></table>'+(rows.length?'':'<p class="empty">No hay tarjetas que coincidan con esta vista.</p>')+'</div>';
}
function pageHeader(title, description, action = '') {
  return '<div class="page-heading"><div><h1>'+e(title)+'</h1><p>'+e(description)+'</p></div>'+action+'</div>';
}
function homePage() {
  const recentPages=[...pages()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,4);
  const recentBoards=[...s.space.boards].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,4);
  const open=pageTasks().filter(({block})=>!block.done).length;
  const sections=[
    ['grid','Mis tableros','boards',s.space.boards.length],
    ['text','Páginas','pages',pages().length],
    ['checkSquare','Tareas pendientes','tasks',open]
  ];
  return '<div class="subpage home-page"><section class="hero theme-indigo home-hero"><div class="hero-inner">'+
    '<div class="hero-copy"><h1>Inicio</h1><p>'+e(s.space.name)+'</p></div>'+
    '<div class="home-actions">'+btn('plus','Nueva página','page-add','','button')+
    btn('plus','Nuevo tablero','board-add','','button primary')+'</div></div></section>'+
    '<nav class="home-shortcuts" aria-label="Secciones del espacio">'+sections.map(([glyph,label,view,count])=>
      '<button type="button" class="surface home-shortcut" data-action="navigate" data-view="'+view+'">'+
      '<span class="stat-icon">'+icon(glyph,19)+'</span><span>'+label+'</span><strong>'+count+'</strong></button>'
    ).join('')+'</nav><div class="home-recent">'+
    '<section class="surface home-panel"><h2>Tableros recientes</h2>'+
    (recentBoards.length?recentBoards.map(board=>'<button type="button" class="page-row" data-action="open-board" '+boardData(board)+'>'+
      boardIcon(board)+'<strong>'+e(board.title)+'</strong>'+icon('next',15)+'</button>').join(''):'<p class="empty">Todavía no hay tableros.</p>')+'</section>'+
    '<section class="surface home-panel"><h2>Páginas recientes</h2>'+
    (recentPages.length?recentPages.map(page=>'<button type="button" class="page-row" data-action="page-open" '+pageData(page)+'>'+
      '<span class="board-icon">'+icon('text',17)+'</span><strong>'+e(page.title)+'</strong>'+icon('next',15)+'</button>').join(''):'<p class="empty">Todavía no hay páginas.</p>')+'</section></div></div>';
}
function boardsPage() {
  const boards = s.space.boards;
  const cards = boards.flatMap(allCards);
  const done = cards.filter(({list})=>list.color==='green').length;
  const filtered = boards.filter(board=>
    (!s.query || clean(board.title+' '+board.description).includes(clean(s.query))) &&
    (!s.boardStart || board.createdAt.slice(0,10)>=s.boardStart) && (!s.boardEnd || board.createdAt.slice(0,10)<=s.boardEnd));
  return '<div class="subpage">'+pageHeader('Mis tableros',s.space.name,btn('plus','Nuevo tablero','board-add','','button primary'))+
    '<div class="stats">'+[['grid',boards.length,'Tableros'],['board',cards.length-done,'Tarjetas activas'],['checkSquare',done,'Completadas'],['activity',s.space.activity.length,'Cambios registrados']].map(([glyph,num,label])=>
      '<div class="stat"><span class="stat-icon">'+icon(glyph,19)+'</span><strong>'+num+'</strong><span>'+label+'</span></div>').join('')+'</div>'+
    '<div class="section-heading"><h2>Tableros del espacio</h2><div class="toolbar-actions">'+btn('filter','Filtrar por fecha','board-filters','','button plain')+
    square('grid','Cuadrícula','dashboard-mode','data-mode="grid" aria-pressed="'+(s.mode==='grid')+'"',s.mode==='grid'?'marked':'')+
    square('list','Lista','dashboard-mode','data-mode="list" aria-pressed="'+(s.mode==='list')+'"',s.mode==='list'?'marked':'')+'</div></div>'+
    (s.query||s.boardStart||s.boardEnd?'<div class="query-bar">'+e(s.query?'Resultados para «'+s.query+'»':'Filtro de fechas activo')+' '+btn('close','Limpiar filtros','clear-board-query','','button plain')+'</div>':'')+
    '<div class="board-index '+s.mode+'">'+filtered.map(board=>'<button type="button" class="board-tile" data-action="open-board" data-board="'+e(board.id)+'">'+
      '<span class="tile-cover theme-'+e(board.theme)+'">'+boardIcon(board)+'</span><span class="tile-content"><strong>'+e(board.title)+'</strong><span>'+e(board.description)+'</span><small>'+allCards(board).length+' tarjetas · '+e(dateLabel(board.createdAt))+'</small></span>'+
      '</button>').join('')+(filtered.length?'':'<p class="empty">No hay tableros en esta vista.</p>')+'</div></div>';
}
const activityItems = entries => entries.length?entries.map(event=>'<li><span class="activity-icon">'+icon('activity',16)+'</span><div><strong>'+e(event.actor)+'</strong><p>'+e(event.text)+'</p><time datetime="'+e(event.at)+'">'+e(eventDate(event.at))+'</time></div></li>').join(''):'<li class="empty">Aún no hay cambios registrados.</li>';
function activityPage() {
  const events = s.menu?.kind==='activity-list' ? s.space.activity.filter(event=>event.board===s.menu.id) : s.space.activity;
  return '<div class="subpage">'+pageHeader('Actividad','Historial de cambios de '+s.space.name)+
    '<div class="surface timeline"><h2>Historial</h2><ul>'+activityItems(events)+'</ul></div></div>';
}
const pageData = page => 'data-page="'+e(page.id)+'"';
function pagesView() {
  const filtered = pages().filter(page=>!s.query || clean(page.title+' '+page.blocks.map(block=>block.text).join(' ')).includes(clean(s.query)));
  return '<div class="subpage">'+pageHeader('Páginas',demoMode?'Tus cambios se guardan en este navegador.':'Notas, documentos y tareas del espacio.',
    btn('plus','Nueva página','page-add','','button primary'))+
    (s.query?'<div class="query-bar">Resultados para «'+e(s.query)+'» '+btn('close','Quitar búsqueda','clear-query','','button plain')+'</div>':'')+
    '<div class="surface page-index">'+filtered.map(page=>{
      const parent=pages().find(item=>item.id===page.parent);
      const checks=page.blocks.filter(block=>block.type==='task');
      return '<button class="page-row" type="button" data-action="page-open" '+pageData(page)+'>'+
        '<span class="page-icon">'+icon('text',19)+'</span><span><strong>'+e(page.title)+'</strong><small>'+
        (parent?e(parent.title)+' · ':'')+(checks.length?checks.filter(block=>block.done).length+'/'+checks.length+' tareas · ':'')+
        e(dateLabel(page.updatedAt))+'</small></span>'+icon('next',15)+'</button>';
    }).join('')+(filtered.length?'':'<p class="empty">'+(s.query?'No se encontraron páginas.':'Crea una página para empezar a escribir.')+'</p>')+'</div></div>';
}
function pageView(page) {
  if (!page) return pagesView();
  const parent=pages().find(item=>item.id===page.parent);
  const children=pages().filter(item=>item.parent===page.id);
  return '<div class="subpage document-page"><div class="document-actions">'+
    btn('left',parent?parent.title:'Todas las páginas',parent?'page-open':'navigate',parent?pageData(parent):'data-view="pages"','button plain')+
    '<div class="toolbar-actions">'+btn('plus','Nueva subpágina','page-add',pageData(page))+
    square('trash','Eliminar página','page-delete',pageData(page))+'</div></div>'+
    '<section class="surface document-surface" aria-label="Editor por bloques"><div data-page-editor></div></section>'+
    (children.length?'<section class="page-children"><h2>Subpáginas</h2>'+
      children.map(child=>btn('text',child.title,'page-open',pageData(child),'button')).join('')+'</section>':'')+'</div>';
}
const pageTasks = () => pages().flatMap(page=>page.blocks.filter(block=>block.type==='task'&&block.text.trim()).map(block=>({page,block})));
function tasksView() {
  const tasks=pageTasks();
  const open=tasks.filter(({block})=>!block.done).length;
  return '<div class="subpage">'+pageHeader('Tareas de las páginas',open+' pendientes · '+(tasks.length-open)+' completadas',
    btn('plus','Nueva tarea','page-task-add','','button primary'))+
    '<div class="surface page-index">'+tasks.map(({page,block})=>
      '<div class="document-task '+(block.done?'done':'')+'"><label><input type="checkbox" data-task-toggle '+pageData(page)+
      ' data-block-id="'+e(block.id)+'"'+(block.done?' checked':'')+'><span>'+e(block.text)+'</span></label>'+
      btn('text',page.title,'page-open',pageData(page),'button plain')+'</div>').join('')+
      (tasks.length?'':'<p class="empty">Las tareas que agregues a tus páginas aparecerán aquí.</p>')+'</div></div>';
}
function render() {
  if (!s.space) return;
  const scroll = root.querySelector('.kanban')?.scrollLeft;
  const screens={home:homePage,boards:boardsPage,activity:activityPage,pages:pagesView,tasks:tasksView,
    page:()=>pageView(pageNow()),kanban:()=>boardNow()?kanban(boardNow()):boardsPage()};
  const contents = (screens[s.view] || homePage)();
  root.innerHTML = '<div class="shell">'+sidebar()+(s.side?'<button class="side-shade" data-action="toggle-sidebar" aria-label="Cerrar menú"></button>':'')+
    '<main class="main" id="main">'+topbar()+contents+'</main></div>';
  const lane = root.querySelector('.kanban');
  if (lane && scroll) lane.scrollLeft = scroll;
  const host=root.querySelector('[data-page-editor]');
  editor.mount(host,s.space.id,host?pageNow():null);
}
function errorPage(message) {
  root.innerHTML = '<main class="welcome"><div>'+brand()+'<h1>Tu trabajo, en Colum.</h1><p>'+e(message)+'</p>'+
    '<button class="button primary" type="button" data-action="retry">Volver a intentar</button></div></main>';
}
function modal(title, body, wide = false) {
  if (!dialog.open) returnFocus = document.activeElement;
  dialog.className = wide ? 'dialog wide' : 'dialog';
  dialog.innerHTML = '<div class="dialog-title"><h2 id="dialog-title">'+e(title)+'</h2>'+square('close','Cerrar','close-dialog')+'</div>'+body;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('[autofocus]')?.focus();
}
function closeModal() { if (dialog.open) dialog.close(); }
dialog.addEventListener('click', event => { if (event.target === dialog) closeModal(); });
dialog.addEventListener('close', () => {
  if (returnFocus?.isConnected) returnFocus.focus();
});
const input = (label,name,value = '',extra = '') => '<label class="field"><span>'+label+'</span><input name="'+name+'" value="'+e(value)+'" '+extra+'></label>';
const select = (label,name,choices,selected,extra = '') => '<label class="field"><span>'+label+'</span><select name="'+name+'" '+extra+'>'+makeOptions(choices,selected)+'</select></label>';
const textarea = (label,name,value,max) => '<label class="field"><span>'+label+'</span><textarea name="'+name+'" maxlength="'+max+'">'+e(value)+'</textarea></label>';
const form = (action, content, label, extra = '', footer = '') => '<form data-form="'+action+'" '+extra+'><div class="dialog-body">'+content+
  '<div class="form-error" role="alert" hidden></div></div><div class="dialog-footer">'+footer+
  '<button class="button" type="button" data-action="close-dialog">Cancelar</button><button class="button primary" type="submit">'+e(label)+'</button></div></form>';
const menuItems = items => '<div class="dialog-body option-list">'+items.join('')+'</div>';
const menuBtn = (glyph,label,action,extra='',danger=false) => btn(glyph,label,action,extra,'menu-item'+(danger?' danger':''));
const noMatch = () => notify('Ese elemento ya no está disponible.');
const boardData = board => 'data-board="'+e(board.id)+'"';

function boardForm(board) {
  modal(board?'Editar tablero':'Nuevo tablero',form(board?'board.edit':'board.add',
    input('Nombre','title',board?.title,'required maxlength="90" autofocus placeholder="Ej. Proyecto de marca"')+
    textarea('Descripción','description',board?.description,420)+
    '<fieldset class="covers"><legend>Portada</legend>'+Object.entries(themes).map(([value,label])=>
      '<label><input type="radio" name="theme" value="'+value+'" '+((board?.theme || 'indigo')===value?'checked':'')+'><span class="theme-'+value+'"></span><small>'+label+'</small></label>').join('')+'</fieldset>',
    board?'Guardar cambios':'Crear tablero',board?boardData(board):''));
}
function listForm(board,list) {
  modal(list?'Editar lista':'Nueva lista',form(list?'list.edit':'list.add',
    input('Nombre','title',list?.title,'required maxlength="65" autofocus placeholder="Ej. Pendiente de aprobación"')+
    select('Color','color',colors,list?.color||'gray')+(list?'<p class="hint">Las listas verdes se cuentan como completadas en el panel.</p>':''),
    list?'Guardar cambios':'Crear lista',list?itemData(board,list):boardData(board)));
}
function checklistRow(item = {id:crypto.randomUUID(),title:'',done:false}) {
  return '<div class="check-row" data-check-id="'+e(item.id)+'"><input type="checkbox" aria-label="Marcar elemento como completado" '+(item.done?'checked':'')+'>'+
    '<input type="text" name="item" value="'+e(item.title)+'" maxlength="160" aria-label="Texto del elemento" placeholder="Describe el paso">'+
    square('close','Quitar elemento','check-remove')+'</div>';
}
function cardForm(board,list,card) {
  if (!board.lists.length) {
    modal('Nueva tarjeta','<div class="dialog-body"><p>Crea una lista para guardar la primera tarjeta.</p>'+btn('plus','Nueva lista','list-add',boardData(board),'button primary')+'</div>');
    return;
  }
  const source = list || board.lists[0];
  const destinations = Object.fromEntries(board.lists.map(l=>[l.id,l.title]));
  const choices = {'':'Sin responsable',...Object.fromEntries(people().map(p=>[p.id,p.name]))};
  if (card?.assignee && !Object.hasOwn(choices,card.assignee)) choices[card.assignee]='Miembro eliminado';
  const history = card?'<details class="card-history"><summary>'+icon('activity',16)+' Actividad de la tarjeta</summary><ul>'+activityItems(s.space.activity.filter(event=>event.card===card.id))+'</ul></details>':'';
  modal(card?'Tarjeta CLM-'+card.number:'Nueva tarjeta',form(card?'card.edit':'card.add',
    input('Título','title',card?.title,'required maxlength="120" autofocus placeholder="¿Qué hay que hacer?"')+
    textarea('Descripción','description',card?.description,5000)+
    '<div class="field-grid">'+select('Lista','destination',destinations,source.id)+select('Prioridad','priority',priorityNames,card?.priority||'none')+
    select('Etiqueta','label',{'':'Sin etiqueta',...Object.fromEntries(Object.keys(tagStyles).map(label=>[label,label]))},card?.label||'')+
    select('Responsable','assignee',choices,card?.assignee||'')+input('Vencimiento','due',card?.due,'type="date"')+'</div>'+
    '<section class="checklist"><h3>Lista de verificación</h3><div data-checklist>'+(card?.checklist||[]).map(checklistRow).join('')+'</div>'+
    btn('plus','Añadir elemento','check-add','','button plain')+'</section>'+history,
    card?'Guardar cambios':'Crear tarjeta',itemData(board,source,card),
    card?'<div class="footer-left">'+square('duplicate','Duplicar tarjeta','card-copy',itemData(board,source,card))+
      square('trash','Eliminar tarjeta','card-delete',itemData(board,source,card))+'</div>':''),true);
}
function filtersForm() {
  const selected = s.filters;
  modal('Filtrar tarjetas',form('filter',
    select('Prioridad','priority',{'':'Cualquier prioridad',...priorityNames},selected.priority)+
    select('Responsable','assignee',{'':'Cualquier responsable','none':'Sin responsable',...Object.fromEntries(people().map(p=>[p.id,p.name]))},selected.assignee)+
    select('Vencimiento','due',{'':'Cualquier fecha',late:'Vencidas',today:'Hoy',upcoming:'Próximas',none:'Sin fecha'},selected.due)+
    select('Etiqueta','label',{'':'Cualquier etiqueta',...Object.fromEntries(Object.keys(tagStyles).map(label=>[label,label]))},selected.label),
    'Aplicar filtros','',filterActive()?'<div class="footer-left">'+btn('close','Limpiar','reset-filters','','button plain')+'</div>':''));
}
function searchForm() {
  const scope=s.view==='kanban'?'este tablero':['page','pages','tasks'].includes(s.view)?'las páginas':'los tableros';
  modal('Buscar en '+scope,form('search',
    input('Buscar','query',s.query,'type="search" autofocus maxlength="120" placeholder="Escribe un título o una palabra clave"'),'Buscar'));
}
function confirmAction(title, message, type, attrs) {
  modal(title,form(type,'<p>'+e(message)+'</p>','Eliminar',attrs));
  dialog.querySelector('button[type="submit"]').classList.add('destructive');
}
function toggleFavorite(board) {
  const key = s.space.id + '/' + board.id;
  const found = s.favorites.includes(key);
  s.favorites = found?s.favorites.filter(value=>value!==key):[...s.favorites,key];
  memory.set('favorites',s.favorites);
  render();
  notify(found?'Tablero eliminado de favoritos.':'Tablero marcado como favorito.');
}
function resetBoard() {
  s.query = '';
  s.filters = {priority:'',assignee:'',due:'',label:''};
  s.boardStart = '';
  s.boardEnd = '';
}
function routeHash() {
  const hash = location.hash.slice(1);
  if (hash.startsWith('tablero/')) {
    const id = hash.slice(8);
    return s.space?.boards.some(board=>board.id===id)?{ view:'kanban', id }:{view:'boards'};
  }
  if (hash.startsWith('pagina/')) {
    const id=hash.slice(7);
    return pages().some(page=>page.id===id)?{view:'page',id}:{view:'pages'};
  }
  const views=['home','boards','activity','pages','tasks'];
  return { view:views.includes(hash)?hash:null };
}
function navigate(view, id = null, updateLocation = true) {
  closeModal();
  s.menu = null;
  s.side = false;
  if (s.view!==view || (id && id!==(view==='page'?s.pageId:s.boardId))) resetBoard();
  s.view = view;
  if (id && view==='page') s.pageId = id;
  if (id && view==='kanban') s.boardId = id;
  if (updateLocation) {
    const hash = view==='home'?'':view==='kanban'?'#tablero/'+id:view==='page'?'#pagina/'+id:'#'+view;
    if (location.hash!==hash) history.pushState(null,'',location.pathname+location.search+hash);
  }
  render();
}
async function loadSpace(id, initial = false) {
  const space = await api('workspace?id='+encodeURIComponent(id));
  s.space = space;
  resetBoard();
  memory.set('workspace',id);
  const route = initial ? routeHash() : {};
  navigate(route.view || 'home', route.id, !initial);
}
async function refreshSpaces() {
  const result = await api('bootstrap');
  s.spaces = result.spaces;
}
async function boot() {
  try {
    await refreshSpaces();
    let id = params.get('workspace') || memory.get('workspace') || s.spaces[0].id;
    if (!s.spaces.some(space=>space.id===id)) id = s.spaces[0].id;
    await loadSpace(id, true);
  } catch (error) { errorPage(error.message); }
}

async function mutate(type, data, value = {}) {
  const workspace = s.space.id;
  const result = await api('actions',{ type, workspace, board:data.board, list:data.list, card:data.card, page:data.page, value });
  if (s.space.id===workspace && s.space.revision<=result.space.revision) s.space = result.space;
  return result;
}
const success = {
  'board.add':'Tablero creado.', 'board.edit':'Tablero actualizado.', 'board.delete':'Tablero eliminado.',
  'list.add':'Lista creada.', 'list.edit':'Lista actualizada.', 'list.delete':'Lista eliminada.',
  'list.copy':'Lista duplicada.', 'list.move':'Lista reordenada.', 'card.add':'Tarjeta creada.',
  'card.edit':'Tarjeta actualizada.', 'card.delete':'Tarjeta eliminada.', 'card.copy':'Tarjeta duplicada.',
  'card.move':'Tarjeta movida.', 'workspace.edit':'Espacio actualizado.',
  'page.add':'Página creada.', 'page.delete':'Página eliminada.', 'page.task.add':'Tarea creada.'
};
async function save(type, data, value) {
  const result = await mutate(type,data,value);
  if (type==='board.add') navigate('kanban',result.created);
  else if (type==='board.delete') navigate('boards');
  else if (type==='page.add') navigate('page',result.created);
  else if (type==='page.delete') { editor.forget(s.space.id,data.page); navigate('pages'); }
  else render();
  notify(success[type] || 'Cambios guardados.');
  return result;
}

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  const data = button.dataset;
  const board = s.space?.boards.find(b=>b.id===data.board) || boardNow();
  const list = board?.lists.find(l=>l.id===data.list);
  const card = list?.cards.find(c=>c.id===data.card);
  try {
    switch (action) {
      case 'retry': return boot();
      case 'navigate': return navigate(data.view);
      case 'open-board': return navigate('kanban',data.board);
      case 'page-open': return navigate('page',data.page);
      case 'page-add': return modal(data.page?'Nueva subpágina':'Nueva página',form('page.add',
        input('Título','title','','required maxlength="120" autofocus placeholder="Ej. Plan del proyecto"'),
        'Crear página',data.page?'data-parent="'+e(data.page)+'"':''));
      case 'page-delete': {
        const page=pages().find(item=>item.id===data.page);
        return page?confirmAction('Eliminar página','Se eliminará «'+page.title+'» y su contenido. Sus subpáginas se conservarán.','page.delete',pageData(page)):noMatch();
      }
      case 'page-task-add':
        if (!pages().length) return modal('Nueva página',form('page.add',
          input('Título','title','','required maxlength="120" autofocus'),'Crear página'));
        return modal('Nueva tarea',form('page.task.add',
          input('Tarea','title','','required maxlength="250" autofocus')+
          select('Página','page',Object.fromEntries(pages().map(page=>[page.id,page.title])),pages()[0].id),'Crear tarea'));
      case 'toggle-sidebar': s.side=!s.side; return render();
      case 'close-dialog': return closeModal();
      case 'search': return searchForm();
      case 'board-filters': return modal('Filtrar tableros por fecha',form('board-filter',
        input('Creados desde','start',s.boardStart,'type="date"')+input('Creados hasta','end',s.boardEnd,'type="date"'),'Aplicar filtros'));
      case 'clear-query': s.query=''; return render();
      case 'clear-board-query': resetBoard(); return render();
      case 'board-mode': s.boardMode=data.mode; return render();
      case 'dashboard-mode': s.mode=data.mode; return render();
      case 'filters': return filtersForm();
      case 'reset-filters': s.filters={priority:'',assignee:'',due:'',label:''}; closeModal(); return render();
      case 'favorite': return board?toggleFavorite(board):noMatch();
      case 'board-add': return boardForm();
      case 'board-edit': return board?boardForm(board):noMatch();
      case 'board-menu': return board?modal('Opciones del tablero',menuItems([
        menuBtn('edit','Editar tablero','board-edit',boardData(board)),
        menuBtn('activity','Actividad del tablero','board-activity',boardData(board)),
        ...(canAdmin()?[menuBtn('trash','Eliminar tablero','board-delete',boardData(board),true)]:[])
      ])):noMatch();
      case 'board-activity':
        navigate('activity'); s.menu={kind:'activity-list',id:board.id};
        return render();
      case 'board-delete': return confirmAction('Eliminar tablero','Se eliminarán el tablero y todas sus tarjetas.','board.delete',boardData(board));
      case 'list-add': return board?listForm(board):noMatch();
      case 'list-edit': return list?listForm(board,list):noMatch();
      case 'list-menu': {
        if (!list) return noMatch();
        const idx=board.lists.indexOf(list);
        return modal(list.title,menuItems([
          menuBtn('plus','Añadir tarjeta','card-add',itemData(board,list)),
          menuBtn('edit','Editar lista','list-edit',itemData(board,list)),
          menuBtn('duplicate','Duplicar lista','list-copy',itemData(board,list)),
          ...(idx>0?[menuBtn('left','Mover a la izquierda','list-shift',itemData(board,list)+' data-direction="-1"')]:[]),
          ...(idx<board.lists.length-1?[menuBtn('next','Mover a la derecha','list-shift',itemData(board,list)+' data-direction="1"')]:[]),
          menuBtn('trash','Eliminar lista','list-delete',itemData(board,list),true)
        ]));
      }
      case 'list-copy': await save('list.copy',data); return closeModal();
      case 'list-shift': {
        const idx=board.lists.indexOf(list);
        await save('list.move',data,{before:board.lists[idx+(data.direction==='1'?2:-1)]?.id||''});
        return closeModal();
      }
      case 'list-delete': return list?confirmAction('Eliminar lista','Se eliminarán la lista y todas sus tarjetas.','list.delete',itemData(board,list)):noMatch();
      case 'card-add': return board?cardForm(board,list):noMatch();
      case 'card-edit': return card?cardForm(board,list,card):noMatch();
      case 'card-copy': await save('card.copy',data); return closeModal();
      case 'card-delete': return card?confirmAction('Eliminar tarjeta','Se eliminará «'+card.title+'».','card.delete',itemData(board,list,card)):noMatch();
      case 'check-add': {
        const group=dialog.querySelector('[data-checklist]');
        if (group.children.length>=40) return notify('Puedes añadir hasta 40 elementos.');
        group.insertAdjacentHTML('beforeend',checklistRow()); return group.lastElementChild.querySelector('[name="item"]').focus();
      }
      case 'check-remove': return button.closest('.check-row').remove();
      case 'workspaces': return modal('Espacios de trabajo',menuItems([
        ...s.spaces.map(space=>menuBtn(s.space.id===space.id?'check':'grid',space.name,'choose-workspace','data-id="'+e(space.id)+'"')),
        menuBtn('plus','Crear espacio','workspace-add'),
      ]));
      case 'choose-workspace': await loadSpace(data.id); return closeModal();
      case 'workspace-add': return modal('Nuevo espacio',form('workspace-add',
        input('Nombre del espacio','title','','required maxlength="65" autofocus'),'Crear espacio'));
      case 'workspace-settings': return canAdmin()?modal('Ajustes del espacio',form('workspace.edit',
        input('Nombre del espacio','title',s.space.name,'required maxlength="65" autofocus'),'Guardar cambios')):
        modal('Ajustes del espacio','<div class="dialog-body"><p>'+e(s.space.name)+'</p></div>');

    }
  } catch (error) { notify(error.message); }
});

document.addEventListener('submit', async event => {
  const element = event.target.closest('[data-form]');
  if (!element) return;
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(element));
  const type = element.dataset.form;
  const errorBox = element.querySelector('.form-error');
  errorBox.hidden = true;
  const submit = element.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    if (type==='filter') { s.filters=fields; render(); }
    else if (type==='search') {
      if (['page','pages','tasks'].includes(s.view)) navigate('pages');
      else if (s.view!=='kanban' && s.view!=='boards') navigate('boards');
      s.query=fields.query.trim(); render();
    }
    else if (type==='board-filter') {
      if (fields.start && fields.end && fields.start>fields.end) throw new Error('La fecha inicial debe ser anterior a la fecha final.');
      s.boardStart=fields.start; s.boardEnd=fields.end; render();
    } else if (type==='workspace-add') {
      const result=await api('workspaces',{title:fields.title});
      await refreshSpaces(); await loadSpace(result.id); notify('Espacio creado.');
    } else {
      const data={...element.dataset};
      if (type==='page.add') fields.parent=data.parent;
      if (type==='page.task.add') data.page=fields.page;
      if (type==='card.add'||type==='card.edit') {
        fields.checklist=[...element.querySelectorAll('.check-row')].map(row=>({
          id:row.dataset.checkId,title:row.querySelector('[name="item"]').value.trim(),done:row.querySelector('[type="checkbox"]').checked
        })).filter(item=>item.title);
        delete fields.item;
        if (type==='card.add') data.list=fields.destination;
      }
      await save(type,data,fields);
      if (type==='workspace.edit') await refreshSpaces();
    }
    closeModal();
  } catch (error) {
    if (errorBox.isConnected) { errorBox.textContent=error.message; errorBox.hidden=false; }
    else notify(error.message);
  } finally { submit.disabled=false; }
});

document.addEventListener('change', async event => {
  const field=event.target.closest('[data-task-toggle]');
  if (!field) return;
  field.disabled=true;
  try {
    await mutate('page.task',field.dataset,{block:field.dataset.blockId,done:field.checked});
    render();
  } catch (error) {
    field.checked=!field.checked;
    notify(error.message);
  } finally { field.disabled=false; }
});

document.addEventListener('keydown', event => {
  if (event.key==='/' && !event.ctrlKey && !event.altKey && !event.metaKey && !dialog.open &&
    !event.target.closest('input,textarea,select,[contenteditable]') && s.space) {
    event.preventDefault();
    searchForm();
  }
});
window.addEventListener('popstate', () => {
  if (!s.space) return;
  const route=routeHash();
  navigate(route.view||'home',route.id,false);
});
document.addEventListener('dragstart', event => {
  const target=event.target.closest('[data-drag]');
  if (!target || (target.dataset.drag==='list' && event.target.closest('button'))) return;
  drag={type:target.dataset.drag,board:target.dataset.board,list:target.dataset.list,card:target.dataset.card};
  event.dataTransfer.effectAllowed='move';
  event.dataTransfer.setData('text/plain',drag.card||drag.list);
  target.classList.add('dragging');
});
function clearDrop() {
  document.querySelectorAll('.drop-active,.drop-before,.drop-after').forEach(node=>node.classList.remove('drop-active','drop-before','drop-after'));
}
document.addEventListener('dragover', event => {
  if (!drag) return;
  const lane=event.target.closest('[data-drop-list]');
  if (!lane || lane.dataset.board!==drag.board) return;
  event.preventDefault();
  event.dataTransfer.dropEffect='move';
  clearDrop();
  const target=drag.type==='card'?event.target.closest('[data-drag="card"]'):lane;
  if (!target) { lane.classList.add('drop-active'); return; }
  const box=target.getBoundingClientRect();
  const before=drag.type==='card'?event.clientY<box.top+box.height/2:event.clientX<box.left+box.width/2;
  target.classList.add(before?'drop-before':'drop-after');
});
document.addEventListener('drop', async event => {
  if (!drag) return;
  const lane=event.target.closest('[data-drop-list]');
  const board=boardNow();
  if (!lane || !board || board.id!==drag.board || lane.dataset.board!==drag.board) return;
  event.preventDefault();
  const data=drag;
  drag=null;
  const destination=board.lists.find(list=>list.id===lane.dataset.dropList);
  const target=data.type==='card'?event.target.closest('[data-drag="card"]'):lane;
  const after=target?.classList.contains('drop-after');
  clearDrop();
  document.querySelector('.dragging')?.classList.remove('dragging');
  if (!destination) return;
  try {
    if (data.type==='list') {
      if (data.list===destination.id) return;
      const others=board.lists.filter(list=>list.id!==data.list);
      const index=others.findIndex(list=>list.id===destination.id);
      await save('list.move',data,{before:others[index+(after?1:0)]?.id||''});
    } else {
      const id=target?.dataset.card;
      if (id===data.card) return;
      const others=destination.cards.filter(card=>card.id!==data.card);
      const index=others.findIndex(card=>card.id===id);
      const before=index<0?'':others[index+(after?1:0)]?.id||'';
      await save('card.move',data,{destination:destination.id,before});
    }
  } catch (error) { notify(error.message); }
});
document.addEventListener('dragend', () => {
  drag=null;
  clearDrop();
  document.querySelector('.dragging')?.classList.remove('dragging');
});
setInterval(async () => {
  if (!s.space || document.hidden || dialog.open || drag || s.side || editor.editing()) return;
  const id=s.space.id;
  try {
    const snapshot=await api('workspace?id='+encodeURIComponent(id));
    if (s.space.id!==id || snapshot.revision<s.space.revision || editor.editing()) return;
    if (snapshot.revision===s.space.revision && JSON.stringify(snapshot.members)===JSON.stringify(s.space.members)) return;
    s.space=snapshot;
    if (s.view==='kanban'&&!boardNow()) navigate('boards');
    else if (s.view==='page'&&!pageNow()) navigate('pages');
    else render();
  } catch (error) {
    if (error.status===404 && s.space.id===id) {
      await refreshSpaces();
      await loadSpace(s.spaces[0].id);
      notify('Tu acceso al espacio cambió.');
    }
  }
},15000);
void boot();


