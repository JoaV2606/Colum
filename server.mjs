const read = (db, sql, ...args) => db.prepare(sql).bind(...args);
const record = (db, sql, ...args) => read(db, sql, ...args).first();
const execute = (db, sql, ...args) => read(db, sql, ...args).run();
const rows = async (db, sql, ...args) => (await read(db, sql, ...args).all()).results;
const changed = result => result.meta.changes;
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
function userFrom(request) {
  const id = request.headers.get('oai-authenticated-user-id');
  if (!id) return null;
  const rawName = request.headers.get('oai-authenticated-user-full-name');
  const email = (request.headers.get('oai-authenticated-user-email') ?? '').toLowerCase();
  let name = rawName;
  if (rawName && request.headers.get('oai-authenticated-user-full-name-encoding') === 'percent-encoded-utf-8') {
    try { name = decodeURIComponent(rawName); } catch { name = rawName; }
  }
  return { id, name: name || email.split('@')[0] || 'Mi perfil', email };
}

async function createSpace(db, user, id, state) {
  await db.batch([
    read(db, 'INSERT OR IGNORE INTO workspaces (id,state) VALUES (?,?)', id, JSON.stringify(state)),
    read(db, "INSERT OR IGNORE INTO members VALUES (?,?,?,?, 'owner')", id, user.id, user.name, user.email)
  ]);
}
async function bootstrap(db, user) {
  const getSpaces = () => rows(db, 'SELECT w.id, w.state, m.role FROM members m JOIN workspaces w ON w.id=m.workspace_id WHERE m.user_id=? ORDER BY w.rowid', user.id);
  let spaces = await getSpaces();
  if (!spaces.length) {
    await createSpace(db, user, 'personal:' + user.id, demo(user.name));
    spaces = await getSpaces();
  }
  return { user, spaces: spaces.map(space => ({ id: space.id, name: JSON.parse(space.state).name, role: space.role })) };
}
async function membership(db, id, user) {
  const row = await record(db, 'SELECT w.*, m.role FROM workspaces w JOIN members m ON w.id=m.workspace_id WHERE w.id=? AND m.user_id=?', id, user.id);
  if (!row) throw new Problem(404, 'No tienes acceso a este espacio.');
  return row;
}
const members = (db, id) => rows(db, 'SELECT user_id AS id, name, role FROM members WHERE workspace_id=? ORDER BY rowid', id);
const publicSpace = async (db, row) => ({
  id: row.id, revision: row.revision, role: row.role, ...JSON.parse(row.state), members: await members(db, row.id)
});
function admin(row, ownerOnly = false) {
  if (row.role !== 'owner' && (ownerOnly || row.role !== 'admin')) throw new Problem(403, 'Esta acción requiere permisos de administración.');
}

async function acceptInvite(db, user, code) {
  if (!user.email) throw new Problem(403, 'Tu cuenta necesita un correo verificado.');
  const invite = await record(db, 'SELECT workspace_id FROM invites WHERE code=? AND email=? AND expires>?', code, user.email, Date.now());
  if (!invite) throw new Problem(404, 'La invitación venció o pertenece a otra cuenta.');
  await db.batch([
    read(db, 'INSERT OR IGNORE INTO members SELECT workspace_id, ?, ?, ?, role FROM invites WHERE code=? AND email=? AND expires>?',
      user.id, user.name, user.email, code, user.email, Date.now()),
    read(db, 'DELETE FROM invites WHERE code=? AND email=?', code, user.email)
  ]);
  return { id: (await membership(db, invite.workspace_id, user)).id };
}

async function api(request, env, user, url) {
  const db = env.DB;
  if (!user) throw new Problem(401, 'Inicia sesión para abrir Colum.');
  const { pathname, searchParams } = url;
  if (request.method === 'GET' && pathname === '/api/bootstrap') return bootstrap(db, user);
  if (request.method === 'GET' && pathname === '/api/workspace') return publicSpace(db, await membership(db, searchParams.get('id'), user));
  if (request.method !== 'POST') throw new Problem(404, 'Ruta desconocida.');
  const source = await request.text();
  if (source.length > 60000) throw new Problem(413, 'La solicitud contiene demasiados datos.');
  let input;
  try { input = JSON.parse(source); } catch { throw new Problem(400, 'La solicitud no es válida.'); }
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Problem(400, 'La solicitud no es válida.');
  if (pathname === '/api/workspaces') {
    const id = uid();
    const title = text(input.title, 65, true);
    await createSpace(db, user, id, { name: title, boards: [], samples: [], counter: 0, activity: [] });
    return { id };
  }
  if (pathname === '/api/join') return acceptInvite(db, user, text(input.code, 100, true));
  let row = await membership(db, input.workspace ?? '', user);
  if (pathname === '/api/invites') {
    admin(row);
    const email = text(input.email, 254, true).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Problem(400, 'Escribe un correo válido.');
    if (await record(db, 'SELECT 1 FROM members WHERE workspace_id=? AND email=?', row.id, email)) throw new Problem(409, 'Esa persona ya tiene acceso al espacio.');
    const code = uid();
    await execute(db, 'INSERT INTO invites VALUES (?,?,?,?,?)', code, row.id, email,
      row.role === 'owner' && input.role === 'admin' ? 'admin' : 'member', Date.now() + 7 * 86400000);
    return { url: url.origin + '/?invite=' + code };
  }
  if (pathname === '/api/members') {
    admin(row, true);
    const id = text(input.member, 150, true);
    if (id === user.id) throw new Problem(400, 'Tus permisos de propietario se conservan.');
    if (input.role === 'remove') await execute(db, "DELETE FROM members WHERE workspace_id=? AND user_id=? AND role!='owner'", row.id, id);
    else if (['admin', 'member'].includes(input.role)) await execute(db,
      "UPDATE members SET role=? WHERE workspace_id=? AND user_id=? AND role!='owner'", input.role, row.id, id);
    else throw new Problem(400, 'El permiso seleccionado no es válido.');
    return publicSpace(db, row);
  }
  if (pathname !== '/api/actions') throw new Problem(404, 'Ruta desconocida.');
  const type = input.type;
  for (let tries = 0; tries < 6; tries++) {
    if (['workspace.edit', 'board.delete'].includes(type)) admin(row);
    const state = JSON.parse(row.state);
    const people = await members(db, row.id);
    const event = updateState(state, input, [...people, ...state.samples]);
    if (!event) return { space: await publicSpace(db, row) };
    const { created, silent, ...details } = event;
    if (!silent) log(state, user, details);
    const updated = await execute(db, 'UPDATE workspaces SET revision=revision+1, state=? WHERE id=? AND revision=? AND EXISTS (SELECT 1 FROM members WHERE workspace_id=? AND user_id=? AND role=?)',
      JSON.stringify(state), row.id, row.revision, row.id, user.id, row.role);
    if (changed(updated)) return { space: { ...state, id: row.id, role: row.role, revision: row.revision + 1, members: people }, created };
    row = await membership(db, row.id, user);
  }
  throw new Problem(409, 'El espacio cambió mientras guardabas. Vuelve a intentar.');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith('/api/')) {
        if (request.method === 'POST' && request.headers.get('origin') && request.headers.get('origin') !== url.origin) {
          throw new Problem(403, 'Este origen no tiene acceso.');
        }
        return json(await api(request, env, userFrom(request), url));
      }
      const path = url.pathname === '/bienvenida' ? '/' : url.pathname;
      const entry = Object.hasOwn(assets, path) && assets[path];
      if (!entry || !['GET', 'HEAD'].includes(request.method)) return new Response('Página no encontrada', { status: 404 });
      const [type, body] = entry;
      return new Response(request.method === 'HEAD' ? null : type === 'image/webp' ? Uint8Array.from(atob(body), c => c.charCodeAt(0)) : body, {
        headers: { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com",
          'Cache-Control': path === '/' ? 'no-cache' : 'public, max-age=300' }
      });
    } catch (error) {
      if (error instanceof Problem) return json({ error: error.message }, error.status);
      console.error(error);
      return json({ error: 'Colum no pudo completar la solicitud. Intenta de nuevo.' }, 500);
    }
  }
};

