const kinds = {
  paragraph: 'Párrafo',
  heading: 'Encabezado',
  task: 'Tarea',
  code: 'Código'
};
const prompts = {
  paragraph: 'Escribe algo o pulsa /',
  heading: 'Encabezado',
  task: 'Escribe una tarea',
  code: 'Escribe código'
};

export function createPageEditor({ escape, icon, persist, latest }) {
  const drafts = new Map();
  let active;
  let host;

  function indicate() {
    if (!active || !host?.isConnected) return;
    const { dirty, busy, warning, conflict } = active;
    host.querySelector('[data-save-state]').textContent = warning ||
      (busy ? 'Guardando…' : dirty ? 'Cambios sin guardar' : 'Guardado');
    host.querySelector('[data-editor="save"]').disabled = busy || conflict;
    host.querySelector('[data-conflict]').hidden = !conflict;
  }

  function queue(draft) {
    clearTimeout(draft.timer);
    draft.timer = setTimeout(() => void save(draft), 420);
  }

  function changed() {
    active.serial++;
    active.dirty = true;
    if (!active.conflict) active.warning = '';
    indicate();
    queue(active);
  }

  async function save(draft) {
    clearTimeout(draft.timer);
    if (!draft.dirty || draft.busy || draft.conflict) return;
    const title = draft.title.trim();
    if (!title) {
      draft.warning = 'Escribe un título para guardar.';
      indicate();
      return;
    }
    draft.busy = true;
    draft.warning = '';
    const serial = draft.serial;
    const value = { title, blocks: structuredClone(draft.blocks), revision: draft.revision };
    indicate();
    try {
      const page = await persist(draft.workspace, draft.id, value);
      draft.revision = page.revision;
      draft.dirty = serial !== draft.serial;
      if (draft.dirty) queue(draft);
      else draft.title = page.title;
    } catch (error) {
      draft.conflict = error.status === 409;
      draft.warning = error.message;
    } finally {
      draft.busy = false;
      indicate();
    }
  }

  function blockMarkup(block, index) {
    const options = Object.entries(kinds).map(([type, label]) =>
      '<option value="'+type+'"'+(type===block.type?' selected':'')+'>'+label+'</option>').join('');
    return '<div class="editor-block is-'+block.type+'" data-block="'+escape(block.id)+'">'+
      '<details class="block-menu"><summary aria-label="Opciones del bloque '+(index+1)+'">'+icon('grip',16)+'</summary>'+
        '<div class="block-options"><label>Tipo de bloque<select data-block-type>'+options+'</select></label>'+
        '<button type="button" data-editor="up"'+(index===0?' disabled':'')+'>Subir</button>'+
        '<button type="button" data-editor="down"'+(index===active.blocks.length-1?' disabled':'')+'>Bajar</button>'+
        '<button type="button" data-editor="remove">Quitar bloque</button></div></details>'+
      (block.type==='task'?'<input type="checkbox" data-block-done aria-label="Completar tarea '+(index+1)+'"'+(block.done?' checked':'')+'>':'')+
      '<textarea rows="1" maxlength="5000" data-block-text aria-label="'+kinds[block.type]+' '+(index+1)+'" placeholder="'+prompts[block.type]+'"'+
      (block.type==='code'?' spellcheck="false"':'')+'>'+escape(block.text)+'</textarea></div>';
  }

  function draw(focusId, focusType = false) {
    host.innerHTML = '<input class="page-title-input" data-page-title maxlength="120" aria-label="Título de la página" placeholder="Título de la página" value="'+escape(active.title)+'">'+
      '<div class="editor-top"><div class="editor-tools"><label class="visually-hidden" for="new-block-type">Tipo del nuevo bloque</label>'+
      '<select id="new-block-type" data-new-kind>'+Object.entries(kinds).map(([type,label])=>'<option value="'+type+'">'+label+'</option>').join('')+'</select>'+
      '<button type="button" class="button" data-editor="add">'+icon('plus',16)+' Añadir bloque</button></div>'+
      '<div class="editor-tools"><span class="save-state" data-save-state role="status"></span>'+
      '<button type="button" class="button" data-editor="save">Guardar</button></div></div>'+
      '<div class="editor-conflict" data-conflict hidden><button type="button" class="button" data-editor="remote">Cargar versión guardada</button>'+
      '<button type="button" class="button primary" data-editor="local">Guardar mi versión</button></div>'+
      '<div class="editor-blocks">'+active.blocks.map(blockMarkup).join('')+'</div>';
    indicate();
    const row = [...host.querySelectorAll('[data-block]')].find(node => node.dataset.block === focusId);
    row?.querySelector(focusType ? '[data-block-type]' : '[data-block-text]')?.focus();
  }

  function group(event) {
    const row = event.target.closest('[data-block]');
    const index = row ? active.blocks.findIndex(block => block.id === row.dataset.block) : -1;
    return { row, index, block: active.blocks[index] };
  }

  function insert(index, type) {
    if (active.blocks.length >= 100) {
      active.warning = 'Una página admite hasta 100 bloques.';
      indicate();
      return;
    }
    const id = crypto.randomUUID();
    active.blocks.splice(index, 0, { id, type, text: '', done: false });
    changed();
    draw(id);
  }

  function onInput(event) {
    if (event.target.matches('[data-page-title]')) active.title = event.target.value;
    else if (event.target.matches('[data-block-text]')) group(event).block.text = event.target.value;
    else return;
    changed();
  }

  function onChange(event) {
    const { block } = group(event);
    if (!block) return;
    if (event.target.matches('[data-block-done]')) block.done = event.target.checked;
    else if (event.target.matches('[data-block-type]')) {
      block.type = event.target.value;
      if (block.type !== 'task') block.done = false;
      draw(block.id);
    } else return;
    changed();
  }

  function onKey(event) {
    const { block, index, row } = group(event);
    if (!block || !event.target.matches('[data-block-text]') || event.isComposing) return;
    if (event.key === '/' && !block.text) {
      event.preventDefault();
      row.querySelector('details').open = true;
      row.querySelector('[data-block-type]').focus();
    }
    if (event.key === 'Enter' && !event.shiftKey && block.type !== 'code') {
      event.preventDefault();
      insert(index + 1, block.type === 'task' ? 'task' : 'paragraph');
    }
  }

  async function resolveConflict(draft, keep) {
    try {
      const page = await latest(draft.workspace, draft.id);
      draft.revision = page.revision;
      draft.conflict = false;
      draft.warning = '';
      if (keep) await save(draft);
      else {
        draft.title = page.title;
        draft.blocks = structuredClone(page.blocks);
        draft.dirty = false;
        if (active === draft && host?.isConnected) draw();
      }
    } catch (error) {
      draft.warning = error.message;
      indicate();
    }
  }

  function onClick(event) {
    const action = event.target.closest('[data-editor]')?.dataset.editor;
    if (!action) return;
    const { block, index } = group(event);
    if (action === 'add') return insert(active.blocks.length, host.querySelector('[data-new-kind]').value);
    if (action === 'save') return void save(active);
    if (action === 'remote' || action === 'local') return void resolveConflict(active, action === 'local');
    if (!block) return;
    active.blocks.splice(index, 1);
    if (action === 'up' || action === 'down') active.blocks.splice(index + (action === 'up' ? -1 : 1), 0, block);
    changed();
    draw(action === 'remove' ? active.blocks[Math.min(index, active.blocks.length - 1)]?.id : block.id);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && active) void save(active);
  });
  window.addEventListener('beforeunload', event => {
    if ([...drafts.values()].some(draft => draft.dirty)) {
      if (active) void save(active);
      event.preventDefault();
      event.returnValue = '';
    }
  });

  return {
    mount(element, workspace, page) {
      const key = page ? workspace + '/' + page.id : '';
      if (active && active.key !== key && active.dirty) void save(active);
      host = element;
      if (!element) { active = undefined; return; }
      active = drafts.get(key);
      if (!active || (!active.dirty && !active.busy && active.revision !== page.revision)) {
        active = { key, workspace, id: page.id, title: page.title, blocks: structuredClone(page.blocks), revision: page.revision, serial: 0 };
        drafts.set(key, active);
      }
      element.addEventListener('click', onClick);
      element.addEventListener('input', onInput);
      element.addEventListener('change', onChange);
      element.addEventListener('keydown', onKey);
      draw();
    },
    flush() { return active ? save(active) : Promise.resolve(); },
    editing() { return Boolean(host?.isConnected && (host.contains(document.activeElement) || active?.dirty)); },
    forget(workspace, id) {
      const draft = drafts.get(workspace + '/' + id);
      clearTimeout(draft?.timer);
      if (draft) draft.dirty = false;
      drafts.delete(workspace + '/' + id);
      if (active === draft) active = undefined;
    }
  };
}

