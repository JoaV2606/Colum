import { demo, demoPages, log, Problem, text, uid, updateState } from './model.js';

const dbName = 'colum-demo:' + new URL('.', import.meta.url).pathname;
const user = { id: 'browser-demo', name: 'Tú', email: '' };
const personalId = 'inicio';
let database;

function openDatabase() {
  if (database) return database;
  database = new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error('IndexedDB no está disponible. Abre Colum en un navegador con almacenamiento habilitado.'));
      return;
    }
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('workspaces', { keyPath: 'id' });
    request.onerror = () => reject(new Error('No se pudo abrir el almacenamiento de Colum en este navegador.'));
    request.onblocked = () => reject(new Error('Cierra las otras pestañas de Colum y vuelve a intentarlo.'));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        database = null;
      };
      resolve(db);
    };
  }).catch(error => {
    database = null;
    throw error;
  });
  return database;
}

async function withWorkspace(mode, read, apply) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('workspaces', mode);
    const store = transaction.objectStore('workspaces');
    const request = read(store);
    let result, failure;
    transaction.oncomplete = () => resolve(result);
    transaction.onabort = () => reject(failure ?? new Error('El navegador no pudo guardar los cambios.'));
    request.onsuccess = () => {
      try { result = apply(request.result, store); }
      catch (error) {
        failure = error;
        transaction.abort();
      }
    };
  });
}

function workspace(id, state) {
  return { id, revision: 0, role: 'owner', members: [{ id: user.id, name: user.name, role: 'owner' }], ...state };
}
const summary = ({ id, name, role }) => ({ id, name, role });
function requireSpace(space) {
  if (!space) throw new Problem(404, 'El espacio no está disponible en este navegador.');
  for (const member of space.members) {
    if (member.id === user.id) member.name = user.name;
  }
  return space;
}

export async function browserApi(path, input) {
  const url = new URL(path, 'https://colum.invalid/');
  switch (url.pathname) {
    case '/bootstrap':
      return withWorkspace('readwrite', store => store.getAll(), (spaces, store) => {
        if (!spaces.length) {
          const space = workspace(personalId, { ...demo(user.name), name: 'Mi espacio', pages: demoPages() });
          store.add(space);
          spaces = [space];
        }
        return { user, spaces: spaces.map(summary) };
      });
    case '/workspace':
      return withWorkspace('readonly', store => store.get(url.searchParams.get('id') ?? ''), requireSpace);
    case '/workspaces': {
      const space = workspace(uid(), { name: text(input.title, 65, true), boards: [], pages: [], samples: [], counter: 0, activity: [] });
      return withWorkspace('readwrite', store => store.get(space.id), (_, store) => {
        store.add(space);
        return { id: space.id };
      });
    }
    case '/actions':
      return withWorkspace('readwrite', store => store.get(input.workspace), (space, store) => {
        requireSpace(space);
        const event = updateState(space, input, [...space.members, ...space.samples]);
        if (!event) return { space };
        const { created, silent, ...details } = event;
        if (!silent) log(space, user, details);
        space.revision++;
        store.put(space);
        return { space, created };
      });
    default:
      throw new Problem(404, 'Esta acción no forma parte de la demo local.');
  }
}

