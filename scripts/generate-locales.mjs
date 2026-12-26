// Run after the production build with --translate to refresh the bundled catalogs.
// Only repository-owned website copy is submitted. User documents are never included.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const languages = ['es','fr','de','hi','pt','zh','ar','ja','ko','ru','it','tr','id','bn'];
const phrases = new Set();
function add(value) {
  if (typeof value === 'string' && /[A-Za-z]{2}/.test(value) && value.length < 2500) phrases.add(value.trim());
}
const files = ['src/App.tsx', ...fs.readdirSync('src/components').filter(f => f.endsWith('.tsx')).map(f => 'src/components/' + f),
  'src/data/seoContent.ts', 'src/data/toolsSeo.ts', 'src/data/statusTranslations.ts'];
for (const file of files) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(source) === 'tr' && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) add(node.arguments[0].text);
    if (ts.isPropertyAssignment(node) && ['msg','message','template'].includes(node.name.getText(source)) && ts.isStringLiteral(node.initializer)) add(node.initializer.text);
    if (ts.isJsxAttribute(node) && node.name.getText(source) === 'text' && node.initializer && ts.isJsxExpression(node.initializer) && node.initializer.expression && ts.isStringLiteral(node.initializer.expression)) add(node.initializer.expression.text);
    if (file.startsWith('src/data/') && ts.isPropertyAssignment(node) && ['question','answer','name','h1','title','desc'].includes(node.name.getText(source).replace(/['"]/g,'')) && ts.isStringLiteral(node.initializer)) add(node.initializer.text);
    ts.forEachChild(node, visit);
  }
  visit(source);
}
function data(value, key = '') {
  if (typeof value === 'string') { if (!['slug','tool','id'].includes(key)) add(value); }
  else if (Array.isArray(value)) value.forEach(v => data(v, key));
  else if (value && typeof value === 'object') Object.entries(value).forEach(([k,v]) => data(v,k));
}
for (const file of ['toolContent','toolFormats','toolExamples','guides','infoPages','siteFaq','toolQuestions','audioVideoTools']) data(JSON.parse(fs.readFileSync('src/data/' + file + '.json','utf8')));
['Using {name}','Organize PDF','Optimize PDF','Convert to PDF','Convert from PDF','Edit PDF','PDF utilities','Crop PDF','Watermark PDF','All Tools','Convert PDF','Search PDF tools','What would you like to do today?','Clear search','Tool categories','View all tools','Explore PDF tools','Find a tool by task or browse by category.','Tool directory','tools','left','top','right','bottom','slides','sheet(s)','pages'].forEach(add);
function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp|#39);/gi, (_, n) => {
    if (n[0] === '#') return String.fromCodePoint(n[1].toLowerCase() === 'x' ? parseInt(n.slice(2),16) : Number(n.slice(1)));
    return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0'}[n.toLowerCase()] || _;
  });
}
function htmlFiles(dir) {
  return fs.readdirSync(dir, {withFileTypes:true}).flatMap(entry => entry.isDirectory() ? htmlFiles(path.join(dir,entry.name)) : entry.name.endsWith('.html') ? [path.join(dir,entry.name)] : []);
}
if (fs.existsSync('dist')) for (const file of htmlFiles('dist')) {
  const html = fs.readFileSync(file,'utf8').replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
  for (const match of html.matchAll(/>([^<>]+)</g)) add(decode(match[1].trim()));
  for (const match of html.matchAll(/(?:aria-label|placeholder|title|content)="([^"]+)"/g)) add(decode(match[1]));
}
const source = fs.readFileSync('src/data/i18n.ts','utf8');
const compilerOptions = {module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022};
const editorSource = fs.readFileSync('src/data/editorTranslations.ts', 'utf8');
const editorJs = ts.transpileModule(editorSource, {compilerOptions}).outputText;
const editorUrl = 'data:text/javascript;base64,' + Buffer.from(editorJs).toString('base64');
const js = ts.transpileModule(source, {compilerOptions}).outputText.replace('./editorTranslations', editorUrl);
const {translate} = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
const all = [...phrases].filter(Boolean).sort();
console.log('Website phrases:', all.length);
if (!process.argv.includes('--translate')) {
  console.log('Missing per language:', Object.fromEntries(languages.map(lang => [lang,all.filter(s => translate(lang,s) === s).length])));
  process.exit(0);
}
fs.mkdirSync('public/locales',{recursive:true});
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
async function batchTranslate(list, lang, attempt = 0) {
  const separator = '\n|||\n';
  const protectedList = list.map(phrase => phrase.replace(/\{\w+\}/g, (token, offset) => token).replace(/\{\w+\}/g, token => '⟦' + token.slice(1,-1) + '⟧'));
  const query = encodeURIComponent(protectedList.join(separator));
  try {
    const response = await fetch('https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=' + lang + '&q=' + query, {signal:AbortSignal.timeout(30000)});
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const result = await response.json();
    const parts = String(result[0]).split(separator);
    if (parts.length !== list.length) {
      if (list.length === 1) return [String(result[0])];
      const mid = Math.floor(list.length/2);
      return [...await batchTranslate(list.slice(0,mid),lang), ...await batchTranslate(list.slice(mid),lang)];
    }
    return parts.map((part, i) => {
      const placeholders = list[i].match(/\{\w+\}/g) || [];
      for (const token of placeholders) part = part.replace('⟦' + token.slice(1,-1) + '⟧', token);
      return part;
    });
  } catch (error) {
    if (attempt >= 5) throw error;
    await sleep(1000 * 2 ** attempt);
    return batchTranslate(list,lang,attempt+1);
  }
}
async function generate(lang) {
  const file = 'public/locales/' + lang + '.json';
  const previous = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : {};
  const catalog = {};
  const missing = [];
  for (const phrase of all) {
    const existing = translate(lang,phrase);
    if (existing !== phrase) catalog[phrase] = existing;
    else if (previous[phrase]) {
      let value = previous[phrase];
      const placeholders = phrase.match(/\{\w+\}/g) || [];
      let index = 0;
      value = value.replace(/\{[^{}]+\}/g, () => placeholders[index++] || '');
      if (index < placeholders.length) value += ' ' + placeholders.slice(index).join(' ');
      catalog[phrase] = value;
    }
    else missing.push(phrase);
  }
  const batches = [];
  let batch = [], size = 0;
  for (const phrase of missing) {
    const encodedSize = encodeURIComponent(phrase).length + 15;
    if (batch.length && (size + encodedSize > 1800 || batch.length >= 25)) { batches.push(batch); batch = []; size = 0; }
    batch.push(phrase); size += encodedSize;
  }
  if (batch.length) batches.push(batch);
  for (const [index, group] of batches.entries()) {
    const translated = await batchTranslate(group,lang);
    group.forEach((phrase,i) => {
      let value = translated[i] || phrase;
      const placeholders = phrase.match(/\{\w+\}/g) || [];
      if (placeholders.length) {
        let index = 0;
        value = value.replace(/\{[^{}]+\}/g, () => placeholders[index++] || '');
        if (index !== placeholders.length) value = phrase;
      }
      catalog[phrase] = value;
    });
    fs.writeFileSync(file,JSON.stringify(catalog,null,2) + '\n');
    if ((index + 1) % 10 === 0) console.log(lang, index + 1, '/', batches.length);
    await sleep(150);
  }
  fs.writeFileSync(file,JSON.stringify(catalog,null,2) + '\n');
  console.log('Completed',lang,Object.keys(catalog).length);
}
let next = 0;
await Promise.all(Array.from({length:3}, async () => {
  while (next < languages.length) await generate(languages[next++]);
}));
