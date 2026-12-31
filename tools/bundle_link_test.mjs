// Bundle link gate (2026-12-31 black-gameplay P0).
//
// Root cause it guards: v20.1 shipped a MIXED bundle — main.js
// from a dirty tree importing ./multiplayer.js, while the
// bundle file list came from a git-archive freeze that excluded
// multiplayer.js (uncommitted at freeze). Live multiplayer.js
// was 404, the ES module graph failed to link, boot() never
// ran, and players got the DOM start screen over a black
// canvas with dead keys. Node boot tests could not see it:
// they run against the working tree, where the file exists.
//
// This gate statically links the SHIPPED tree: every relative
// import in client/ (or a bundle dir passed as argv[2]) must
// resolve to a file in that tree, and every named import must
// be exported by its target. Run it against the exact dist
// directory before any deploy; a missing module fails here,
// not on a player's screen.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.argv[2]
  ? resolve(process.argv[2])
  : join(dirname(fileURLToPath(import.meta.url)), '..', 'client');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.edge')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith('.js') || name.endsWith('.mjs')) out.push(p);
  }
  return out;
}

const files = walk(root);
const exportsOf = new Map();
for (const file of files) {
  const body = readFileSync(file, 'utf8');
  const ex = new Set();
  for (const m of body.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/g)) ex.add(m[1]);
  for (const m of body.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const item of m[1].split(',')) {
      const name = item.trim().split(/\s+as\s+/).pop()?.trim();
      if (name) ex.add(name);
    }
  }
  if (/export\s+default/.test(body)) ex.add('default');
  exportsOf.set(file, ex);
}

let checks = 0;
const failures = [];
for (const file of files) {
  const body = readFileSync(file, 'utf8');
  const rel = relative(root, file);
  // import { a, b as c } from './x.js'  /  import def from './x.js'
  // import './x.js'  /  import('./x.js')  /  export ... from './x.js'
  const specs = [];
  for (const m of body.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    specs.push({ names: m[1].split(',').map((s) => s.trim().split(/\s+as\s+/)[0].trim()).filter(Boolean), src: m[2] });
  }
  for (const m of body.matchAll(/import\s+([A-Za-z_$][\w$]*)\s*(?:,\s*\{[^}]*\})?\s*from\s*['"]([^'"]+)['"]/g)) {
    specs.push({ names: m[2].endsWith('.json') ? [] : ['default'], src: m[2] });
  }
  for (const m of body.matchAll(/(?:import|export)\s+(?:\*[^'"]*?from\s*)?['"]([^'"]+)['"]/g)) {
    specs.push({ names: [], src: m[1] });
  }
  for (const m of body.matchAll(/import\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    specs.push({ names: [], src: m[1] });
  }
  for (const { names, src } of specs) {
    if (!src.startsWith('.')) continue;
    checks += 1;
    const target = resolve(dirname(file), src);
    if (!existsSync(target)) {
      failures.push(`${rel}: imports missing file ${src}`);
      continue;
    }
    const ex = exportsOf.get(target);
    if (!ex) continue; // json / non-js asset: existence is the check
    for (const name of names) {
      checks += 1;
      if (!ex.has(name)) failures.push(`${rel}: ${src} does not export ${name}`);
    }
  }
}

if (failures.length) {
  console.error(`BUNDLE LINK FAIL (${root}):`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`BUNDLE LINK PASS: ${files.length} modules, ${checks} import checks, root=${root}`);
