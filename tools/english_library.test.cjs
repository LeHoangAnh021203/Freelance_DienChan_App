// Run with node --test tools/english_library.test.cjs after building both assets.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function load(file) {
  const html = fs.readFileSync('mobile/web/interactive/' + file, 'utf8');
  const context = vm.createContext({});
  context.window = context;
  for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    if (!script.includes('window.startLibrary')) vm.runInContext(script, context);
  }
  return context;
}

test('English library keeps point coordinates, protocol IDs and original journal names', () => {
  const vi = load('index.html');
  const en = load('en.html');
  assert.equal(en.PHACDO.length, vi.PHACDO.length);
  for (const p of vi.PHACDO) {
    const translated = en.PHACDO.find(item => item.id === p.id);
    assert.equal(translated.originalName, p.ten);
    assert.notEqual(translated.ten, p.ten);
    assert.equal(JSON.stringify(translated.h), JSON.stringify(p.h));
  }
  assert.equal(en.DOHINH.length, vi.DOHINH.length);
  for (const item of vi.DOHINH) {
    assert.notEqual(en.DOHINH.find(d => d.id === item.id).ten, item.ten);
  }
  assert.ok(vi.HUYET.length > 0);
  assert.equal(JSON.stringify(en.HUYET.map(p => p.slice(4))), JSON.stringify(vi.HUYET.map(p => p.slice(4))));
  for (const [id, text] of Object.entries(vi.VITRI)) {
    assert.ok(en.VITRI[id] && en.VITRI[id] !== text, id);
  }
});
