import fs from 'node:fs';
import ts from 'typescript';

// Share the same page metadata with the app and the static HTML build.
const source = fs.readFileSync('src/data/toolsSeo.ts', 'utf8');
const javascript = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const module = await import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64'));
export const toolSeo = module.TOOLS_SEO;
