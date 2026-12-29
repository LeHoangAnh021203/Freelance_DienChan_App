// Translate literal UI copy at build time. Leave expressions and user input intact.
const {tokenizer} = require('acorn');
const labels = require('../web-3d/en.json');
function translate(text) {
  return text.replace(/[^<>"\n]+/g, raw => {
    const key = raw.trim();
    return Object.hasOwn(labels,key) ? raw.replace(key, () => labels[key]) : raw;
  });
}
module.exports = function english(name, source) {
  if (name === 'index.html') return translate(source).replace('lang="vi"', 'lang="en"');
  if (['ban-tay.js','khuon-mat.js'].includes(name)) return source;
  let result = '', offset = 0;
  for (const token of tokenizer(source,{ecmaVersion:'latest',sourceType:'module'})) {
    const type = token.type.label;
    if (!['template','string'].includes(type)) continue;
    const raw = source.slice(token.start,token.end);
    const value = type === 'string' ? token.value : raw;
    const copy = translate(value);
    if (copy === value) continue;
    const translated = type === 'string' ? JSON.stringify(copy) : copy;
    result += source.slice(offset,token.start) + translated;
    offset = token.end;
  }
  result += source.slice(offset);
  if (name === 'duong-sinh.js') {
    const data = source + ['du-lieu','bo-sung'].map(f => require('fs').readFileSync('web-3d/'+f+'.js','utf8')).join(' ');
    const names = Object.fromEntries(Object.entries(labels).filter(([vi])=>data.includes(vi)).map(([vi,en])=>[en,vi]));
    result += '\nfor (const p of window.PHACDO) p.originalName = ('+JSON.stringify(names)+')[p.ten];';
  }
  return result;
};
