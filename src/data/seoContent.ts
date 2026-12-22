export interface FaqItem {
  question: string;
  answer: string;
}

export const HOME_FAQ: FaqItem[] = [
  { question: 'Where are my documents processed?', answer: 'The conversion tools read selected files in your browser and create downloads on your device. Optional text Auto-Save stores a draft in browser storage.' },
  { question: 'Can I combine several files?', answer: 'Merge PDF combines two or more PDFs in the order shown. JPG to PDF also accepts multiple images and places each on a page.' },
  { question: 'Why does my converted document look different?', answer: 'Office conversions that extract text can omit images, charts and styling. Review the downloaded file in your intended viewer before sharing.' },
  { question: 'Why is my compressed PDF still large?', answer: 'The compression tool can rewrite PDF objects and remove metadata. Image-heavy scans may remain large because this tool does not downsample images.' },
  { question: 'Do I need an account?', answer: 'The tools can be used without creating an account. Your browser manages the downloaded files.' },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How do I convert text to PDF for free?',
    answer: 'Enter or paste text, choose a .txt file, adjust the layout, and download the PDF. It runs in your browser for free.',
  },
  {
    question: 'Can I convert a TXT file into PDF?',
    answer: 'Yes. Choose or drop a plain text .txt file up to 5 MB. Its contents load into the editor for formatting and export.',
  },
  {
    question: 'Can I create a PDF without installing software?',
    answer: 'Yes. Use a modern browser on your computer or phone. No desktop software, extension, or account is needed.',
  },
  {
    question: 'Is this PDF generator free?',
    answer: 'Yes. Every tool is free to use, with no account registration or watermarks.',
  },
  {
    question: 'Can I convert large text files?',
    answer: 'Yes. TXT files up to 5 MB are supported, with long text automatically paginated across as many pages as needed.',
  },
  {
    question: 'Can I customize PDF page size?',
    answer: 'Yes. Choose A4, A3, Letter, or Legal paper, portrait or landscape orientation, and normal, narrow, or wide margins.',
  },
  {
    question: 'Does the tool support multiple pages?',
    answer: 'Yes. Longer text flows onto new pages. You can add optional headers, footers, and page numbers.',
  },
  {
    question: 'Can I use this tool on my mobile phone?',
    answer: 'Yes. The layout adapts to phones and tablets so you can write, preview, download, and print PDFs.',
  },
  {
    question: 'Is my text uploaded to a server?',
    answer: 'No. Text parsing and PDF creation happen locally in your browser. Your text is not sent to our servers.',
  },
  {
    question: 'Can I download and print my generated PDF?',
    answer: 'Yes. Download the PDF or open your browser print dialog to print the formatted pages.',
  },
];

export const SAMPLE_DOCUMENT_TEXT = `Quarterly Project Status Summary

1. Overview
This document demonstrates how plain text converts into a clean, multi-paragraph PDF directly in your browser. You can customize the font family, font size, margins, line spacing, alignment, headers, footers, and page numbering using the controls on the right.

2. Key Highlights
- Client-side processing: Your text never leaves your device.
- Multi-page pagination: Long notes and reports flow naturally across pages without cut-off lines.
- Flexible paper formats: Switch between A4, A3, Letter, and Legal in Portrait or Landscape orientation.

3. Next Steps
Edit this sample text, paste your own notes, or drag and drop a .txt file to generate your PDF in seconds.`;
