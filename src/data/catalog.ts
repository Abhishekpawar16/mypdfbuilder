import { AudioLines, AudioWaveform, BookOpen, Captions, Combine, Crop, Disc3, FileArchive, FileAudio, FileCode2, FileImage, FileText, FileType, FileVideo, Film, Info, Layers, ListMusic, Lock, Minimize2, PenLine, Music, Pencil, Presentation, Radio, RefreshCw, Scissors, Shrink, Stamp, Table, Unlock, Video, Volume2, Clapperboard, type LucideIcon } from 'lucide-react';
import TOOL_CONTENT from './toolContent.json';
import mediaTools from './audioVideoTools.json';

/** One list of every tool, used by the header search, homepage, hubs and footer. Routes are unchanged. */
export type CatalogTool = { slug: string; href: string; name: string; description: string; icon: LucideIcon; product: 'pdf' | 'media' };
export type CatalogGroup = { title: string; tools: CatalogTool[] };

const intro = (slug: string) => (TOOL_CONTENT as Record<string, { intro: string }>)[slug]?.intro ?? '';
const pdf = (slug: string, name: string, icon: LucideIcon, description = intro(slug)): CatalogTool => ({ slug, href: `/${slug}/`, name, description, icon, product: 'pdf' });

export const PDF_GROUPS: CatalogGroup[] = [
  { title: 'Organize PDF', tools: [pdf('merge-pdf', 'Merge PDF', Layers), pdf('split-pdf', 'Split PDF', Scissors)] },
  { title: 'Optimize PDF', tools: [pdf('compress-pdf', 'Compress PDF', Minimize2)] },
  { title: 'Edit PDF', tools: [pdf('edit-pdf', 'Edit PDF', Pencil), pdf('crop-pdf', 'Crop PDF', Crop, 'Adjust the visible page boundary with a preview and crop controls.'), pdf('watermark-pdf', 'Watermark PDF', Stamp, 'Add a text or image watermark with position, color and opacity options.'), pdf('sign-pdf', 'Sign PDF', PenLine)] },
  { title: 'PDF Security', tools: [pdf('protect-pdf', 'Protect PDF', Lock), pdf('unlock-pdf', 'Unlock PDF', Unlock)] },
  { title: 'Convert to PDF', tools: [pdf('jpg-to-pdf', 'JPG to PDF', FileImage), pdf('word-to-pdf', 'Word to PDF', FileText), pdf('powerpoint-to-pdf', 'PowerPoint to PDF', Presentation), pdf('excel-to-pdf', 'Excel to PDF', Table), pdf('html-to-pdf', 'HTML to PDF', FileCode2), pdf('text-to-pdf', 'Text to PDF', FileType)] },
  { title: 'Convert from PDF', tools: [pdf('pdf-to-jpg', 'PDF to JPG', FileImage), pdf('pdf-to-word', 'PDF to Word', FileText), pdf('pdf-to-powerpoint', 'PDF to PowerPoint', Presentation), pdf('pdf-to-excel', 'PDF to Excel', Table), pdf('pdf-to-text', 'PDF to Text', BookOpen)] },
  { title: 'PDF utilities', tools: [pdf('pdf-to-pdfa', 'PDF Archive Metadata', FileArchive)] },
];

export const MEDIA_ICONS: Record<string, LucideIcon> = {
  'compress-video': Shrink, 'video-to-webm': RefreshCw, 'extract-audio': AudioLines, 'audio-to-wav': AudioWaveform, 'compress-audio': Volume2,
  'mp3-to-wav': Music, 'm4a-to-wav': FileAudio, 'ogg-to-wav': AudioWaveform, 'flac-to-wav': Disc3, 'aac-to-wav': Radio,
  'mp4-to-webm': Film, 'mov-to-webm': Clapperboard, 'mkv-to-webm': FileVideo, 'audio-trimmer': Scissors, 'video-trimmer': Video,
  'merge-wav-audio': Combine, 'audio-metadata': Info, 'video-metadata': FileType, 'srt-to-vtt': Captions, 'vtt-to-srt': ListMusic,
};

export type MediaGroupTitle = 'Audio Tools' | 'Video Tools' | 'Transcription & Subtitles';
export function mediaGroupFor(tool: { mode: string; category?: string }): MediaGroupTitle {
  if (tool.mode === 'subtitle-convert') return 'Transcription & Subtitles';
  if (tool.mode === 'video-webm' || tool.mode === 'video-trim' || tool.mode === 'video-info') return 'Video Tools';
  return 'Audio Tools';
}

export const MEDIA_GROUPS: CatalogGroup[] = (['Audio Tools', 'Video Tools', 'Transcription & Subtitles'] as const).map((title) => ({
  title,
  tools: mediaTools.filter((tool) => mediaGroupFor(tool) === title).map((tool) => ({
    slug: tool.slug, href: `/audio-video-tools/${tool.slug}/`, name: tool.name, description: tool.description, icon: MEDIA_ICONS[tool.slug] ?? FileAudio, product: 'media' as const,
  })),
}));

export const ALL_TOOLS: CatalogTool[] = [...PDF_GROUPS, ...MEDIA_GROUPS].flatMap((group) => group.tools);
export const findTool = (slug: string) => ALL_TOOLS.find((tool) => tool.slug === slug)!;
