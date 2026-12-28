import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// Finner ${…} i en streng med vanlige anførselstegn. Da vises koden på skjermen i stedet for teksten.
/** @param {string} s @returns {number[]} linjene */
function literal(s) {
  /** @type {string[]} */ const stack = []; /** @type {number[]} */ const hits = []; let line = 1;
  for (let i = 0; i < s.length; i++) {
    const c = s[i], top = stack[stack.length - 1]; if (c === '\n') line++;
    if (top === "'" || top === '"') { if (c === '\\') i++; else if (c === top || c === '\n') stack.pop(); else if (c === '$' && s[i + 1] === '{') hits.push(line); continue; }
    if (top === '`') { if (c === '\\') i++; else if (c === '`') stack.pop(); else if (c === '$' && s[i + 1] === '{') { stack.push('}'); i++; } continue; }
    if (c === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i) - 1; if (i < 0) break; continue; }
    if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i); line += s.slice(i, e).split('\n').length - 1; i = e + 1; continue; }
    if (c === '/' && /[(,=:[!&|?{};\n]\s*$/.test(s.slice(Math.max(0, i - 6), i))) { for (let set = false; ++i < s.length;) { if (s[i] === '\\') i++; else if (s[i] === '[') set = true; else if (s[i] === ']') set = false; else if (s[i] === '/' && !set) break; } continue; }
    if (c === "'" || c === '"' || c === '`') stack.push(c); else if (c === '{') stack.push('{'); else if (c === '}') stack.pop();
  }
  assert.equal(stack.length, 0, 'leste ikke fila riktig'); return hits;
}
test('ingen kode vises som tekst i appen', () => {
  assert.deepEqual(literal("const a = '${X}';"), [1]); assert.deepEqual(literal("const a = `${b ? '<i>' + X + '</i>' : `${c}`}`;"), []);
  const files = /** @type {string[]} */ (readdirSync('js', { recursive: true })).filter((f) => f.endsWith('.js'));
  for (const f of files) assert.deepEqual(literal(readFileSync('js/' + f, 'utf8')), [], f);
});
