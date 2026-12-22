import { translate, translateTemplate } from './i18n';

const patterns: { pattern: RegExp; template: string; keys: string[] }[] = [
  { pattern: /^Merged (\d+) PDFs into merged-mypdfbuilder\.pdf\.$/, template: 'Merged {count} PDFs into merged-mypdfbuilder.pdf.', keys: ['count'] },
  { pattern: /^Enter valid page numbers between 1 and (\d+) \(e\.g\. 1-3, 5\)\.$/, template: 'Enter valid page numbers between 1 and {count} (e.g. 1-3, 5).', keys: ['count'] },
  { pattern: /^Extracted (\d+) page\(s\) into split-(.*)\.$/, template: 'Extracted {count} page(s) into split-{file}.', keys: ['count','file'] },
  { pattern: /^Optimized PDF: (.*?) → (.*?) \((-?\d+)% size change\)\.$/, template: 'Optimized PDF: {before} → {after} ({percent}% size change).', keys: ['before','after','percent'] },
  { pattern: /^Converted (\d+) image\(s\) to images-mypdfbuilder\.pdf\.$/, template: 'Converted {count} image(s) to images-mypdfbuilder.pdf.', keys: ['count'] },
  { pattern: /^Rendered (\d+) page\(s\) to JPG\.$/, template: 'Rendered {count} page(s) to JPG.', keys: ['count'] },
  { pattern: /^Extracted text from (\d+) page\(s\)\.$/, template: 'Extracted text from {count} page(s).', keys: ['count'] },
  { pattern: /^Loaded "(.*)"\.$/, template: 'Loaded "{file}".', keys: ['file'] },
  { pattern: /^Generated "(.*)"\.$/, template: 'Generated "{file}".', keys: ['file'] },
  { pattern: /^Loaded "(.*)" \((\d+) (slides|sheet\(s\)|pages)\)\.$/, template: 'Loaded "{file}" ({count} {unit}).', keys: ['file','count','unit'] },
  { pattern: /^Converted (\d+) page\(s\) to \.docx\.$/, template: 'Converted {count} page(s) to .docx.', keys: ['count'] },
  { pattern: /^Exported (\d+) sheet\(s\) to \.xlsx\.$/, template: 'Exported {count} sheet(s) to .xlsx.', keys: ['count'] },
  { pattern: /^Generated (\d+) slide\(s\) in \.pptx\.$/, template: 'Generated {count} slide(s) in .pptx.', keys: ['count'] },
  { pattern: /^Saved edited-(.*)\.$/, template: 'Saved edited-{file}.', keys: ['file'] },
  { pattern: /^Unsupported file\. Choose a file matching (.*)\.$/, template: 'Unsupported file. Choose a file matching {formats}.', keys: ['formats'] },
  { pattern: /^File exceeds the (\d+) MB limit\.$/, template: 'File exceeds the {limit} MB limit.', keys: ['limit'] },
  { pattern: /^Loaded "(.*)" \((\d+) characters\)\.$/, template: 'Loaded "{file}" ({count} characters).', keys: ['file','count'] },
];

export function translateStatus(language: string, message: string): string {
  const direct = translate(language, message);
  if (direct !== message) return direct;
  for (const { pattern, template, keys } of patterns) {
    const match = message.match(pattern);
    if (match) return translateTemplate(language, template, Object.fromEntries(keys.map((key, index) => [key, match[index + 1]])));
  }
  return message;
}

export const STATUS_TEMPLATES = patterns.map(item => item.template);
