import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, AudioLines, AudioWaveform, Captions, CheckCircle2, ChevronDown, Clapperboard, Combine, Disc3, FileAudio, FileType, FileVideo, Film, Info, ListMusic, Music, Radio, RefreshCw, Scissors, Search, ShieldCheck, Shrink, SlidersHorizontal, Trash2, Upload, Video, Volume2, Waves, X, Zap, type LucideIcon } from 'lucide-react';
import { useSiteTranslation } from './SiteTranslation';
import { RelatedGuides, SharedFeatureGrid } from './SharedLandingSections';
import tools from '../data/audioVideoTools.json';

type AudioVideoTool = (typeof tools)[number] & { extensions?: string[]; target?: string };
type Category = 'All Tools' | 'Audio Tools' | 'Video Tools' | 'Audio & Video Conversion' | 'Transcription & Subtitles';
type AudioMode = 'audio-wav' | 'audio-compress';
type ToolMode = 'video-webm' | 'extract-audio' | 'audio-trim' | 'video-trim' | 'audio-merge' | 'audio-info' | 'video-info' | 'subtitle-convert' | AudioMode;
type AudioOptions = { sampleRate: number; channels: 1 | 2; bitDepth: 8 | 16 };

const categories: Category[] = ['All Tools', 'Audio Tools', 'Video Tools', 'Audio & Video Conversion', 'Transcription & Subtitles'];
const MAX_AUDIO_DURATION = 300;
const EMPTY_OPTIONS: AudioOptions = { sampleRate: 22050, channels: 1, bitDepth: 16 };
const videoExts = new Set(['mp4', 'm4v', 'mov', 'mkv', 'webm', 'avi']);
const audioExts = new Set(['mp3', 'wav', 'wave', 'm4a', 'aac', 'ogg', 'oga', 'flac', 'wma', 'webm']);

const toolVisuals: Record<string, { Icon: LucideIcon; mark: string }> = {
  'compress-video': { Icon: Shrink, mark: 'from-teal-400 via-emerald-500 to-green-600' },
  'video-to-webm': { Icon: RefreshCw, mark: 'from-emerald-400 via-teal-500 to-cyan-600' },
  'extract-audio': { Icon: AudioLines, mark: 'from-cyan-400 via-teal-500 to-emerald-600' },
  'audio-to-wav': { Icon: Waves, mark: 'from-lime-400 via-emerald-500 to-teal-600' },
  'compress-audio': { Icon: Volume2, mark: 'from-green-400 via-emerald-500 to-teal-700' },
  'mp3-to-wav': { Icon: Music, mark: 'from-fuchsia-400 via-violet-500 to-indigo-600' },
  'm4a-to-wav': { Icon: FileAudio, mark: 'from-indigo-400 via-blue-500 to-cyan-600' },
  'ogg-to-wav': { Icon: AudioWaveform, mark: 'from-purple-400 via-indigo-500 to-blue-600' },
  'flac-to-wav': { Icon: Disc3, mark: 'from-amber-400 via-orange-500 to-rose-600' },
  'aac-to-wav': { Icon: Radio, mark: 'from-pink-400 via-rose-500 to-orange-500' },
  'mp4-to-webm': { Icon: Film, mark: 'from-sky-400 via-blue-500 to-indigo-600' },
  'mov-to-webm': { Icon: Clapperboard, mark: 'from-orange-400 via-rose-500 to-pink-600' },
  'mkv-to-webm': { Icon: FileVideo, mark: 'from-blue-400 via-cyan-500 to-teal-600' },
  'audio-trimmer': { Icon: Scissors, mark: 'from-cyan-400 via-teal-500 to-emerald-600' },
  'video-trimmer': { Icon: Video, mark: 'from-sky-400 via-cyan-500 to-teal-600' },
  'merge-wav-audio': { Icon: Combine, mark: 'from-lime-400 via-green-500 to-emerald-700' },
  'audio-metadata': { Icon: Info, mark: 'from-teal-400 via-emerald-500 to-green-700' },
  'video-metadata': { Icon: FileType, mark: 'from-cyan-400 via-sky-500 to-emerald-600' },
  'srt-to-vtt': { Icon: Captions, mark: 'from-emerald-400 via-teal-500 to-cyan-600' },
  'vtt-to-srt': { Icon: ListMusic, mark: 'from-green-400 via-teal-500 to-cyan-600' },
};

function extensionOf(name: string) {
  return name.toLowerCase().split('.').pop() || '';
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function toolHref(slug: string) {
  return `/audio-video-tools/${slug}/`;
}

function isAcceptedFile(file: File, tool: AudioVideoTool) {
  const ext = extensionOf(file.name);
  if (tool.extensions?.length && !tool.extensions.includes(`.${ext}`)) return false;
  if (tool.mode === 'subtitle-convert') return ext === 'srt' || ext === 'vtt';
  if (tool.mode === 'audio-info') return audioExts.has(ext) || file.type.startsWith('audio/');
  if (tool.mode === 'video-info') return videoExts.has(ext) || file.type.startsWith('video/');
  if (tool.mode === 'audio-merge') return ext === 'wav' || ext === 'wave' || ['audio/wav', 'audio/x-wav', 'audio/wave'].includes(file.type);
  if (tool.mode === 'audio-trim') return audioExts.has(ext) || file.type.startsWith('audio/');
  if (tool.mode === 'video-trim') return videoExts.has(ext) || file.type.startsWith('video/');
  if (tool.mode === 'video-webm' || tool.mode === 'extract-audio') return videoExts.has(ext) || file.type.startsWith('video/');
  if (tool.mode === 'audio-compress') return ext === 'wav' || ext === 'wave' || ['audio/wav', 'audio/x-wav', 'audio/wave'].includes(file.type);
  return audioExts.has(ext) || file.type.startsWith('audio/');
}

function subtitleConversion(source: string, target: 'srt' | 'vtt') {
  const normalized = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  const blocks = normalized.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  const stamp = '(?:\\d{2}:)?\\d{2}:\\d{2}[,.]\\d{3}';
  const timing = new RegExp(`${stamp}\\s*-->\\s*${stamp}`);
  const cues = blocks.filter((block) => timing.test(block));
  if (!cues.length) throw new Error('No valid subtitle cues were found. Check the SRT or WebVTT file.');
  if (target === 'vtt') {
    const converted = cues.map((cue) => cue.replace(/(\d{2}:)?(\d{2}:\d{2}),(\d{3})/g, (_match, hours, rest, milliseconds) => `${hours || ''}${rest}.${milliseconds}`));
    return `WEBVTT\n\n${converted.join('\n\n')}\n`;
  }
  const converted = cues.map((cue, index) => {
    const lines = cue.split('\n');
    const timingIndex = lines.findIndex((line) => line.includes('-->'));
    if (timingIndex < 0) return '';
    const srtTiming = lines[timingIndex].replace(/(\d{2}:)?(\d{2}:\d{2})\.(\d{3})/g, (_match, hours, rest, milliseconds) => `${hours || '00:'}${rest},${milliseconds}`);
    return `${index + 1}\n${srtTiming}\n${lines.slice(timingIndex + 1).join('\n')}`;
  }).filter(Boolean);
  return `${converted.join('\n\n')}\n`;
}

function categoryFor(tool: AudioVideoTool): Category {
  if (tool.mode === 'subtitle-convert') return 'Transcription & Subtitles';
  if (tool.slug === 'compress-video') return 'Video Tools';
  if (tool.mode === 'video-webm' || tool.mode === 'extract-audio' || tool.mode === 'audio-wav') return 'Audio & Video Conversion';
  if (tool.mode === 'video-trim' || tool.mode === 'video-info' || tool.category === 'Video') return 'Video Tools';
  return 'Audio Tools';
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function writeText(data: DataView, offset: number, value: string) {
  for (let i = 0; i < value.length; i += 1) data.setUint8(offset + i, value.charCodeAt(i));
}

async function makeWav(source: AudioBuffer, options: AudioOptions, report: (fraction: number) => void) {
  if (!source.length || source.duration <= 0) throw new Error('The audio file contains no samples.');
  const frames = Math.ceil(source.length * options.sampleRate / source.sampleRate);
  if (source.duration > MAX_AUDIO_DURATION) throw new Error('This browser tool supports audio up to five minutes.');
  const bytesPerSample = options.bitDepth / 8;
  const dataBytes = frames * options.channels * bytesPerSample;
  if (dataBytes > 120 * 1024 * 1024) throw new Error('The selected WAV settings would create a file larger than 120 MB. Choose a lower sample rate or fewer channels.');
  const output = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(output);
  writeText(view, 0, 'RIFF'); view.setUint32(4, 36 + dataBytes, true); writeText(view, 8, 'WAVE');
  writeText(view, 12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, options.channels, true); view.setUint32(24, options.sampleRate, true);
  view.setUint32(28, options.sampleRate * options.channels * bytesPerSample, true);
  view.setUint16(32, options.channels * bytesPerSample, true); view.setUint16(34, options.bitDepth, true);
  writeText(view, 36, 'data'); view.setUint32(40, dataBytes, true);
  const inputs = Array.from({ length: Math.min(source.numberOfChannels, 2) }, (_, channel) => source.getChannelData(channel));
  const sampleStep = source.sampleRate / options.sampleRate;
  const blockFrames = 16384;
  for (let start = 0; start < frames; start += blockFrames) {
    const stop = Math.min(frames, start + blockFrames);
    for (let frame = start; frame < stop; frame += 1) {
      const sourcePosition = Math.min(source.length - 1, frame * sampleStep);
      const sourceFrame = Math.floor(sourcePosition);
      const nextFrame = Math.min(source.length - 1, sourceFrame + 1);
      const fraction = sourcePosition - sourceFrame;
      const interpolate = (samples: Float32Array | undefined, fallback = 0) => samples
        ? samples[sourceFrame] + (samples[nextFrame] - samples[sourceFrame]) * fraction
        : fallback;
      const left = interpolate(inputs[0]);
      const right = interpolate(inputs[1], left);
      const selected = options.channels === 1 ? [(left + right) / 2] : [left, right];
      for (let channel = 0; channel < options.channels; channel += 1) {
        const sample = Math.max(-1, Math.min(1, selected[channel] ?? 0));
        const index = 44 + (frame * options.channels + channel) * bytesPerSample;
        if (options.bitDepth === 8) view.setUint8(index, Math.round((sample + 1) * 127.5));
        else view.setInt16(index, sample < 0 ? Math.round(sample * 32768) : Math.round(sample * 32767), true);
      }
    }
    report(stop / frames);
    await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
  }
  return new Blob([output], { type: 'audio/wav' });
}

function audioSettings(mode: ToolMode, profile: string, convert: AudioOptions): AudioOptions {
  if (mode !== 'audio-compress') return convert;
  if (profile === 'small') return { sampleRate: 16000, channels: 1, bitDepth: 8 };
  if (profile === 'quality') return { sampleRate: 44100, channels: 2, bitDepth: 16 };
  return { sampleRate: 22050, channels: 1, bitDepth: 16 };
}

function chooseAudioMime() {
  const choices = [
    { mime: 'audio/webm;codecs=opus', extension: 'webm' },
    { mime: 'audio/ogg;codecs=opus', extension: 'ogg' },
    { mime: 'audio/mp4', extension: 'm4a' },
  ];
  return choices.find(({ mime }) => MediaRecorder.isTypeSupported(mime)) || null;
}

function ToolCard({ tool, tr }: { tool: AudioVideoTool; tr: (phrase: string) => string }) {
  const visual = toolVisuals[tool.slug] || toolVisuals['video-to-webm'];
  const Icon = visual.Icon;
  return <a href={toolHref(tool.slug)} className="group relative isolate flex min-h-[238px] flex-col overflow-hidden rounded-[1.65rem] border border-slate-200/90 bg-white p-5 shadow-[0_12px_32px_-25px_rgba(15,118,110,.45)] transition duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-[0_22px_42px_-24px_rgba(13,148,136,.35)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:p-6">
    <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-14 -z-10 h-32 w-32 rounded-full bg-emerald-50 opacity-0 blur-2xl transition duration-300 group-hover:opacity-100" />
    <div className="flex items-start justify-between gap-3">
      <span className={`inline-flex h-14 w-14 items-center justify-center rounded-[1.2rem] bg-gradient-to-br ${visual.mark} text-white shadow-lg shadow-emerald-900/15 ring-1 ring-white/70 transition duration-300 group-hover:rotate-[-4deg] group-hover:scale-105`}><Icon className="h-6 w-6" strokeWidth={2.2} /></span>
      <span className="rounded-full border border-teal-100 bg-teal-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[.12em] text-teal-800">{tr(categoryFor(tool))}</span>
    </div>
    <h3 className="mt-5 text-lg font-extrabold tracking-tight text-[#182230]">{tr(tool.name)}</h3>
    <p className="mt-2 text-sm leading-6 text-slate-600">{tr(tool.description)}</p>
    <div className="mt-auto flex items-center justify-between gap-3 pt-5">
      <span className="min-w-0 truncate text-xs font-semibold text-slate-500">{tr(tool.inputLabel)} <span className="px-1 text-teal-600" aria-hidden="true">→</span> {tr(tool.outputLabel)}</span>
      <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-extrabold text-teal-700">{tr('Open tool')} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
    </div>
  </a>;
}

export function AudioVideoTools({ slug }: { slug: string | null }) {
  const tr = useSiteTranslation();
  const selected = tools.find((tool) => tool.slug === slug) || null;
  return <div className="av-page min-h-screen bg-[#f4fbf8] text-[#182230]">
    {selected ? <AudioVideoWorkspace key={selected.slug} tool={selected} tr={tr} /> : <AudioVideoLanding tr={tr} />}
  </div>;
}

function AudioVideoLanding({ tr }: { tr: (phrase: string) => string }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category>('All Tools');
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return tools.filter((tool) => {
      const matchesCategory = category === 'All Tools' || categoryFor(tool) === category;
      return matchesCategory && `${tool.name} ${tool.description} ${tool.inputLabel} ${tool.outputLabel} ${tool.formats}`.toLowerCase().includes(normalized);
    });
  }, [query, category]);
  const popularTools = tools.filter((tool) => tool.popular).slice(0, 4);
  return <>
    <section className="relative isolate overflow-hidden border-b border-emerald-100/80 bg-[#f8fcfa]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_47%,rgba(45,212,191,.14),transparent_30%),radial-gradient(circle_at_9%_14%,rgba(16,185,129,.08),transparent_22%),radial-gradient(circle_at_92%_72%,rgba(110,231,183,.14),transparent_26%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[.17] [background-image:radial-gradient(rgba(13,148,136,.3)_0.7px,transparent_0.7px)] [background-size:17px_17px]" />
      <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 sm:pb-20 sm:pt-10 lg:px-8 lg:pb-24">
        <nav aria-label={tr('Breadcrumb')} className="mb-8 text-sm text-slate-500"><a href="/" className="font-semibold transition hover:text-teal-700">MyPDFBuilder</a><span aria-hidden="true"> / </span>{tr('Audio & Video')}</nav>
        <div className="grid items-center gap-10 lg:grid-cols-[1.12fr_.88fr] lg:gap-14">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200/80 bg-white/85 px-4 py-2 text-[11px] font-extrabold uppercase tracking-[.16em] text-teal-700 shadow-sm"><AudioLines className="h-4 w-4" />{tr('Local media tools')}</span>
            <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-black leading-[1.06] tracking-[-.045em] text-[#152a2b] sm:text-5xl lg:mx-0 lg:text-[4.2rem]"><span className="block">{tr('Free Online Audio & Video Tools')}</span><span className="mt-2 block bg-gradient-to-r from-teal-500 via-emerald-500 to-green-600 bg-clip-text text-transparent">{tr('Convert, trim and manage media')}</span></h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg lg:mx-0">{tr('Convert, compress, trim, extract and inspect audio and video files with browser-based tools.')}</p>
            <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-slate-500 lg:mx-0">{tr('Files are processed on your device when your browser supports the selected format. Speech transcription is not available.')}</p>
            <div className="mx-auto mt-7 flex max-w-2xl flex-col gap-3 sm:flex-row lg:mx-0">
              <label className="relative flex-1"><span className="sr-only">{tr('Search audio and video tools')}</span><Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-600" /><input aria-label={tr('Search audio and video tools')} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={tr('Search audio and video tools...')} className="h-13 w-full rounded-2xl border border-teal-100 bg-white/95 py-3.5 pl-12 pr-4 text-base shadow-[0_12px_30px_-22px_rgba(15,118,110,.5)] outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-100" /></label>
              <a href="#tools" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 px-6 py-3 font-extrabold text-white shadow-lg shadow-emerald-700/20 transition hover:-translate-y-0.5 hover:from-teal-600 hover:to-emerald-600">{tr('Explore tools')} <ArrowRight className="h-4 w-4" /></a>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-600 lg:justify-start"><span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" />{tr('Files stay in your browser')}</span><span className="inline-flex items-center gap-2"><span className="font-black text-teal-600">{tools.length}</span>{tr('tools')}</span><span className="inline-flex items-center gap-2"><AudioLines className="h-4 w-4 text-teal-600" />{tr('Audio')} &amp; {tr('Video')}</span></div>
          </div>
          <div className="relative mx-auto w-full max-w-[430px]">
            <div aria-hidden="true" className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-teal-200/45 via-emerald-100/55 to-lime-100/50 blur-2xl" />
            <div className="relative rounded-[2rem] border border-white/90 bg-white/90 p-5 shadow-[0_26px_70px_-38px_rgba(13,148,136,.38)] backdrop-blur-xl sm:p-6">
              <div className="mb-5 flex items-center justify-between"><div><p className="text-[11px] font-extrabold uppercase tracking-[.17em] text-teal-700">{tr('Popular tools')}</p><h2 className="mt-1 text-lg font-extrabold tracking-tight text-[#18302e]">{tr('Start with a common task')}</h2></div><span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-600 text-white shadow-md shadow-teal-700/20"><AudioLines className="h-5 w-5" /></span></div>
              <div className="grid grid-cols-2 gap-3">{popularTools.map((tool) => { const visual = toolVisuals[tool.slug] || toolVisuals['video-to-webm']; const Icon = visual.Icon; return <a key={tool.slug} href={toolHref(tool.slug)} className="group flex min-h-[112px] flex-col items-start justify-between rounded-2xl border border-slate-100 bg-[#fbfefd] p-3.5 transition hover:-translate-y-0.5 hover:border-teal-200 hover:bg-teal-50/60 hover:shadow-md sm:p-4"><span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${visual.mark} text-white shadow-sm`}><Icon className="h-[18px] w-[18px]" /></span><span className="mt-3 flex w-full items-center justify-between gap-2 text-sm font-bold leading-5 text-slate-700 group-hover:text-teal-800"><span>{tr(tool.name)}</span><ArrowRight className="h-4 w-4 shrink-0 text-teal-600 transition group-hover:translate-x-0.5" /></span></a>; })}</div>
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-100 bg-gradient-to-r from-teal-50 to-emerald-50 px-4 py-3 text-xs font-semibold leading-5 text-emerald-900"><ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />{tr('This section does not upload or store your media. Browser support determines which source files can be decoded.')}</div>
            </div>
            <span aria-hidden="true" className="absolute -right-4 top-8 h-8 w-8 rounded-xl border border-white bg-gradient-to-br from-lime-300 to-emerald-400 shadow-lg shadow-emerald-600/20 sm:-right-6"><Waves className="m-1.5 h-5 w-5 text-white" /></span>
          </div>
        </div>
      </div>
    </section>

    <section id="tools" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-extrabold uppercase tracking-[.16em] text-teal-700">{tr('Pick a task')}</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#18302e]">{tr('Simple tools for your media')}</h2></div><p aria-live="polite" className="text-sm font-semibold text-slate-500">{filtered.length} {tr(filtered.length === 1 ? 'tool' : 'tools')}</p></div>
      <div className="mb-7 flex gap-2 overflow-x-auto pb-2" role="group" aria-label={tr('Filter tools by category')}>{categories.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={`min-h-10 shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition ${category === item ? 'border-transparent bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-md shadow-teal-700/20' : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:text-teal-800'}`}>{tr(item)}</button>)}</div>
      {filtered.length ? <div className="space-y-10">{(category === 'All Tools' ? categories.slice(1) : [category]).map((group) => { const groupTools = filtered.filter((tool) => categoryFor(tool) === group); return groupTools.length ? <section key={group} aria-label={tr(group)}><div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-extrabold tracking-tight text-[#18302e]">{tr(group)}</h3><span className="text-xs font-bold text-slate-500">{groupTools.length} {tr(groupTools.length === 1 ? 'tool' : 'tools')}</span></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{groupTools.map((tool) => <ToolCard key={tool.slug} tool={tool} tr={tr} />)}</div></section> : null; })}</div> : <div className="rounded-3xl border border-dashed border-teal-200 bg-white p-8 text-center"><p className="font-bold text-slate-800">{tr('No available tools match this filter yet.')}</p><p className="mt-2 text-sm text-slate-600">{tr('Speech-to-text is unavailable because a transcription engine is not configured. SRT and WebVTT subtitle conversion are available in the Transcription & Subtitles category.')}</p><button type="button" onClick={() => { setQuery(''); setCategory('All Tools'); }} className="mt-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 px-4 py-2 text-sm font-bold text-white shadow-sm">{tr('Show available tools')}</button></div>}
      <div className="mt-10 rounded-3xl border border-teal-100 bg-gradient-to-r from-teal-50 to-emerald-50 p-5 sm:p-6"><div className="flex gap-3"><span className="mt-0.5 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 p-2 text-white shadow-sm"><AudioLines className="h-5 w-5" /></span><div><h3 className="font-extrabold text-emerald-950">{tr('Transcription and subtitles')}</h3><p className="mt-1 text-sm leading-6 text-emerald-900">{tr('SRT and WebVTT subtitle conversion is available. Speech-to-text and automatic subtitle generation require a transcription service that is not configured, so those features are not shown as working tools.')}</p></div></div></div>
    </section>

    <SharedFeatureGrid tr={tr} accent="teal" />
    <section className="bg-white py-10"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><div className="rounded-3xl border border-teal-100 bg-[#f5fbf8] p-5 sm:p-6"><h2 className="text-xl font-extrabold text-[#18302e]">{tr('Supported formats')}</h2><div className="mt-4 grid gap-5 sm:grid-cols-3"><div><h3 className="text-sm font-bold text-teal-800">{tr('Audio')}</h3><p className="mt-2 text-sm leading-6 text-slate-600">MP3 · WAV · M4A · OGG · FLAC · AAC</p></div><div><h3 className="text-sm font-bold text-teal-800">{tr('Video')}</h3><p className="mt-2 text-sm leading-6 text-slate-600">MP4 · M4V · MOV · MKV · WebM · AVI</p></div><div><h3 className="text-sm font-bold text-teal-800">{tr('Subtitles')}</h3><p className="mt-2 text-sm leading-6 text-slate-600">SRT · WebVTT</p></div></div><p className="mt-4 text-xs leading-5 text-slate-500">{tr('A file extension does not guarantee browser codec support. Check the accepted formats shown on each tool page.')}</p></div></div></section>

    <section className="relative isolate overflow-hidden bg-gradient-to-b from-white via-[#f7fcfa] to-emerald-50/70 py-14 sm:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute -right-28 top-4 h-80 w-80 rounded-full bg-teal-100/50 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 bottom-0 h-72 w-72 rounded-full bg-emerald-100/60 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center"><span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/80 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[.14em] text-teal-800"><Zap className="h-4 w-4" />{tr('Simple browser workflow')}</span><h2 className="mt-4 text-3xl font-black tracking-tight text-[#18302e] sm:text-4xl">{tr('How it works')}</h2><p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">{tr('Choose a tool, select a local file, set the available options, then process and download your copy.')}</p></div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {[
            { number: '01', icon: AudioLines, title: 'Choose your media tool', text: 'Pick an audio or video task from the tool list above.' },
            { number: '02', icon: SlidersHorizontal, title: 'Select a file and options', text: 'Add a supported file and adjust the controls available for that task.' },
            { number: '03', icon: ArrowDownToLine, title: 'Process and download', text: 'Run the conversion in your browser, then save the finished file.' },
          ].map(({ number, icon: Icon, title, text }) => <article key={number} className="group relative overflow-hidden rounded-[1.65rem] border border-white bg-white/90 p-5 shadow-[0_16px_45px_-34px_rgba(15,118,110,.48)] ring-1 ring-teal-900/[.04] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_50px_-32px_rgba(15,118,110,.4)] sm:p-6">
            <div className="flex items-center justify-between"><span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-lg shadow-teal-700/20"><Icon className="h-5 w-5" /></span><span className="text-3xl font-black tracking-tight text-teal-100 transition group-hover:text-teal-200">{number}</span></div>
            <h3 className="mt-5 text-lg font-extrabold tracking-tight text-[#18302e]">{tr(title)}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{tr(text)}</p>
          </article>)}
        </div>
        <div className="mt-5 grid gap-5 rounded-[1.8rem] border border-teal-100 bg-white/90 p-5 shadow-sm sm:p-7 lg:grid-cols-[auto_minmax(0,1fr)_minmax(230px,.72fr)] lg:items-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-800/15"><ShieldCheck className="h-7 w-7" /></span>
          <div><p className="text-xs font-extrabold uppercase tracking-[.14em] text-teal-700">{tr('Privacy and compatibility')}</p><h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#18302e] sm:text-2xl">{tr('Private processing on your device')}</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{tr('Audio and video files are processed in your browser and are not uploaded to MyPDFBuilder or stored on a conversion server.')}</p></div>
          <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-orange-50 p-4"><div className="flex items-center gap-2 text-sm font-extrabold text-amber-950"><Info className="h-4 w-4" />{tr('Check compatibility')}</div><p className="mt-2 text-xs leading-5 text-amber-900">{tr('Browser codec support varies. A format that plays on one device may not convert on another; each tool shows its supported inputs and limits.')}</p></div>
        </div>
      </div>
    </section>

    <RelatedGuides tr={tr} accent="teal" />
    <section className="relative overflow-hidden bg-white py-14 sm:py-20"><div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-emerald-50/70 to-transparent" /><div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><div className="mx-auto max-w-3xl"><div className="text-center"><span className="inline-flex items-center gap-2 rounded-full border border-teal-100 bg-teal-50 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[.14em] text-teal-800"><AudioLines className="h-4 w-4" />{tr('Audio & Video')}</span><h2 className="mt-4 text-3xl font-black tracking-tight text-[#18302e] sm:text-4xl">{tr('Frequently Asked Questions')}</h2><p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">{tr('Answers to common questions about audio and video tools, supported formats and local processing.')}</p></div><div className="mt-8 space-y-3">{[
      ['Which audio and video formats are supported?', 'The tools accept the formats shown on each page. Whether a file can be decoded or recorded depends on the codecs supported by your browser and device.'],
      ['How do I convert audio files?', 'Choose a format-specific WAV converter or the general Audio Converter to WAV. The output settings let you choose sample rate, channel count and bit depth.'],
      ['Can I trim or merge audio?', 'Audio Cutter exports a selected time range as WAV. Merge WAV Audio joins two to ten WAV files in the order shown on the page.'],
      ['What does video compression do?', 'It records a playable video as WebM with a selected resolution and quality profile. The output may be larger when the source is already efficient.'],
      ['Can I extract audio from video?', 'Yes. The Extract Audio tool records the video audio track in an audio-only format supported by your browser.'],
      ['Does MyPDFBuilder transcribe speech or generate subtitles?', 'No speech recognition service is configured. SRT and WebVTT files can be converted between formats, but audio is not transcribed and subtitles are not generated.'],
      ['What are the file size and duration limits?', 'Audio tools accept up to 50 MB and five minutes. Video tools accept up to 100 MB and ten minutes. Each page displays its own limits.'],
      ['Are my files uploaded or stored?', 'No. These media tools process selected files in the browser. Removing a file clears it from the tool workspace; the browser does not send it to MyPDFBuilder.'],
      ['Do I need to install software?', 'No installation is required. Use a current browser that supports the selected media format.'],
    ].map(([question, answer]) => <details key={question} className="group overflow-hidden rounded-2xl border border-slate-200 bg-[#f4f5f6] transition duration-200 open:border-teal-200 open:bg-white open:shadow-[0_12px_36px_-28px_rgba(13,148,136,.45)]"><summary className="flex min-h-[58px] cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 outline-none transition hover:text-teal-800 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-500 [&::-webkit-details-marker]:hidden sm:px-6"><span>{tr(question)}</span><ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180 group-open:text-teal-700" /></summary><div className="px-5 pb-5 sm:px-6"><p className="border-t border-slate-200 pt-4 text-sm leading-6 text-slate-600">{tr(answer)}</p></div></details>)}</div><div className="mt-9 rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50 to-emerald-50 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6"><div><h3 className="font-extrabold text-[#18302e]">{tr('Related tools')}</h3><p className="mt-1 text-sm text-slate-600">{tr('Explore the PDF tools alongside your media workflows.')}</p></div><div className="mt-4 flex flex-wrap gap-2 sm:mt-0"><a className="rounded-full border border-teal-200 bg-white px-4 py-2 text-sm font-bold text-teal-900 transition hover:border-teal-400" href="/pdf-to-jpg/">{tr('PDF to JPG')}</a><a className="rounded-full border border-teal-200 bg-white px-4 py-2 text-sm font-bold text-teal-900 transition hover:border-teal-400" href="/jpg-to-pdf/">{tr('JPG to PDF')}</a><a className="rounded-full border border-teal-200 bg-white px-4 py-2 text-sm font-bold text-teal-900 transition hover:border-teal-400" href="/tools/">{tr('Browse PDF tools')}</a></div></div></div></div></section>
  </>;
}

function AudioVideoWorkspace({ tool, tr }: { tool: AudioVideoTool; tr: (phrase: string) => string }) {
  const mode = tool.mode as ToolMode;
  const visual = toolVisuals[tool.slug] || toolVisuals['video-to-webm'];
  const ToolIcon = visual.Icon;
  const CategoryIcon = categoryFor(tool) === 'Audio Tools' ? AudioLines : categoryFor(tool) === 'Transcription & Subtitles' ? Captions : Video;
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mergeFiles, setMergeFiles] = useState<File[]>([]);
  const [trimStart, setTrimStart] = useState('0');
  const [trimEnd, setTrimEnd] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [output, setOutput] = useState<Blob | null>(null);
  const [outputName, setOutputName] = useState('');
  const [profile, setProfile] = useState('balanced');
  const [resolution, setResolution] = useState('720');
  const [audioOptions, setAudioOptions] = useState<AudioOptions>(EMPTY_OPTIONS);
  const [videoDuration, setVideoDuration] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [videoDimensions, setVideoDimensions] = useState({ width: 0, height: 0 });
  const [sourceUrl, setSourceUrl] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  useEffect(() => {
    if (!file) { setSourceUrl(''); setVideoDuration(0); setAudioDuration(0); setVideoDimensions({ width: 0, height: 0 }); return; }
    const url = URL.createObjectURL(file);
    setSourceUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    if (!output) { setResultUrl(''); return; }
    const url = URL.createObjectURL(output);
    setResultUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [output]);
  const videoTool = mode === 'video-webm' || mode === 'extract-audio' || mode === 'video-trim' || mode === 'video-info';
  const maxBytes = tool.maxBytes;
  const acceptFiles = (candidates: FileList | File[]) => {
    const picked = Array.from(candidates);
    if (!picked.length) return;
    if (inputRef.current) inputRef.current.value = '';
    setError(''); setOutput(null); setOutputName(''); setProgress(null); setStage('');
    const accepted = mode === 'audio-merge' ? [...mergeFiles, ...picked] : picked.slice(0, 1);
    if (accepted.some((candidate) => candidate.size > maxBytes)) { setError(tr('Choose a file under {limit}.').replace('{limit}', formatBytes(maxBytes))); return; }
    const unsupported = accepted.find((candidate) => !isAcceptedFile(candidate, tool));
    if (unsupported) { setError(`${tr('That file type is not supported here.')} ${tr(tool.formats)}`); return; }
    if (mode === 'audio-merge' && accepted.length > 10) { setError(tr('Choose no more than ten WAV files to merge.')); return; }
    if (mode === 'audio-merge' && accepted.reduce((total, candidate) => total + candidate.size, 0) > 100 * 1024 * 1024) { setError(tr('The combined WAV inputs must be under 100 MB.')); return; }
    if (mode === 'audio-merge') setMergeFiles(accepted);
    else setMergeFiles([]);
    setFile(accepted[0] || null);
    setTrimStart('0'); setTrimEnd('');
  };
  const acceptFile = (candidate: File | undefined, candidates?: FileList) => acceptFiles(candidates || (candidate ? [candidate] : []));
  const clearFile = () => { setFile(null); setMergeFiles([]); setOutput(null); setOutputName(''); setError(''); setProgress(null); setStage(''); setTrimStart('0'); setTrimEnd(''); if (inputRef.current) inputRef.current.value = ''; };
  const updateMergeFiles = (next: File[]) => { setMergeFiles(next); setFile(next[0] || null); setOutput(null); setOutputName(''); };

  // Recordings made with MediaRecorder often report an Infinite duration until
  // the browser has seeked to the end of the file.
  const resolveDuration = (media: HTMLMediaElement) => {
    if (media.duration === Infinity) media.currentTime = Number.MAX_SAFE_INTEGER;
  };

  const processAudio = async () => {
    if (!file) return;
    setBusy(true); setError(''); setOutput(null); setProgress(null); setStage('Reading the file');
    let context: AudioContext | null = null;
    try {
      const bytes = await file.arrayBuffer();
      setStage('Decoding audio in your browser');
      context = new AudioContext();
      const decoded = await context.decodeAudioData(bytes);
      if (decoded.duration > tool.maxDuration) throw new Error('This audio file is longer than the five-minute limit.');
      let source = decoded;
      if (mode === 'audio-trim') {
        const start = Number(trimStart);
        const end = Number(trimEnd || decoded.duration);
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end > decoded.duration) throw new Error('Choose a valid trim range within the audio duration.');
        const firstFrame = Math.floor(start * decoded.sampleRate);
        const lastFrame = Math.min(decoded.length, Math.ceil(end * decoded.sampleRate));
        source = context.createBuffer(decoded.numberOfChannels, lastFrame - firstFrame, decoded.sampleRate);
        for (let channel = 0; channel < decoded.numberOfChannels; channel += 1) source.copyToChannel(decoded.getChannelData(channel).subarray(firstFrame, lastFrame), channel);
      }
      const options = audioSettings(mode, profile, audioOptions);
      setStage('Re-encoding PCM samples'); setProgress(0);
      const result = await makeWav(source, options, setProgress);
      setOutput(result);
      const suffix = mode === 'audio-compress' ? '-compressed' : mode === 'audio-trim' ? '-trimmed' : '';
      setOutputName(`${file.name.replace(/\.[^.]+$/, '') || 'audio'}${suffix}.wav`);
      setProgress(1); setStage('Ready to download');
    } catch (caught) {
      setError(tr(caught instanceof Error ? caught.message : 'The browser could not decode this audio file.'));
      setProgress(null); setStage('');
    } finally {
      if (context && context.state !== 'closed') await context.close().catch(() => undefined);
      setBusy(false);
    }
  };

  const processMerge = async () => {
    if (mergeFiles.length < 2) return;
    setBusy(true); setError(''); setOutput(null); setProgress(0); setStage('Reading WAV files');
    let context: AudioContext | null = null;
    try {
      context = new AudioContext();
      const decoded: AudioBuffer[] = [];
      let duration = 0;
      for (const [index, input] of mergeFiles.entries()) {
        const buffer = await context.decodeAudioData(await input.arrayBuffer());
        duration += buffer.duration;
        if (duration > 300) throw new Error('The combined audio duration cannot exceed five minutes.');
        decoded.push(buffer);
        setProgress((index + 1) / (mergeFiles.length + 1));
      }
      const sampleRate = 44100;
      const totalFrames = Math.ceil(duration * sampleRate);
      const joined = context.createBuffer(2, totalFrames, sampleRate);
      const joinedLeft = joined.getChannelData(0);
      const joinedRight = joined.getChannelData(1);
      let offset = 0;
      for (const buffer of decoded) {
        const frames = Math.ceil(buffer.duration * sampleRate);
        const left = buffer.getChannelData(0);
        const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
        for (let frame = 0; frame < frames; frame += 1) {
          const pos = Math.min(buffer.length - 1, frame * buffer.sampleRate / sampleRate);
          const sourceFrame = Math.floor(pos);
          const nextFrame = Math.min(buffer.length - 1, sourceFrame + 1);
          const fraction = pos - sourceFrame;
          joinedLeft[offset + frame] = left[sourceFrame] + (left[nextFrame] - left[sourceFrame]) * fraction;
          joinedRight[offset + frame] = right[sourceFrame] + (right[nextFrame] - right[sourceFrame]) * fraction;
        }
        offset += frames;
      }
      setStage('Joining WAV audio');
      const result = await makeWav(joined, { sampleRate, channels: 2, bitDepth: 16 }, setProgress);
      setOutput(result); setOutputName('merged-audio.wav'); setProgress(1); setStage('Ready to download');
    } catch (caught) {
      setError(tr(caught instanceof Error ? caught.message : 'Could not merge these WAV files.'));
      setProgress(null); setStage('');
    } finally {
      if (context && context.state !== 'closed') await context.close().catch(() => undefined);
      setBusy(false);
    }
  };

  const processSubtitle = async () => {
    if (!file) return;
    setBusy(true); setError(''); setOutput(null); setStage('Reading subtitle cues');
    try {
      const source = await file.text();
      const target = tool.target === 'vtt' ? 'vtt' : 'srt';
      const converted = subtitleConversion(source, target);
      setOutput(new Blob([converted], { type: target === 'vtt' ? 'text/vtt;charset=utf-8' : 'application/x-subrip;charset=utf-8' }));
      setOutputName(`${file.name.replace(/\.(srt|vtt)$/i, '') || 'subtitles'}.${target}`);
      setStage('Subtitle file ready');
    } catch (caught) {
      setError(tr(caught instanceof Error ? caught.message : 'Could not convert this subtitle file.'));
      setStage('');
    } finally {
      setBusy(false);
    }
  };

  const processVideo = async () => {
    const video = videoRef.current;
    if (!file || !video) return;
    setBusy(true); setError(''); setOutput(null); setOutputName(''); setStage('Preparing the browser media recorder'); setProgress(null);
    let recorder: MediaRecorder | null = null;
    let frameRequest = 0;
    let sourceStream: MediaStream | null = null;
    let recordingStream: MediaStream | null = null;
    let endedHandler: (() => void) | null = null;
    try {
      if (!window.MediaRecorder) throw new Error('This browser does not support local media recording. Try a recent version of Chrome, Edge or Firefox.');
      if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !Number.isFinite(video.duration)) throw new Error('Wait for the video preview to load, then try again.');
      if (video.duration > tool.maxDuration) throw new Error('This tool supports videos up to ten minutes.');
      const startTime = mode === 'video-trim' ? Number(trimStart) : 0;
      const endTime = mode === 'video-trim' ? Number(trimEnd || video.duration) : video.duration;
      if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || startTime < 0 || endTime <= startTime || endTime > video.duration) throw new Error('Choose a valid trim range within the video duration.');
      sourceStream = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream?.() || null;
      if (!sourceStream) throw new Error('This browser cannot capture local video playback for conversion.');

      let mime = '';
      let extension = 'webm';
      let targetStream: MediaStream;
      let canvas: HTMLCanvasElement | null = null;
      if (mode === 'extract-audio') {
        if (!sourceStream.getAudioTracks().length) throw new Error('No audio track was detected in this video.');
        const selectedMime = chooseAudioMime();
        if (!selectedMime) throw new Error('This browser cannot record an audio-only output format.');
        mime = selectedMime.mime; extension = selectedMime.extension;
        targetStream = new MediaStream(sourceStream.getAudioTracks());
      } else {
        const videoMimeCandidates = sourceStream.getAudioTracks().length
          ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
          : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
        const videoMime = videoMimeCandidates.find((candidate) => MediaRecorder.isTypeSupported(candidate));
        if (!videoMime) throw new Error('This browser cannot create WebM video.');
        mime = videoMime; extension = 'webm';
        canvas = document.createElement('canvas');
        const maxEdge = resolution === 'original' ? Infinity : Number(resolution);
        const scale = Number.isFinite(maxEdge) ? Math.min(1, maxEdge / Math.max(video.videoWidth, video.videoHeight)) : 1;
        canvas.width = Math.max(2, Math.floor(video.videoWidth * scale / 2) * 2);
        canvas.height = Math.max(2, Math.floor(video.videoHeight * scale / 2) * 2);
        const stream = canvas.captureStream(24);
        sourceStream.getAudioTracks().forEach((track) => stream.addTrack(track));
        targetStream = stream;
      }

      const bitrate = profile === 'small' ? 700_000 : profile === 'quality' ? 3_000_000 : 1_500_000;
      recorder = new MediaRecorder(targetStream, { mimeType: mime, ...((mode === 'video-webm' || mode === 'video-trim') ? { videoBitsPerSecond: bitrate, audioBitsPerSecond: profile === 'small' ? 64_000 : 128_000 } : {}) });
      recordingStream = targetStream;
      const chunks: BlobPart[] = [];
      const resultPromise = new Promise<Blob>((resolve, reject) => {
        let capturedBytes = 0;
        recorder!.ondataavailable = (event) => {
          if (!event.data.size) return;
          capturedBytes += event.data.size;
          if (capturedBytes > 200 * 1024 * 1024) {
            reject(new Error('The output would exceed 200 MB. Choose a shorter video or lower quality.'));
            if (recorder?.state === 'recording') recorder.stop();
            return;
          }
          chunks.push(event.data);
        };
        recorder!.onerror = () => reject(new Error('The browser stopped recording before the file was complete.'));
        recorder!.onstop = () => resolve(new Blob(chunks, { type: recorder?.mimeType || mime }));
      });
      video.pause();
      video.currentTime = startTime;
      setStage(mode === 'extract-audio' ? 'Capturing the audio track locally' : mode === 'video-trim' ? 'Recording the selected video segment' : 'Converting video locally');
      recorder.start(750);
      const drawFrame = () => {
        if (canvas && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
        if (!video.ended && recorder?.state === 'recording') frameRequest = requestAnimationFrame(drawFrame);
      };
      if (canvas) frameRequest = requestAnimationFrame(drawFrame);
      const updateProgress = () => {
        const range = Math.max(.01, endTime - startTime);
        setProgress(Math.min(0.99, Math.max(0, (video.currentTime - startTime) / range)));
        if (mode === 'video-trim' && video.currentTime >= endTime && recorder?.state === 'recording') recorder.stop();
      };
      video.addEventListener('timeupdate', updateProgress);
      endedHandler = () => { if (recorder?.state === 'recording') recorder.stop(); };
      video.addEventListener('ended', endedHandler, { once: true });
      try {
        await video.play();
        const result = await resultPromise;
        if (!result.size) throw new Error('The browser did not create a media file. Try another source format or a browser with local recording support.');
        setOutput(result);
        const suffix = mode === 'extract-audio' ? '-audio' : mode === 'video-trim' ? '-trimmed' : '-converted';
        setOutputName(`${file.name.replace(/\.[^.]+$/, '') || 'media'}${suffix}.${extension}`);
        setProgress(1); setStage('Ready to download');
      } finally {
        video.pause();
        video.removeEventListener('timeupdate', updateProgress);
      }
    } catch (caught) {
      if (recorder?.state === 'recording') recorder.stop();
      setError(tr(caught instanceof Error ? caught.message : 'The browser could not process this video.'));
      setProgress(null); setStage('');
    } finally {
      cancelAnimationFrame(frameRequest);
      if (endedHandler && video) video.removeEventListener('ended', endedHandler);
      recordingStream?.getTracks().forEach((track) => track.stop());
      if (sourceStream && sourceStream !== recordingStream) sourceStream.getTracks().forEach((track) => track.stop());
      setBusy(false);
    }
  };

  const handleProcess = () => {
    if (mode === 'audio-merge') void processMerge();
    else if (mode === 'subtitle-convert') void processSubtitle();
    else if (videoTool) void processVideo();
    else void processAudio();
  };
  const metadataTool = mode === 'audio-info' || mode === 'video-info';
  const processLabel = mode === 'extract-audio' ? tr('Extract audio') : mode === 'audio-wav' ? tr('Convert to WAV') : mode === 'audio-compress' ? tr('Compress WAV') : mode === 'audio-trim' ? tr('Trim audio') : mode === 'audio-merge' ? tr('Merge WAV files') : mode === 'subtitle-convert' ? tr(tool.target === 'vtt' ? 'Convert to VTT' : 'Convert to SRT') : mode === 'video-trim' ? tr('Trim video') : tool.slug === 'compress-video' ? tr('Compress video') : tr('Convert to WebM');
  const resultPercent = file && output ? Math.round((output.size / file.size) * 100) : 0;
  return <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
    <nav aria-label={tr('Breadcrumb')} className="mb-5 text-sm text-slate-500"><a href="/" className="hover:text-indigo-700">MyPDFBuilder</a><span aria-hidden="true"> / </span><a href="/audio-video-tools/" className="hover:text-indigo-700">{tr('Audio & Video Tools')}</a><span aria-hidden="true"> / </span><span aria-current="page">{tr(tool.name)}</span></nav>
    <div className="mb-8 flex items-start gap-4"><span className={`inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-[1.2rem] bg-gradient-to-br ${visual.mark} text-white shadow-lg shadow-emerald-900/15`}><ToolIcon className="h-6 w-6" /></span><div><span className="inline-flex items-center gap-2 rounded-full border border-teal-100 bg-white px-3 py-1.5 text-xs font-extrabold uppercase tracking-[.13em] text-teal-800"><CategoryIcon className="h-4 w-4" />{tr(categoryFor(tool))}</span><h1 className="mt-2 text-3xl font-black tracking-tight text-[#18302e] sm:text-4xl">{tr(tool.name)}</h1><p className="mt-2 max-w-3xl text-base leading-7 text-slate-600">{tr(tool.description)}</p></div></div>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,.75fr)]">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-label={`${tool.name} workspace`}>
        <input ref={inputRef} data-testid="av-file-input" className="sr-only" type="file" multiple={mode === 'audio-merge'} accept={tool.accept} onChange={(event) => acceptFile(event.currentTarget.files?.[0], event.currentTarget.files || undefined)} />
        <div onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false); }} onDrop={(event) => { event.preventDefault(); setIsDragging(false); acceptFile(event.dataTransfer.files?.[0], event.dataTransfer.files); }} className={`rounded-3xl border-2 border-dashed p-7 text-center transition sm:p-10 ${isDragging ? 'border-indigo-500 bg-indigo-50' : file ? 'border-teal-300 bg-teal-50/40' : 'border-slate-300 bg-slate-50 hover:border-indigo-400'}`}>
        {file ? <><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-800">{videoTool ? <FileVideo className="h-6 w-6" /> : <FileAudio className="h-6 w-6" />}</div><p className="mt-3 break-all font-bold text-slate-900">{mode === 'audio-merge' ? mergeFiles.length + ' ' + tr('files selected') : file.name}</p><p className="mt-1 text-sm text-slate-600">{mode === 'audio-merge' ? formatBytes(mergeFiles.reduce((total, item) => total + item.size, 0)) : formatBytes(file.size)}</p><div className="mt-4 flex flex-wrap justify-center gap-2"><button type="button" onClick={() => inputRef.current?.click()} className="min-h-10 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:border-indigo-400">{tr(mode === 'audio-merge' ? 'Add WAV files' : 'Replace file')}</button><button type="button" onClick={clearFile} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" /> {tr('Remove')}</button></div></> : <><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-800"><Upload className="h-6 w-6" /></div><h2 className="mt-3 text-lg font-extrabold">{tr(mode === 'audio-merge' ? 'Drop WAV files here' : 'Drop one file here')}</h2><p className="mt-1 text-sm text-slate-600">{tr('or select a file from your device')}</p><button type="button" onClick={() => inputRef.current?.click()} className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-6 py-3 font-bold text-white shadow-sm transition hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"><Upload className="h-4 w-4" /> {tr('Choose file')}</button><p className="mt-3 text-xs text-slate-500">{tr('Maximum file size')} {formatBytes(maxBytes)} · {tr('up to')} {tool.maxDuration / 60} {tr('minutes')}</p></>}
        </div>

        {mode === 'audio-merge' && mergeFiles.length > 0 && <ol aria-label={tr('WAV files in merge order')} className="mt-4 space-y-2">{mergeFiles.map((item, index) => <li key={`${item.name}-${item.size}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"><span className="min-w-0 flex-1 truncate"><strong>{index + 1}.</strong> {item.name} <span className="text-slate-500">({formatBytes(item.size)})</span></span><span className="flex gap-1"><button type="button" aria-label={`${tr('Move up')} ${item.name}`} disabled={index === 0} onClick={() => { const next = [...mergeFiles]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; updateMergeFiles(next); }} className="rounded border px-2 py-1 disabled:opacity-40">↑</button><button type="button" aria-label={`${tr('Move down')} ${item.name}`} disabled={index === mergeFiles.length - 1} onClick={() => { const next = [...mergeFiles]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; updateMergeFiles(next); }} className="rounded border px-2 py-1 disabled:opacity-40">↓</button><button type="button" aria-label={`${tr('Remove')} ${item.name}`} onClick={() => updateMergeFiles(mergeFiles.filter((_, itemIndex) => itemIndex !== index))} className="rounded border border-rose-200 px-2 py-1 text-rose-700">×</button></span></li>)}</ol>}
        {mode !== 'subtitle-convert' && file && sourceUrl && (videoTool ? <video data-testid="av-video-preview" ref={videoRef} src={sourceUrl} controls playsInline preload="metadata" onLoadedMetadata={(event) => { const media = event.currentTarget; setVideoDimensions({ width: media.videoWidth, height: media.videoHeight }); resolveDuration(media); }} onDurationChange={(event) => { const media = event.currentTarget; if (!Number.isFinite(media.duration)) return; if (media.currentTime > media.duration - 0.01) media.currentTime = 0; setVideoDuration(media.duration); if (mode === 'video-trim') setTrimEnd(String(Math.floor(media.duration * 100) / 100)); }} onError={() => setError(tr('The browser cannot play this file. Try another supported format.'))} className="mt-5 max-h-[420px] w-full rounded-2xl bg-slate-950" /> : <audio src={sourceUrl} controls preload="metadata" onLoadedMetadata={(event) => resolveDuration(event.currentTarget)} onDurationChange={(event) => { const media = event.currentTarget; const { duration } = media; if (!Number.isFinite(duration)) return; if (media.currentTime > duration - 0.01) media.currentTime = 0; setAudioDuration(duration); if (mode === 'audio-trim') setTrimEnd(String(Math.floor(duration * 100) / 100)); }} onError={() => setError(tr('The browser cannot play this file. Try another supported format.'))} className="mt-5 w-full" />)}
        {videoTool && videoDuration > 0 && <p className="mt-2 text-xs text-slate-500">{tr('Duration')} {Math.floor(videoDuration / 60)}:{String(Math.floor(videoDuration % 60)).padStart(2, '0')}{videoDuration > tool.maxDuration ? ` · ${tr('This file is over the supported duration.')}` : ''}</p>}
        {(mode === 'audio-trim' || mode === 'video-trim') && file && <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2"><label className="text-sm font-semibold">{tr('Start time (seconds)')}<input type="number" min="0" step="0.1" value={trimStart} onChange={(event) => setTrimStart(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3" /></label><label className="text-sm font-semibold">{tr('End time (seconds)')}<input type="number" min="0.1" step="0.1" max={videoTool ? videoDuration : audioDuration} value={trimEnd} onChange={(event) => setTrimEnd(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3" /></label><p className="text-xs leading-5 text-slate-500 sm:col-span-2">{tr('Output includes only the selected time range. Video trimming records the segment as WebM.')}</p></div>}
        {metadataTool && file && <dl className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2"><div><dt className="font-bold text-slate-700">{tr('File name')}</dt><dd className="mt-1 break-all text-slate-600">{file.name}</dd></div><div><dt className="font-bold text-slate-700">{tr('File size')}</dt><dd className="mt-1 text-slate-600">{formatBytes(file.size)}</dd></div><div><dt className="font-bold text-slate-700">{tr('Media type')}</dt><dd className="mt-1 text-slate-600">{file.type || tr('Not provided by the browser')}</dd></div><div><dt className="font-bold text-slate-700">{tr('Last modified')}</dt><dd className="mt-1 text-slate-600">{new Date(file.lastModified).toLocaleString()}</dd></div>{videoTool && videoDuration > 0 && <div><dt className="font-bold text-slate-700">{tr('Duration')}</dt><dd className="mt-1 text-slate-600">{videoDuration.toFixed(2)} {tr('seconds')}</dd></div>}{mode === 'audio-info' && audioDuration > 0 && <div><dt className="font-bold text-slate-700">{tr('Duration')}</dt><dd className="mt-1 text-slate-600">{audioDuration.toFixed(2)} {tr('seconds')}</dd></div>}{mode === 'video-info' && videoDimensions.width > 0 && <div><dt className="font-bold text-slate-700">{tr('Video dimensions')}</dt><dd className="mt-1 text-slate-600">{videoDimensions.width} × {videoDimensions.height}</dd></div>}<p className="text-xs text-slate-500 sm:col-span-2">{tr('The browser exposes basic playback details, not every embedded metadata field.')}</p></dl>}

        {!videoTool && file && (mode === 'audio-wav' || mode === 'audio-compress' || mode === 'audio-trim') && <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4"><h2 className="font-extrabold">{tr('Output settings')}</h2>{mode === 'audio-compress' ? <label className="mt-3 block text-sm font-semibold">{tr('Compression profile')}<select aria-label={tr('Compression profile')} value={profile} onChange={(event) => setProfile(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"><option value="small">{tr('Smaller · 16 kHz · mono · 8-bit')}</option><option value="balanced">{tr('Balanced · 22.05 kHz · mono · 16-bit')}</option><option value="quality">{tr('Higher quality · 44.1 kHz · stereo · 16-bit')}</option></select></label> : <div className="mt-3 grid gap-3 sm:grid-cols-3"><label className="text-sm font-semibold">{tr('Sample rate')}<select aria-label={tr('Sample rate')} value={audioOptions.sampleRate} onChange={(event) => setAudioOptions((value) => ({ ...value, sampleRate: Number(event.target.value) }))} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3"><option value="16000">16 kHz</option><option value="22050">22.05 kHz</option><option value="44100">44.1 kHz</option></select></label><label className="text-sm font-semibold">{tr('Channels')}<select aria-label={tr('Channels')} value={audioOptions.channels} onChange={(event) => setAudioOptions((value) => ({ ...value, channels: Number(event.target.value) as 1 | 2 }))} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3"><option value="1">{tr('Mono')}</option><option value="2">{tr('Stereo')}</option></select></label><label className="text-sm font-semibold">{tr('Bit depth')}<select aria-label={tr('Bit depth')} value={audioOptions.bitDepth} onChange={(event) => setAudioOptions((value) => ({ ...value, bitDepth: Number(event.target.value) as 8 | 16 }))} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3"><option value="8">8-bit</option><option value="16">16-bit</option></select></label></div>}</div>}
        {videoTool && file && (mode === 'video-webm' || mode === 'video-trim') && <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2"><label className="text-sm font-semibold">{tr('Output resolution')}<select aria-label={tr('Output resolution')} value={resolution} onChange={(event) => setResolution(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3"><option value="original">{tr('Original')}</option><option value="1920">{tr('1080p maximum')}</option><option value="1280">{tr('720p maximum')}</option><option value="854">{tr('480p maximum')}</option></select></label><label className="text-sm font-semibold">{tr('Video quality')}<select aria-label={tr('Video quality')} value={profile} onChange={(event) => setProfile(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3"><option value="small">{tr('Smaller file')}</option><option value="balanced">{tr('Balanced')}</option><option value="quality">{tr('Higher quality')}</option></select></label></div>}

        {error && <div role="alert" className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold leading-6 text-rose-900">{error}</div>}
        {busy && <div className="mt-5" role="status" aria-live="polite"><div className="flex items-center justify-between gap-3 text-sm font-bold text-slate-800"><span>{tr(stage)}</span>{progress !== null && <span>{Math.round(progress * 100)}%</span>}</div>{progress !== null && <progress className="av-progress mt-2 h-2 w-full overflow-hidden rounded-full" max="1" value={progress} aria-label={tr('Processing progress')} />}</div>}
        {!metadataTool && <button type="button" onClick={handleProcess} disabled={!file || busy || (mode === 'audio-merge' && mergeFiles.length < 2) || ((mode === 'video-webm' || mode === 'video-trim' || mode === 'extract-audio') && (!videoDuration || videoDuration > tool.maxDuration))} className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#172554] px-5 py-3 font-extrabold text-white transition hover:bg-indigo-900 disabled:cursor-not-allowed disabled:opacity-50">{busy ? tr('Processing in your browser…') : <><Zap className="h-4 w-4" /> {processLabel}</>}</button>}
        {output && <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4" role="status"><div className="flex items-center gap-2 font-extrabold text-emerald-950"><CheckCircle2 className="h-5 w-5" /> {tr('File ready')}</div><p className="mt-1 break-all text-sm text-emerald-900">{outputName}</p><p className="mt-1 text-sm text-emerald-900">{tr('Original')} {mode === 'audio-merge' ? mergeFiles.length + ' files · ' + formatBytes(mergeFiles.reduce((total, input) => total + input.size, 0)) : formatBytes(file?.size || 0)} · {tr('Output')} {formatBytes(output.size)}{mode === 'audio-compress' && file && ` · ${resultPercent >= 100 ? `${resultPercent - 100}% ${tr('larger')}` : `${100 - resultPercent}% ${tr('smaller')}`}`}</p>{resultUrl && (output.type.startsWith('audio/') ? <audio className="mt-3 w-full" controls src={resultUrl} /> : <video className="mt-3 max-h-72 w-full rounded-xl bg-slate-950" controls playsInline src={resultUrl} />)}<button type="button" onClick={() => saveBlob(output, outputName)} className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 font-bold text-white hover:bg-emerald-800"><ArrowDownToLine className="h-4 w-4" /> {tr('Download file')}</button><button type="button" onClick={clearFile} className="ml-2 mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white px-5 py-2.5 font-bold text-emerald-900 hover:bg-emerald-100">{tr('Convert another')}</button></div>}
      </section>

      <aside className="space-y-4"><section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-teal-700" /><h2 className="font-extrabold">{tr('Supported files')}</h2></div><p className="mt-3 text-sm leading-6 text-slate-600">{tr(tool.formats)}</p><p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">{tr('Maximum file size')} {formatBytes(maxBytes)}. {tr('Maximum duration')} {tool.maxDuration / 60} {tr('minutes')}. {tr('Source codec support varies by browser.')}</p></section><section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold">{tr('How to use this tool')}</h2><ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-600"><li>{tr('Select one compatible file or drop it into the upload area.')}</li><li>{tr('Choose the available output settings.')}</li><li>{tr('Start local processing, check the output preview and file size, then download.')}</li></ol></section><section className="rounded-3xl border border-indigo-100 bg-indigo-50 p-5 sm:p-6"><h2 className="font-extrabold text-indigo-950">{tr('Privacy by design')}</h2><p className="mt-2 text-sm leading-6 text-indigo-900">{tr('Your selected media stays on this device. This tool has no server upload, account or remote processing step.')}</p></section><section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="font-extrabold">{tr('Related tools')}</h2><div className="mt-3 flex flex-col gap-2">{tools.filter((item) => item.slug !== tool.slug && (item.category === tool.category || item.category === 'Compression')).slice(0, 3).map((item) => <a key={item.slug} href={toolHref(item.slug)} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold text-slate-800 hover:border-indigo-400 hover:text-indigo-700">{tr(item.name)}<ArrowRight className="h-4 w-4" /></a>)}</div><a href="/audio-video-tools/" className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-indigo-700"><X className="h-4 w-4 rotate-45" /> {tr('All Audio & Video tools')}</a></section></aside>
    </div>
  </div>;
}
