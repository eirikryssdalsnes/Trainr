import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import http from 'node:http';
import net from 'node:net';
import tls from 'node:tls';
import { session } from '../js/watch/tls.js';
// Lokal server med egne sertifikater som lages når testen kjøres. Krever openssl.
let dir = '';
const ssl = (...a) => execFileSync('openssl', a, { cwd: dir, stdio: 'pipe' });
const has = (() => { try { execFileSync('openssl', ['version']); return true; } catch { return false; } })();
let seen = ''; const open = [];
const chan = (port) => new Promise((ok) => { const s = net.connect(port, '127.0.0.1'), q = [], w = []; let end = false; open.push(s); s.on('data', (d) => { const x = w.shift(); if (x) x(new Uint8Array(d)); else q.push(new Uint8Array(d)); }); s.on('error', () => {}); s.on('close', () => { end = true; w.splice(0).forEach((x) => x(null)); }); s.on('connect', () => ok({ send: (d) => { seen += Buffer.from(d).toString('latin1'); s.write(d); }, read: () => (q.length ? Promise.resolve(q.shift()) : end ? Promise.resolve(null) : new Promise((r) => w.push(r))), close: () => s.destroy() })); });

test('kryptert forbindelse, og ingen nøkkel til en falsk server', { skip: !has }, async () => {
  dir = mkdtempSync(join(tmpdir(), 'trainr-'));
  const root = (n) => { ssl('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', n + '.key', '-out', n + '.pem', '-days', '30', '-subj', '/CN=Rot', '-addext', 'basicConstraints=critical,CA:TRUE'); ssl('x509', '-in', n + '.pem', '-outform', 'der', '-out', n + '.der'); return new Uint8Array(readFileSync(join(dir, n + '.der'))); };
  const good = root('r'), fake = root('f');
  const leaf = (n, ext, by, days, ...alg) => { writeFileSync(join(dir, n + '.ext'), ext); ssl('req', '-newkey', ...alg, '-nodes', '-keyout', n + '.key', '-out', n + '.csr', '-subj', '/CN=' + n); ssl('x509', '-req', '-in', n + '.csr', '-CA', by + '.pem', '-CAkey', by + '.key', '-CAcreateserial', '-days', days, '-out', n + '.pem', '-extfile', n + '.ext'); };
  const big = 'æ'.repeat(60000), H = 'api.garmin.test';
  for (const alg of [['rsa:2048'], ['ec', '-pkeyopt', 'ec_paramgen_curve:P-256']]) {
    leaf('mellom', 'basicConstraints=critical,CA:TRUE', 'r', '20', ...alg); leaf('tjener', 'subjectAltName=DNS:*.garmin.test', 'mellom', '10', ...alg);
    const app = http.createServer((q, r) => { if (q.url === '/big') { r.write(big); r.end(big); } else if (q.url === '/none') { r.statusCode = 204; r.end(); } else if (q.url === '/bye') { r.setHeader('Connection', 'close'); r.end('farvel'); } else { r.statusCode = 401; r.end(q.headers.authorization); } });
    const srv = tls.createServer({ key: readFileSync(join(dir, 'tjener.key')), cert: readFileSync(join(dir, 'tjener.pem'), 'utf8') + readFileSync(join(dir, 'mellom.pem'), 'utf8') }, (s) => app.emit('connection', s));
    await new Promise((r) => srv.listen(0, r)); const port = srv.address().port, txt = (r) => new TextDecoder().decode(r.body);
    const call = await session(await chan(port), H, [good]), auth = { Authorization: 'ApiKey HEMMELIG' };
    const a = await call({ method: 'POST', path: '/t', headers: auth }); assert.equal(a.status, 401); assert.equal(txt(a), 'ApiKey HEMMELIG');
    assert.equal(txt(await call({ path: '/big' })), big + big, 'flere kall på samme forbindelse'); assert.equal((await call({ path: '/none' })).status, 204);
    assert.equal(txt(await call({ path: '/bye' })), 'farvel'); assert.equal((await call({ path: '/t' })).status, 0, 'lukket forbindelse meldes fra');
    await assert.rejects(call({ path: '/a\r\nX: y' }).then((r) => { if (!r.status) throw new Error('lukket'); }));
    await assert.rejects(session(await chan(port), H, [fake]), /signatur/); await assert.rejects(session(await chan(port), H, []), /utsteder/); await assert.rejects(session(await chan(port), 'api.annen.test', [good]), /navn/);
    open.splice(0).forEach((s) => s.destroy()); srv.close();
  }
  assert.ok(!seen.includes('HEMMELIG')); rmSync(dir, { recursive: true });
});
