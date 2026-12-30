// The interactive app replaces the static page and translates itself, so there is nothing to do there.
(() => {
const key = 'mypdfbuilder_lang_v1';
const languages = new Set(['en','es','fr','de','hi','pt','zh','ar','ja','ko','ru','it','tr','id','bn']);
const selects = [...document.querySelectorAll('#site-language, [data-site-language]')];
const originals = new WeakMap();
const attributes = new WeakMap();
const catalogs = new Map();
let revision = 0;
const root = document.querySelector('.content-page');
if (!root) return;
const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
  acceptNode(node) {
    return node.parentElement?.closest('script,style,code,pre,select') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
  }
});
while (walker.nextNode()) originals.set(walker.currentNode, walker.currentNode.nodeValue);
for (const element of root.querySelectorAll('[aria-label], [title], [placeholder]')) {
  attributes.set(element, Object.fromEntries(['aria-label','title','placeholder'].filter(name => element.hasAttribute(name)).map(name => [name, element.getAttribute(name)])));
}
const title = document.title;
const description = document.querySelector('meta[name="description"]')?.content;
async function applyLanguage(language) {
  const current = ++revision;
  if (!languages.has(language)) language = 'en';
  for (const select of selects) select.value = language;
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  let catalog = {};
  if (language !== 'en') {
    try {
      if (!catalogs.has(language)) catalogs.set(language, fetch('/locales/' + language + '.json').then(response => {
        if (!response.ok) throw new Error('Translation unavailable');
        return response.json();
      }).catch(error => { catalogs.delete(language); throw error; }));
      catalog = await catalogs.get(language);
    } catch { return; }
  }
  if (current !== revision) return;
  const translate = value => catalog[value] || value;
  const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const node = nodes.currentNode;
    if (!originals.has(node)) continue;
    const original = originals.get(node);
    const phrase = original.trim();
    node.nodeValue = phrase ? original.replace(phrase, translate(phrase)) : original;
  }
  for (const element of root.querySelectorAll('[aria-label], [title], [placeholder]')) {
    for (const [name, value] of Object.entries(attributes.get(element) || {})) element.setAttribute(name, translate(value));
  }
  document.title = translate(title);
  const meta = document.querySelector('meta[name="description"]');
  if (meta && description) meta.content = translate(description);
}
let initial = 'en';
try { initial = localStorage.getItem(key) || 'en'; } catch {}
void applyLanguage(initial);
for (const select of selects) select.addEventListener('change', () => {
  try { localStorage.setItem(key, select.value); } catch {}
  void applyLanguage(select.value);
});
window.addEventListener('storage', event => { if (event.key === key) void applyLanguage(event.newValue || 'en'); });
})();
