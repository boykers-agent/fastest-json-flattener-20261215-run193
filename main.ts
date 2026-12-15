import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const rows = JSON.parse(readFileSync(inDir + '/' + name, 'utf8'));
const colIdx = Object.create(null);
const colNames = [];
const outRows = [];
const NEED = /[",\r\n]/;
function quote(s) {
  if (!NEED.test(s)) return s;
  return s.includes('"') ? '"' + s.replaceAll('"', '""') + '"' : '"' + s + '"';
}
function cellOf(v) {
  if (v === null) return '';
  const t = typeof v;
  if (t === 'string') return quote(v);
  if (t === 'object') {
    const s = JSON.stringify(v);
    if (s.includes('"')) return '"' + s.replaceAll('"', '""') + '"';
    return s.includes(',') ? '"' + s + '"' : s;
  }
  return String(v);
}
function walk(obj, prefix, pairs) {
  for (const k in obj) {
    const v = obj[k];
    const col = prefix ? prefix + '.' + k : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) walk(v, col, pairs);
    else {
      let idx = colIdx[col];
      if (idx === undefined) { idx = colNames.length; colIdx[col] = idx; colNames.push(col); }
      pairs.push(idx, cellOf(v));
    }
  }
}
for (let i = 0; i < rows.length; i++) {
  const pairs = [];
  walk(rows[i], '', pairs);
  outRows.push(pairs);
}
const sorted = colNames.slice().sort();
const remap = new Array(colNames.length);
for (let i = 0; i < sorted.length; i++) remap[colIdx[sorted[i]]] = i;
const n = sorted.length;
const cap = n < 1024 ? n : 1024;
const COMMAS = new Array(cap + 1);
for (let i = 0; i <= cap; i++) COMMAS[i] = ','.repeat(i);
const parts = new Array(outRows.length + 1);
parts[0] = sorted.map(quote).join(',');
for (let i = 0; i < outRows.length; i++) {
  const pairs = outRows[i];
  const m = pairs.length / 2;
  if (m === 0) { parts[i + 1] = n ? (n - 1 <= cap ? COMMAS[n - 1] : ','.repeat(n - 1)) : ''; continue; }
  const order = new Array(m);
  for (let j = 0; j < m; j++) order[j] = j;
  order.sort((a, b) => remap[pairs[a * 2]] - remap[pairs[b * 2]]);
  let s = '', pos = 0;
  for (let j = 0; j < m; j++) {
    const idx = remap[pairs[order[j] * 2]];
    const gap = idx - pos + (j ? 1 : 0);
    s += (gap <= cap ? COMMAS[gap] : ','.repeat(gap)) + pairs[order[j] * 2 + 1];
    pos = idx + 1;
  }
  if (pos < n) { const gap = n - pos; s += gap <= cap ? COMMAS[gap] : ','.repeat(gap); }
  parts[i + 1] = s;
}
writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), parts.join('\n') + '\n');
