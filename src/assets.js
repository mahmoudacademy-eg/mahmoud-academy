/* Content-hashed asset URLs.
   Every /assets/<file> reference gets ?v=<hash of the file's bytes> so a changed
   file always arrives under a new URL instead of the browser reusing a cached one. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = path.join(__dirname, '..', 'assets');
let map = new Map();
let dirStamp = '';

function dirSignature() {
  try {
    const names = fs.readdirSync(DIR).sort();
    return names.map(function (n) {
      try {
        const st = fs.statSync(path.join(DIR, n));
        return n + ':' + st.size + ':' + Math.round(st.mtimeMs);
      } catch (e) { return n + ':?'; }
    }).join('|');
  } catch (e) { return ''; }
}

function build() {
  const next = new Map();
  let names = [];
  try { names = fs.readdirSync(DIR); } catch (e) { names = []; }
  names.forEach(function (name) {
    const file = path.join(DIR, name);
    try {
      const st = fs.statSync(file);
      if (!st.isFile()) return;
      const hash = crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 8);
      next.set(name, hash);
    } catch (e) { /* unreadable file: leave it unversioned */ }
  });
  map = next;
  dirStamp = dirSignature();
}

function refresh() {
  const sig = dirSignature();
  if (sig !== dirStamp) build();
}

function versionOf(name) {
  refresh();
  return map.get(name) || '';
}

const RE = /\/assets\/([A-Za-z0-9._-]+)(\?v=[A-Za-z0-9]+)?/g;

function rewrite(text) {
  if (typeof text !== 'string' || text.indexOf('/assets/') === -1) return text;
  refresh();
  return text.replace(RE, function (all, name, existing) {
    if (existing) return all;
    const v = map.get(name);
    return v ? '/assets/' + name + '?v=' + v : all;
  });
}

build();

module.exports = { rewrite: rewrite, versionOf: versionOf, build: build, dir: DIR };
