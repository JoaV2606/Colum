const priorities = ['none', 'low', 'medium', 'high'];
const themes = ['indigo', 'forest', 'dawn', 'ocean', 'plum'];
const labels = ['Diseño', 'Producto', 'Desarrollo', 'Investigación', 'Marketing'];
const blockTypes = ['paragraph', 'heading', 'task', 'code'];
export const now = () => new Date().toISOString();
export const uid = () => crypto.randomUUID();
const dateFromToday = offset => {
  const date = new Date();
  // Use the workspace's displayed calendar date for the example data.
  const local = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Lima' }).format(date);
  const day = new Date(local + 'T12:00:00Z');
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
};

export function demo(name = 'Alex Morgan') {
  let serial = 0;
  const task = (title, label, priority, assignee, due, description = '', checklist = []) => ({
    id: 'task-' + ++serial, number: serial, title, label, priority, assignee,
    due: Number.isInteger(due) ? dateFromToday(due) : '', description,
    checklist: checklist.map(([title, done]) => ({ id: uid(), title, done })), createdAt: now()
  });
  const board = {
    id: 'launch', title: 'Lanzamiento de producto', theme: 'indigo', icon: 'rocket',
    description: 'Diseño, desarrollo y entrega de la primera versión de Colum.', createdAt: now(),
    lists: [
      { id: 'todo', title: 'Por hacer', color: 'gray', cards: [
        task('Mapear el flujo de registro', 'Investigación', 'medium', 'demo-lucia', 3, 'Revisar el recorrido completo desde la página de inicio hasta el primer tablero.'),
        task('Redactar los correos de bienvenida', 'Marketing', 'low', 'demo-diego', 6, '', [['Primer borrador', true], ['Revisión del equipo', false], ['Versión final', false]]),
        task('Definir métricas del lanzamiento', 'Producto', 'medium', '', 8)
      ] },
      { id: 'doing', title: 'En progreso', color: 'purple', cards: [
        task('Diseñar la página principal', 'Diseño', 'high', 'demo-lucia', 1, 'Preparar el diseño responsivo y sus estados.', [['Versión de escritorio', true], ['Versión móvil', false], ['Revisión', false]]),
        task('Construir el sistema de componentes', 'Desarrollo', 'medium', 'demo-mateo', 4, 'Documentar los botones, menús y formularios de la interfaz.'),
        task('Configurar eventos de analítica', 'Desarrollo', 'low', 'demo-diego', 7)
      ] },
      { id: 'review', title: 'En revisión', color: 'amber', cards: [
        task('Validar el flujo de onboarding', 'Producto', 'high', 'demo-mateo', 2, 'Revisar con el equipo las pruebas iniciales.'),
        task('Revisar textos de la interfaz', 'Marketing', 'medium', 'demo-diego', 5)
      ] },
      { id: 'done', title: 'Completado', color: 'green', cards: [
        task('Crear la identidad visual', 'Diseño', 'none', 'demo-lucia', null, 'Guía de color, tipografía y marca aprobada.'),
        task('Entrevistar a usuarios piloto', 'Investigación', 'none', 'demo-mateo', null),
        task('Preparar el repositorio inicial', 'Desarrollo', 'none', 'demo-diego', null)
      ] }
    ]
  };
  const blank = (id, title, icon, theme, description) => ({ id, title, icon, theme, description, createdAt: now(), lists: defaults() });
  return { name: 'Estudio Norte', counter: serial, boards: [
    board,
    blank('site', 'Rediseño web', 'layers', 'ocean', 'Planificación del nuevo sitio del estudio.'),
    blank('content', 'Contenido y comunidad', 'spark', 'dawn', 'Contenido editorial y actividades de comunidad.')
  ], samples: [
    { id: 'demo-lucia', name: 'Lucía Vega' }, { id: 'demo-mateo', name: 'Mateo Ruiz' }, { id: 'demo-diego', name: 'Diego Torres' }
  ], activity: [{ id: 'example', at: now(), actor: name, board: 'launch', text: 'Creó el tablero Lanzamiento de producto' }] };
}

const defaults = () => [
  { id: uid(), title: 'Por hacer', color: 'gray', cards: [] },
  { id: uid(), title: 'En progreso', color: 'purple', cards: [] },
  { id: uid(), title: 'Completado', color: 'green', cards: [] }
];
export const text = (input, max, required = false) => {
  if (typeof input !== 'string' || input.length > max || (required && !input.trim())) {
    throw new Problem(400, 'Revisa los campos del formulario.');
  }
  return input.trim();
};
export class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const pick = (values, input, fallback) => values.includes(input) ? input : fallback;
const must = (object, message) => {
  if (!object) throw new Problem(404, message);
  return object;
};
const boardBy = (state, id) => must(state.boards.find(board => board.id === id), 'El tablero ya no está disponible.');
const byId = (array, id) => must(array.find(item => item.id === id), 'El elemento ya no está disponible.');
const omit = (items, id) => items.filter(item => item.id !== id);
export const log = (state, actor, details) => {
  state.activity.unshift({ ...details, actor: actor.name, id: uid(), at: now() });
  state.activity = state.activity.slice(0, 350);
};

export function demoPages() {
  return [{
    id: 'bienvenida', parent: '', title: 'Cuaderno de proyecto', revision: 0, updatedAt: now(),
    blocks: [
      { id: uid(), type: 'heading', text: 'Planea tu próxima entrega', done: false },
      { id: uid(), type: 'paragraph', text: 'Usa esta página para registrar decisiones y convertir los siguientes pasos en tareas.', done: false },
      { id: uid(), type: 'task', text: 'Preparar la primera versión', done: true },
      { id: uid(), type: 'task', text: 'Añadir una página para el próximo proyecto', done: false }
    ]
  }];
}

function updatePage(state, action) {
  const { type, value } = action;
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Problem(400, 'Revisa los datos de la página.');
  const pages = state.pages ??= [];
  if (type === 'page.add') {
    const parent = value.parent ? byId(pages, value.parent).id : '';
    const page = { id: uid(), parent, title: text(value.title, 120, true), revision: 0, updatedAt: now(),
      blocks: [{ id: uid(), type: 'paragraph', text: '', done: false }] };
    pages.push(page);
    return { page: page.id, created: page.id, text: 'Creó la página ' + page.title };
  }
  const page = byId(pages, action.page);
  if (type === 'page.delete') {
    for (const child of pages) {
      if (child.parent === page.id) child.parent = page.parent;
    }
    state.pages = omit(pages, page.id);
    return { page: page.id, text: 'Eliminó la página ' + page.title };
  }
  if (type === 'page.save') {
    if (value.revision !== page.revision) throw new Problem(409, 'La página cambió en otra pestaña.');
    if (!Array.isArray(value.blocks) || value.blocks.length > 100) throw new Problem(400, 'Una página admite hasta 100 bloques.');
    const ids = new Set();
    const blocks = value.blocks.map(block => {
      if (!block || !blockTypes.includes(block.type) || typeof block.text !== 'string' || block.text.length > 5000) {
        throw new Problem(400, 'Revisa los bloques de la página.');
      }
      const id = text(block.id, 80, true);
      if (ids.has(id)) throw new Problem(400, 'Dos bloques tienen el mismo identificador.');
      ids.add(id);
      return { id, type: block.type, text: block.text, done: block.type === 'task' && block.done === true };
    });
    if (JSON.stringify(blocks).length > 45000) throw new Problem(400, 'Esta página alcanzó su límite de contenido.');
    const title = text(value.title, 120, true);
    if (page.title === title && JSON.stringify(page.blocks) === JSON.stringify(blocks)) return null;
    page.title = title;
    page.blocks = blocks;
  } else if (type === 'page.task') {
    const block = byId(page.blocks, value.block);
    if (block.type !== 'task') throw new Problem(400, 'Ese bloque no es una tarea.');
    if (block.done === (value.done === true)) return null;
    block.done = value.done === true;
  } else if (type === 'page.task.add') {
    if (page.blocks.length >= 100) throw new Problem(400, 'Una página admite hasta 100 bloques.');
    const block = { id: uid(), type: 'task', text: text(value.title, 250, true), done: false };
    if (JSON.stringify([...page.blocks, block]).length > 45000) throw new Problem(400, 'Esta página alcanzó su límite de contenido.');
    page.blocks.push(block);
  } else throw new Problem(400, 'Esa acción no está disponible.');
  page.revision++;
  page.updatedAt = now();
  return { page: page.id, silent: type === 'page.save',
    text: type === 'page.task' ? 'Actualizó una tarea en ' + page.title : 'Editó la página ' + page.title };
}

function reorder(items, item, before) {
  if (before === item.id) return;
  const old = items.findIndex(entry => entry.id === item.id);
  if (old >= 0) items.splice(old, 1);
  const target = items.findIndex(entry => entry.id === before);
  items.splice(target < 0 ? items.length : target, 0, item);
}

export function updateState(state, action, people) {
  const { type, value = {} } = action;
  if (typeof type === 'string' && type.startsWith('page.')) return updatePage(state, { ...action, value });
  if (type === 'workspace.edit') {
    state.name = text(value.title, 65, true);
    return { text: 'Cambió el nombre del espacio' };
  }
  if (type === 'board.add') {
    const board = { id: uid(), title: text(value.title, 90, true), description: text(value.description ?? '', 420),
      icon: 'layers', theme: pick(themes, value.theme, 'indigo'), lists: defaults(), createdAt: now() };
    state.boards.push(board);
    return { board: board.id, created: board.id, text: 'Creó el tablero ' + board.title };
  }
  const board = boardBy(state, action.board);
  const entry = { board: board.id };
  if (type === 'board.edit') {
    board.title = text(value.title, 90, true);
    board.theme = pick(themes, value.theme, board.theme);
    board.description = text(value.description ?? '', 420);
    return { ...entry, text: 'Editó el tablero ' + board.title };
  }
  if (type === 'board.delete') {
    state.boards = omit(state.boards, board.id);
    return { ...entry, text: 'Eliminó el tablero ' + board.title };
  }
  if (type === 'list.add') {
    const title = text(value.title, 65, true);
    board.lists.push({ id: uid(), title, color: pick(['gray', 'purple', 'amber', 'green', 'blue'], value.color, 'gray'), cards: [] });
    return { ...entry, text: 'Creó la lista ' + title };
  }
  const list = byId(board.lists, action.list);
  switch (type) {
    case 'list.edit':
      list.title = text(value.title, 65, true);
      list.color = pick(['gray', 'purple', 'amber', 'green', 'blue'], value.color, list.color);
      return { ...entry, text: 'Editó la lista ' + list.title };
    case 'list.delete':
      board.lists = omit(board.lists, list.id);
      return { ...entry, text: 'Eliminó la lista ' + list.title };
    case 'list.copy': {
      const copy = { ...list, id: uid(), title: (list.title + ' (copia)').slice(0, 65),
        cards: list.cards.map(card => cloneCard(state, card, card.title)) };
      reorder(board.lists, copy, board.lists[board.lists.indexOf(list) + 1]?.id);
      return { ...entry, text: 'Duplicó la lista ' + list.title };
    }
    case 'list.move':
      if (value.before === list.id) return null;
      reorder(board.lists, list, value.before);
      return { ...entry, text: 'Reordenó la lista ' + list.title };
    case 'card.add': {
      const card = { id: uid(), number: ++state.counter, createdAt: now() };
      assignCard(card, value, people);
      list.cards.push(card);
      return { ...entry, card: card.id, created: card.id, text: 'Creó la tarjeta ' + card.title };
    }
  }
  const card = byId(list.cards, action.card);
  const detail = { ...entry, card: card.id };
  switch (type) {
    case 'card.edit': {
      assignCard(card, value, people);
      const destination = value.destination && value.destination !== list.id ? byId(board.lists, value.destination) : list;
      if (destination !== list) {
        list.cards = omit(list.cards, card.id);
        destination.cards.push(card);
      }
      return { ...detail, text: 'Editó la tarjeta ' + card.title + (destination === list ? '' : ' y la movió a ' + destination.title) };
    }
    case 'card.delete':
      list.cards = omit(list.cards, card.id);
      return { ...detail, text: 'Eliminó la tarjeta ' + card.title };
    case 'card.copy': {
      const copy = cloneCard(state, card, (card.title + ' (copia)').slice(0, 120));
      list.cards.push(copy);
      return { ...detail, card: copy.id, created: copy.id, text: 'Duplicó la tarjeta ' + card.title };
    }
    case 'card.move': {
      const destination = byId(board.lists, value.destination);
      if (value.before === card.id) return null;
      if (destination !== list) list.cards = omit(list.cards, card.id);
      reorder(destination.cards, card, value.before);
      return { ...detail, text: 'Movió «' + card.title + '» a ' + destination.title };
    }
    default: throw new Problem(400, 'Esa acción no está disponible.');
  }
}

function cloneCard(state, card, title) {
  return { ...card, title, id: uid(), number: ++state.counter, createdAt: now(),
    checklist: card.checklist.map(item => ({ ...item, id: uid() })) };
}
function assignCard(card, value, people) {
  const due = text(value.due ?? '', 10);
  const date = new Date(due + 'T12:00:00Z');
  if (due && (!/^\d{4}-\d{2}-\d{2}$/.test(due) || Number.isNaN(+date) || date.toISOString().slice(0, 10) !== due)) {
    throw new Problem(400, 'Elige una fecha de vencimiento válida.');
  }
  const assignee = text(value.assignee ?? '', 130);
  if (assignee && !people.some(person => person.id === assignee) && assignee !== card.assignee) throw new Problem(400, 'Elige una persona del espacio.');
  const checklist = value.checklist ?? [];
  if (!Array.isArray(checklist) || checklist.length > 40) throw new Problem(400, 'La lista de verificación admite hasta 40 elementos.');
  Object.assign(card, {
    title: text(value.title, 120, true), description: text(value.description ?? '', 5000),
    label: pick(labels, value.label, ''), priority: pick(priorities, value.priority, 'none'), assignee, due,
    checklist: checklist.map(item => ({ id: text(item.id ?? uid(), 64, true), title: text(item.title, 160, true), done: item.done === true }))
  });
}

