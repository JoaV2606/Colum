import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import { spawnSync } from 'node:child_process';

const { author } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const localUser = { id: 'local-demo', name: 'Tú', email: 'alex@example.test' };

const build = spawnSync(process.execPath, ['build.mjs'], { cwd: new URL('.', import.meta.url), stdio: 'inherit' });
if (build.status !== 0) process.exit(1);
const app = (await import('./dist/server/index.js')).default;
const folder = new URL('./.colum/', import.meta.url);
mkdirSync(folder, { recursive: true });
const connection = new DatabaseSync(new URL('local.sqlite', folder));
connection.exec('PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY);');
const migration = '0000_colum';
if (!connection.prepare('SELECT name FROM local_migrations WHERE name=?').get(migration)) {
  connection.exec('BEGIN IMMEDIATE');
  try {
    connection.exec(readFileSync(new URL('./drizzle/'+migration+'.sql', import.meta.url),'utf8'));
    connection.prepare('INSERT INTO local_migrations VALUES (?)').run(migration);
    connection.exec('COMMIT');
  } catch (error) {
    connection.exec('ROLLBACK');
    throw error;
  }
}
connection.prepare('UPDATE members SET name=? WHERE user_id=? AND name IN (?,?)')
  .run(localUser.name, localUser.id, 'Alex Morgan', author.name);
const DB = {
  prepare(sql) {
    return { bind(...args) {
      const statement=connection.prepare(sql);
      return {
        first:async ()=>statement.get(...args)??null,
        all:async ()=>({results:statement.all(...args)}),
        run:()=>({meta:{changes:Number(statement.run(...args).changes)}})
      };
    } };
  },
  async batch(statements) {
    connection.exec('BEGIN IMMEDIATE');
    try {
      const results=statements.map(statement=>statement.run());
      connection.exec('COMMIT');
      return results;
    } catch (error) {
      connection.exec('ROLLBACK');
      throw error;
    }
  }
};
const env = { DB };
const port = Number(process.env.COLUM_PORT ?? 4174);
const origin = 'http://127.0.0.1:' + port;
createServer(async (incoming, outgoing) => {
  try {
    const headers = new Headers(incoming.headers);
    headers.set('oai-authenticated-user-id',localUser.id);
    headers.set('oai-authenticated-user-email',localUser.email);
    headers.set('oai-authenticated-user-full-name',encodeURIComponent(localUser.name));
    headers.set('oai-authenticated-user-full-name-encoding','percent-encoded-utf-8');
    const method=incoming.method;
    const request = new Request(new URL(incoming.url,origin), {
      method, headers, ...(['GET','HEAD'].includes(method)?{}:{body:Readable.toWeb(incoming),duplex:'half'})
    });
    const response = await app.fetch(request,env);
    outgoing.writeHead(response.status,Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(outgoing);
    else outgoing.end();
  } catch (error) {
    console.error(error);
    if (!outgoing.headersSent) outgoing.writeHead(500);
    outgoing.end();
  }
}).listen(port,'127.0.0.1',()=>console.log('Colum disponible en '+origin));

